"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, API_BASE_URL } from "@/lib/api";
import Sidebar from "@/components/sidebar";
import Navbar from "@/components/navbar";
import { 
  BrainCircuit, FileText, Send, Upload, RefreshCw, AlertCircle, Quote, CornerDownRight
} from "lucide-react";

export default function RAGPage() {
  const router = useRouter();
  const [documents, setDocuments] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [uploading, setUploading] = useState(false);
  const [querying, setQuerying] = useState(false);
  const [error, setError] = useState("");
  
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }
    loadDocuments();
  }, [router]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, querying]);

  const loadDocuments = async () => {
    try {
      const data = await apiFetch("/rag/documents");
      setDocuments(data);
    } catch (e: any) {
      console.error("Failed to fetch doc list", e);
    }
  };

  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    setError("");
    setUploading(true);
    
    const formData = new FormData();
    formData.append("file", files[0]);
    
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE_URL}/rag/upload`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`
        },
        body: formData
      });
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ detail: "Document processing failed" }));
        throw new Error(errorData.detail || "Index compilation failed.");
      }
      
      await loadDocuments();
    } catch (err: any) {
      setError(err.message || "Failed to index document. Ensure format is TXT, PDF, DOCX, or JSON.");
    } finally {
      setUploading(false);
    }
  };

  const handleQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || querying) return;

    const userQuery = inputValue;
    setInputValue("");
    setQuerying(true);
    setError("");

    // Append user query to thread
    setMessages((prev) => [...prev, { sender: "user", content: userQuery }]);

    try {
      const response = await apiFetch("/rag/query", {
        method: "POST",
        body: JSON.stringify({ query: userQuery })
      });
      
      // Append AI RAG answer to thread
      setMessages((prev) => [...prev, { 
        sender: "ai", 
        content: response.answer,
        sources: response.sources
      }]);
    } catch (err: any) {
      setError("RAG extraction query failed. Verify backend services.");
      setMessages((prev) => [...prev, { 
        sender: "ai", 
        content: "Sorry, I had trouble searching the documents. Please verify that files are successfully indexed and try again." 
      }]);
    } finally {
      setQuerying(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#08090d]">
      <Sidebar />
      
      <main className="flex-1 pl-64 flex flex-col">
        <Navbar />
        
        <div className="p-8 grid grid-cols-1 lg:grid-cols-4 gap-8 max-w-7xl w-full mx-auto h-[calc(100vh-4rem)] overflow-hidden">
          {/* Left panel: File list & upload details */}
          <div className="lg:col-span-1 flex flex-col gap-6 overflow-y-auto h-full pr-1 shrink-0">
            {/* Upload form */}
            <div className="glass-card p-6 rounded-2xl space-y-4 shrink-0">
              <h3 className="text-base font-bold text-white font-outfit">Add Knowledge</h3>
              <p className="text-xs text-gray-500 font-medium">Index technical spec documents, guides, or study notes for RAG querying.</p>
              
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-border hover:border-indigo-500/50 bg-[#12131a] hover:bg-[#181a24] rounded-xl p-5 cursor-pointer transition-all duration-200">
                <Upload className="text-indigo-400 mb-2" size={20} />
                <span className="text-[11px] text-gray-300 font-semibold text-center">
                  {uploading ? "Indexing..." : "Upload Document"}
                </span>
                <span className="text-[9px] text-gray-500 mt-1">PDF, TXT, DOCX, JSON</span>
                <input 
                  type="file" 
                  accept=".pdf,.docx,.txt,.md,.json" 
                  disabled={uploading} 
                  onChange={handleDocUpload} 
                  className="hidden" 
                />
              </label>
              
              {uploading && (
                <div className="flex items-center gap-2 text-[10px] text-indigo-400 justify-center">
                  <RefreshCw className="animate-spin" size={10} />
                  <span>Chunking and generating embeddings...</span>
                </div>
              )}
            </div>

            {/* Uploaded docs list */}
            <div className="glass-card p-6 rounded-2xl flex-1 flex flex-col min-h-64 overflow-hidden">
              <h3 className="text-sm font-bold text-white font-outfit mb-3 shrink-0">Indexed Corpora</h3>
              <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 min-h-0">
                {documents.length > 0 ? (
                  documents.map((d) => (
                    <div key={d.id} className="p-3 bg-background-card border border-border rounded-xl flex items-center gap-3">
                      <FileText size={16} className="text-indigo-400 shrink-0" />
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-white block truncate">{d.filename}</span>
                        <span className="text-[9px] text-gray-500 mt-0.5 block">Chunked in ChromaDB</span>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-gray-500">No indexed documents.</p>
                )}
              </div>
            </div>
          </div>

          {/* Right panel: RAG Semantic Thread */}
          <div className="lg:col-span-3 flex flex-col glass-card rounded-2xl overflow-hidden h-full">
            {/* Header */}
            <div className="p-4 border-b border-border bg-[#0d0e15]/60 flex items-center gap-3 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <BrainCircuit size={16} />
              </div>
              <div>
                <h3 className="text-xs font-bold text-white uppercase tracking-wider">Knowledge Assistant</h3>
                <span className="text-[10px] text-gray-500">Semantic retrieval augmented answer compiler</span>
              </div>
            </div>

            {/* Error notifications */}
            {error && (
              <div className="m-4 p-3.5 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl flex items-center gap-2 shrink-0">
                <AlertCircle size={14} />
                <span>{error}</span>
              </div>
            )}

            {/* Chat Thread */}
            <div className="flex-1 p-6 overflow-y-auto space-y-5 min-h-0">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center space-y-3">
                  <BrainCircuit size={36} className="text-gray-700 animate-pulse" />
                  <h4 className="text-sm font-bold text-white font-outfit">Ask anything about your corpus</h4>
                  <p className="text-xs text-gray-500 max-w-sm">Upload specifications, portfolios, or guidelines. Then search or ask detailed technical definitions.</p>
                </div>
              ) : (
                messages.map((m, idx) => {
                  const isUser = m.sender === "user";
                  return (
                    <div key={idx} className={`flex ${isUser ? "justify-end" : "justify-start"} items-start gap-3`}>
                      {!isUser && (
                        <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0 text-indigo-400">
                          <BrainCircuit size={14} />
                        </div>
                      )}
                      <div className="space-y-2.5 max-w-xl">
                        <div className={`p-4 rounded-2xl text-xs leading-relaxed border ${
                          isUser 
                            ? "bg-indigo-500 text-white border-transparent" 
                            : "bg-[#12131a] border-border text-gray-200"
                        }`}>
                          <p>{m.content}</p>
                        </div>
                        
                        {/* RAG Source citation block */}
                        {!isUser && m.sources && m.sources.length > 0 && (
                          <div className="pl-4 space-y-2">
                            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block flex items-center gap-1.5">
                              <Quote size={10} />
                              References & Sources
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {m.sources.map((src: any, sIdx: number) => (
                                <div key={sIdx} className="p-2.5 bg-background-card border border-border rounded-xl text-[10px]">
                                  <span className="font-bold text-indigo-400 block truncate">{src.filename}</span>
                                  <p className="text-gray-500 mt-1 italic leading-relaxed truncate">{src.snippet}</p>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}

              {querying && (
                <div className="flex justify-start items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0 text-indigo-400">
                    <BrainCircuit size={14} />
                  </div>
                  <div className="p-3 rounded-2xl bg-[#12131a] border border-border flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.2s]"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.4s]"></span>
                  </div>
                </div>
              )}
              
              <div ref={threadEndRef} />
            </div>

            {/* Input query bar */}
            <div className="p-4 border-t border-border bg-[#0d0e15]/40 shrink-0">
              <form onSubmit={handleQuery} className="flex gap-3">
                <input
                  type="text"
                  value={inputValue}
                  disabled={documents.length === 0 || querying}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={documents.length > 0 ? "Ask a question about indexed files..." : "Upload documents on the left to activate assistant..."}
                  className="flex-1 bg-[#111219] border border-border rounded-xl px-4 py-3 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  disabled={!inputValue.trim() || querying}
                  className="p-3 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 text-white rounded-xl transition-all"
                >
                  <Send size={16} />
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
