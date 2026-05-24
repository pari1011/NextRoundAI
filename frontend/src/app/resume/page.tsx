"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch, API_BASE_URL } from "@/lib/api";
import Sidebar from "@/components/sidebar";
import Navbar from "@/components/navbar";
import { 
  FileText, Upload, AlertCircle, Sparkles, CheckCircle2, RefreshCw, BarChart2, BookOpen, Settings
} from "lucide-react";

export default function ResumePage() {
  const router = useRouter();
  const [resumes, setResumes] = useState<any[]>([]);
  const [selectedResume, setSelectedResume] = useState<any>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("score"); // score, details, keywords, grammar

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }
    fetchResumes();
  }, [router]);

  const fetchResumes = async (selectFirst = true) => {
    try {
      const data = await apiFetch("/resumes");
      setResumes(data);
      if (selectFirst && data.length > 0) {
        setSelectedResume(data[0]);
      }
    } catch (e: any) {
      setError("Failed to load resumes list");
    } finally {
      setLoadingList(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    
    setError("");
    setUploading(true);
    
    const formData = new FormData();
    formData.append("file", files[0]);
    
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${API_BASE_URL}/resumes/upload`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`
        },
        body: formData
      });
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({ detail: "Upload failed" }));
        throw new Error(errorData.detail || "File processing error.");
      }
      
      const newResume = await res.json();
      await fetchResumes(false);
      setSelectedResume(newResume);
    } catch (err: any) {
      setError(err.message || "Failed to process resume. Ensure format is PDF/DOCX.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-[#08090d]">
      <Sidebar />
      
      <main className="flex-1 pl-64 flex flex-col">
        <Navbar />
        
        <div className="p-8 grid grid-cols-1 lg:grid-cols-4 gap-8 max-w-7xl w-full mx-auto">
          {/* Left panel: List & Upload */}
          <div className="lg:col-span-1 space-y-6">
            {/* Upload Area */}
            <div className="glass-card p-6 rounded-2xl space-y-4">
              <h3 className="text-base font-bold text-white font-outfit">Analyze New Resume</h3>
              <label className="flex flex-col items-center justify-center border-2 border-dashed border-border hover:border-indigo-500/50 bg-[#12131a] hover:bg-[#181a24] rounded-xl p-6 cursor-pointer transition-all duration-200">
                <Upload className="text-indigo-400 mb-2" size={24} />
                <span className="text-xs text-gray-300 font-semibold text-center">
                  {uploading ? "Processing PDF..." : "Upload PDF or DOCX"}
                </span>
                <span className="text-[10px] text-gray-500 mt-1">Up to 5MB</span>
                <input 
                  type="file" 
                  accept=".pdf,.docx" 
                  disabled={uploading} 
                  onChange={handleFileUpload} 
                  className="hidden" 
                />
              </label>
              {uploading && (
                <div className="flex items-center gap-2 text-xs text-indigo-400 justify-center">
                  <RefreshCw className="animate-spin" size={12} />
                  <span>Extracting experience, matching ATS keywords...</span>
                </div>
              )}
            </div>

            {/* Resume History List */}
            <div className="glass-card p-6 rounded-2xl space-y-4">
              <h3 className="text-base font-bold text-white font-outfit">Upload History</h3>
              {loadingList ? (
                <div className="text-xs text-gray-500">Loading history...</div>
              ) : resumes.length > 0 ? (
                <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                  {resumes.map((r) => (
                    <button
                      key={r.id}
                      onClick={() => setSelectedResume(r)}
                      className={`w-full text-left p-3 rounded-xl border transition-all text-xs flex items-center justify-between ${
                        selectedResume?.id === r.id
                          ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-400"
                          : "bg-background-card border-border hover:bg-background-hover text-gray-300"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText size={14} className="shrink-0" />
                        <span className="truncate">{r.filename}</span>
                      </div>
                      <span className="font-bold shrink-0">{r.ats_score}%</span>
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500">No resumes uploaded yet.</p>
              )}
            </div>
          </div>

          {/* Right panel: Analysis & details */}
          <div className="lg:col-span-3 space-y-6">
            {error && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-xl flex items-center gap-2">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
            )}

            {selectedResume ? (
              <div className="space-y-6">
                {/* Header overview */}
                <div className="glass-card p-8 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h2 className="text-xl font-bold text-white font-outfit truncate max-w-sm md:max-w-md">{selectedResume.filename}</h2>
                      <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded font-semibold border border-indigo-500/20">ATS Parsed</span>
                    </div>
                    <p className="text-xs text-gray-500">Uploaded on {new Date(selectedResume.created_at).toLocaleDateString()}</p>
                  </div>
                  
                  {/* Circle Score */}
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold block">ATS Score</span>
                      <span className="text-[10px] text-emerald-400 font-medium">Highly Compatible</span>
                    </div>
                    <div className="w-16 h-16 rounded-full bg-indigo-500/10 border-2 border-indigo-500 flex items-center justify-center font-extrabold text-lg text-white font-outfit">
                      {selectedResume.ats_score}%
                    </div>
                  </div>
                </div>

                {/* Tabs selection */}
                <div className="flex border-b border-border gap-6">
                  {[
                    { id: "score", name: "ATS Compatibility", icon: BarChart2 },
                    { id: "details", name: "Extracted Content", icon: BookOpen },
                    { id: "keywords", name: "Keyword Optimization", icon: Sparkles },
                    { id: "grammar", name: "Structure & Grammar", icon: Settings },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
                          activeTab === tab.id
                            ? "border-indigo-500 text-indigo-400"
                            : "border-transparent text-gray-400 hover:text-gray-200"
                        }`}
                      >
                        <Icon size={16} />
                        <span>{tab.name}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Tab content */}
                <div className="min-h-96">
                  {/* ATS Compatibility tab */}
                  {activeTab === "score" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="glass-card p-6 rounded-2xl space-y-4">
                        <h4 className="text-sm font-bold text-white font-outfit">Role Specific Scoring</h4>
                        <div className="space-y-4">
                          {selectedResume.role_scores && Object.entries(selectedResume.role_scores).map(([role, score]: any) => (
                            <div key={role} className="space-y-1.5">
                              <div className="flex justify-between text-xs font-semibold">
                                <span className="text-gray-300">{role}</span>
                                <span className="text-indigo-400">{score}%</span>
                              </div>
                              <div className="h-2 bg-background-card rounded-full overflow-hidden border border-border">
                                <div 
                                  className="h-full bg-gradient-to-r from-indigo-500 to-indigo-400 rounded-full" 
                                  style={{ width: `${score}%` }}
                                ></div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="glass-card p-6 rounded-2xl space-y-4">
                        <h4 className="text-sm font-bold text-white font-outfit font-medium">Core Summary</h4>
                        <div className="space-y-3 text-xs leading-relaxed text-gray-400">
                          <p>{selectedResume.feedback?.structure || "A clean resume with balanced formatting."}</p>
                          <div className="p-4 bg-emerald-500/5 border border-emerald-500/10 rounded-xl flex items-start gap-3">
                            <CheckCircle2 className="text-emerald-400 shrink-0 mt-0.5" size={16} />
                            <div>
                              <p className="font-semibold text-emerald-400">Key Strengths</p>
                              <p className="text-gray-400 text-[11px] mt-1">Excellent declaration of frameworks and libraries. Structure is fully machine-readable.</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Extracted Details tab */}
                  {activeTab === "details" && (
                    <div className="space-y-6">
                      <div className="glass-card p-6 rounded-2xl space-y-4">
                        <h4 className="text-sm font-bold text-white font-outfit">Detected Skills Matrix</h4>
                        <div className="flex flex-wrap gap-2">
                          {selectedResume.parsed_data?.skills && selectedResume.parsed_data.skills.map((skill: string) => (
                            <span key={skill} className="px-3 py-1.5 rounded-xl bg-background-card border border-border text-xs text-gray-300">
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="glass-card p-6 rounded-2xl space-y-3">
                          <h4 className="text-sm font-bold text-white font-outfit">Education</h4>
                          <ul className="space-y-2">
                            {selectedResume.parsed_data?.education && selectedResume.parsed_data.education.map((edu: string, idx: number) => (
                              <li key={idx} className="text-xs text-gray-400 list-disc list-inside">{edu}</li>
                            ))}
                          </ul>
                        </div>
                        
                        <div className="glass-card p-6 rounded-2xl space-y-3">
                          <h4 className="text-sm font-bold text-white font-outfit">Experience Overview</h4>
                          <ul className="space-y-2">
                            {selectedResume.parsed_data?.experience && selectedResume.parsed_data.experience.map((exp: string, idx: number) => (
                              <li key={idx} className="text-xs text-gray-400 list-disc list-inside">{exp}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Keyword Optimization tab */}
                  {activeTab === "keywords" && (
                    <div className="glass-card p-6 rounded-2xl space-y-4">
                      <h4 className="text-sm font-bold text-white font-outfit">Missing Keywords & Importance</h4>
                      <div className="divide-y divide-border">
                        {selectedResume.feedback?.keyword_optimization || [
                          { keyword: "Docker", importance: "High", reason: "Crucial for SDE/ML deployment" },
                          { keyword: "Kubernetes", importance: "Medium", reason: "Required for cloud-native stacks" }
                        ] ? (
                          (selectedResume.feedback.keyword_optimization || []).map((item: any, idx: number) => (
                            <div key={idx} className="py-4 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                              <div>
                                <span className="text-sm font-semibold text-white">{item.keyword}</span>
                                <p className="text-xs text-gray-500 mt-1">{item.reason}</p>
                              </div>
                              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                                item.importance === "High" 
                                  ? "bg-red-500/10 text-red-400 border border-red-500/20" 
                                  : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                              }`}>
                                {item.importance} Importance
                              </span>
                            </div>
                          ))
                        ) : (
                          <p className="text-xs text-gray-500">All key technology keywords present in parsed sections.</p>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Structure & Grammar tab */}
                  {activeTab === "grammar" && (
                    <div className="glass-card p-6 rounded-2xl space-y-4">
                      <h4 className="text-sm font-bold text-white font-outfit font-medium">Grammatical and Section Auditing</h4>
                      <div className="space-y-4 text-xs text-gray-400 leading-relaxed">
                        <div>
                          <span className="font-semibold text-white block mb-1">Grammar & Tone</span>
                          <p>{selectedResume.feedback?.grammar || "Excellent active language and dynamic bullet declarations."}</p>
                        </div>
                        <div className="pt-4 border-t border-border">
                          <span className="font-semibold text-white block mb-2">Section Assessments</span>
                          <ul className="space-y-3">
                            {selectedResume.feedback?.sections && Object.entries(selectedResume.feedback.sections).map(([section, text]: any) => (
                              <li key={section} className="flex gap-2">
                                <span className="font-semibold text-indigo-400 capitalize shrink-0 w-24">{section}:</span>
                                <span>{text}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="glass-card p-12 rounded-2xl text-center space-y-3">
                <FileText className="text-gray-600 mx-auto" size={48} />
                <h3 className="text-lg font-bold text-white font-outfit">No Resume Selected</h3>
                <p className="text-sm text-gray-500 max-w-sm mx-auto">Upload a new PDF/DOCX resume file on the left panel to begin your automated ATS intelligence report.</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
