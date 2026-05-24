import os
import chromadb
import uuid
from typing import List, Dict, Any
from ..config import settings
from .ai_service import AIService, gemini_available, openai_available

# Create Chroma Persistent Client
chroma_client = chromadb.PersistentClient(path=settings.CHROMA_DB_DIR)

class RAGService:
    @staticmethod
    def chunk_text(text: str, chunk_size: int = 1000, chunk_overlap: int = 200) -> List[str]:
        """Split text into overlapping chunks"""
        chunks = []
        start = 0
        while start < len(text):
            end = start + chunk_size
            chunks.append(text[start:end])
            start += chunk_size - chunk_overlap
        return chunks

    @classmethod
    def get_embeddings(cls, texts: List[str]) -> List[List[float]]:
        """Generate embeddings using OpenAI, Gemini, or a mock fallback"""
        if gemini_available:
            try:
                import google.generativeai as genai
                embeddings = []
                for text in texts:
                    result = genai.embed_content(
                        model="models/text-embedding-004",
                        content=text
                    )
                    embeddings.append(result['embedding'])
                return embeddings
            except Exception as e:
                print(f"Gemini Embedding failed: {e}")
                
        if openai_available:
            try:
                from openai import OpenAI
                client = OpenAI(api_key=settings.OPENAI_API_KEY)
                response = client.embeddings.create(
                    input=texts,
                    model="text-embedding-3-small"
                )
                return [item.embedding for item in response.data]
            except Exception as e:
                print(f"OpenAI Embedding failed: {e}")
                
        # Heuristic fallback embeddings (128-dimensional pseudo-vectors based on hashes)
        # Allows ChromaDB client to function normally with mock vectors
        fallback_embeddings = []
        for text in texts:
            import hashlib
            # Generate deterministic floats from text hashes
            vector = []
            h = hashlib.sha256(text.encode('utf-8')).hexdigest()
            for i in range(32):
                val = int(h[i*2:(i+1)*2], 16) / 255.0
                vector.extend([val, val * 0.5, val * -0.5, val * 0.2])
            fallback_embeddings.append(vector)
        return fallback_embeddings

    @classmethod
    def index_document(cls, filename: str, content: str, collection_name: str) -> None:
        """Chunk a document, compute embeddings, and insert into ChromaDB"""
        collection = chroma_client.get_or_create_collection(name=collection_name)
        chunks = cls.chunk_text(content)
        
        if not chunks:
            return
            
        embeddings = cls.get_embeddings(chunks)
        ids = [str(uuid.uuid4()) for _ in range(len(chunks))]
        metadatas = [{"filename": filename, "source": filename, "chunk_index": idx} for idx in range(len(chunks))]
        
        collection.add(
            ids=ids,
            embeddings=embeddings,
            metadatas=metadatas,
            documents=chunks
        )

    @classmethod
    def query_knowledge(cls, collection_name: str, query: str) -> Dict[str, Any]:
        """Perform semantic search and synthesize an answer using the AI service"""
        try:
            collection = chroma_client.get_collection(name=collection_name)
        except Exception:
            return {
                "answer": "No documents uploaded yet to query against. Please upload a PDF or text file first.",
                "sources": []
            }
            
        query_embedding = cls.get_embeddings([query])[0]
        
        # Search the closest 4 chunks
        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=4
        )
        
        documents = results.get("documents", [[]])[0]
        metadatas = results.get("metadatas", [[]])[0]
        
        # Reconstruct sources list
        sources = []
        context_chunks = []
        for idx, doc in enumerate(documents):
            meta = metadatas[idx] if idx < len(metadatas) else {}
            sources.append({
                "filename": meta.get("filename", "unknown"),
                "snippet": doc[:150] + "..."
            })
            context_chunks.append(doc)
            
        context_str = "\n---\n".join(context_chunks)
        
        if not context_str:
            return {
                "answer": "I couldn't find any relevant snippets in the uploaded documents. Try adjusting your query keywords.",
                "sources": []
            }
            
        # Synthesize answer using AIService
        prompt = f"""
        Answer the candidate's query using only the provided context. If the context doesn't contain the answer, say that you don't know based on the documents.
        Keep the answer concise and highly professional.
        
        Context:
        {context_str}
        
        Query:
        {query}
        
        Answer:
        """
        
        system_instruction = "You are a helpful knowledge assistant answering questions based on uploaded developer resumes, notes, or project specs."
        answer = AIService._call_llm(prompt, system_instruction)
        
        if not answer:
            # Fallback mock answer combining top matching snippets
            answer = f"Based on the provided details, the document discusses elements related to: '{query}'. Here is a relevant excerpt: '{documents[0][:300]}'"
            
        return {
            "answer": answer,
            "sources": sources
        }
