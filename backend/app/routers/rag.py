from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy.orm import Session
from typing import List
from ..database import get_db
from ..models import User, RAGDocument
from ..schemas import RAGQueryRequest, RAGQueryResponse
from ..auth import get_current_user
from ..services.parser import extract_text_from_pdf, extract_text_from_docx
from ..services.rag_service import RAGService
import os

router = APIRouter(prefix="/rag", tags=["RAG Knowledge Assistant"])

@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    filename = file.filename
    if not filename:
        raise HTTPException(status_code=400, detail="Filename cannot be empty")
        
    ext = os.path.splitext(filename)[1].lower()
    
    # Read bytes
    file_bytes = await file.read()
    
    # Extract text content
    if ext == ".pdf":
        try:
            text = extract_text_from_pdf(file_bytes)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to read PDF: {str(e)}")
    elif ext == ".docx":
        try:
            text = extract_text_from_docx(file_bytes)
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to read DOCX: {str(e)}")
    elif ext in [".txt", ".md", ".json"]:
        try:
            text = file_bytes.decode("utf-8", errors="ignore")
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Failed to read text file: {str(e)}")
    else:
        raise HTTPException(
            status_code=400,
            detail="Unsupported format. Upload PDF, DOCX, TXT, MD, or JSON."
        )
        
    if not text.strip():
        raise HTTPException(status_code=400, detail="Document text content was empty.")
        
    # Vector DB Collection name unique per user
    collection_name = f"user_collection_{current_user.id}"
    
    # Index in ChromaDB
    try:
        RAGService.index_document(filename, text, collection_name)
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to index document in vector store: {str(e)}"
        )
        
    # Create DB entry
    db_doc = RAGDocument(
        user_id=current_user.id,
        filename=filename,
        collection_name=collection_name,
        doc_metadata={"file_size": len(file_bytes), "ext": ext}
    )
    db.add(db_doc)
    db.commit()
    db.refresh(db_doc)
    
    return {"message": "Document uploaded and indexed successfully.", "doc_id": db_doc.id}

@router.post("/query", response_model=RAGQueryResponse)
def query_knowledge(
    payload: RAGQueryRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    collection_name = f"user_collection_{current_user.id}"
    
    # Query database to make sure user has uploaded files
    count = db.query(RAGDocument).filter(RAGDocument.user_id == current_user.id).count()
    if count == 0:
        return {
            "answer": "You haven't uploaded any documents to your Knowledge Assistant. Please upload a file first.",
            "sources": []
        }
        
    # Run retrieval query
    result = RAGService.query_knowledge(collection_name, payload.query)
    return result

@router.get("/documents")
def get_documents(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(RAGDocument).filter(RAGDocument.user_id == current_user.id).order_by(RAGDocument.created_at.desc()).all()
