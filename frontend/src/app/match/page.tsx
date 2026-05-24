"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import Sidebar from "@/components/sidebar";
import Navbar from "@/components/navbar";
import { 
  Briefcase, Sparkles, CheckCircle2, AlertTriangle, ArrowRight, RefreshCw, History, FileText
} from "lucide-react";

export default function JobMatchPage() {
  const router = useRouter();
  const [resumes, setResumes] = useState<any[]>([]);
  const [selectedResumeId, setSelectedResumeId] = useState<string>("");
  const [jobTitle, setJobTitle] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [history, setHistory] = useState<any[]>([]);
  const [matchResult, setMatchResult] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [matching, setMatching] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }
    loadInitialData();
  }, [router]);

  const loadInitialData = async () => {
    try {
      const resumeData = await apiFetch("/resumes");
      setResumes(resumeData);
      if (resumeData.length > 0) {
        setSelectedResumeId(resumeData[0].id.toString());
      }
      const historyData = await apiFetch("/match/history");
      setHistory(historyData);
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResumeId || !jobDescription.trim()) {
      setError("Please select a resume and paste a job description.");
      return;
    }

    setError("");
    setMatching(true);
    setMatchResult(null);

    try {
      const data = await apiFetch("/match", {
        method: "POST",
        body: JSON.stringify({
          resume_id: parseInt(selectedResumeId),
          job_title: jobTitle,
          job_description: jobDescription
        })
      });
      setMatchResult(data);
      // Reload matching history
      const historyData = await apiFetch("/match/history");
      setHistory(historyData);
    } catch (err: any) {
      setError(err.message || "Semantic matching failed. Try again.");
    } finally {
      setMatching(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#08090d]">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-sm text-gray-400">Loading matcher engines...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[#08090d]">
      <Sidebar />
      
      <main className="flex-1 pl-64 flex flex-col">
        <Navbar />
        
        <div className="p-8 grid grid-cols-1 lg:grid-cols-5 gap-8 max-w-7xl w-full mx-auto">
          {/* Form comparison panel */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-card p-6 rounded-2xl space-y-4">
              <div>
                <h3 className="text-base font-bold text-white font-outfit">Match Job Description</h3>
                <p className="text-xs text-gray-500">Calculate semantic alignment between your resume and a target role</p>
              </div>

              <form onSubmit={handleMatch} className="space-y-4">
                {error && (
                  <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl">
                    {error}
                  </div>
                )}

                {/* Resume Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-400">Select Resume</label>
                  <select
                    value={selectedResumeId}
                    onChange={(e) => setSelectedResumeId(e.target.value)}
                    className="w-full bg-[#111219] border border-border rounded-xl py-3 px-4 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    {resumes.length > 0 ? (
                      resumes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.filename} ({r.ats_score}%)
                        </option>
                      ))
                    ) : (
                      <option value="">No resumes found. Please upload first.</option>
                    )}
                  </select>
                </div>

                {/* Job Title */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-400">Job Title</label>
                  <input
                    type="text"
                    value={jobTitle}
                    onChange={(e) => setJobTitle(e.target.value)}
                    placeholder="e.g. Senior Backend Engineer"
                    className="w-full bg-[#111219] border border-border rounded-xl py-3 px-4 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* Job Description */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-gray-400">Job Description Text</label>
                  <textarea
                    rows={8}
                    required
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Paste the full job posting details here..."
                    className="w-full bg-[#111219] border border-border rounded-xl py-3 px-4 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 resize-none"
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={matching || resumes.length === 0}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-medium py-3 rounded-xl transition-all duration-200"
                >
                  {matching ? (
                    <>
                      <RefreshCw className="animate-spin" size={14} />
                      <span>Computing Similarity...</span>
                    </>
                  ) : (
                    <>
                      <span>Compare Alignment</span>
                      <ArrowRight size={14} />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Results dashboard panel */}
          <div className="lg:col-span-3 space-y-6">
            {matchResult ? (
              <div className="space-y-6">
                {/* Result circular score banner */}
                <div className="glass-card p-6 rounded-2xl flex items-center justify-between gap-6">
                  <div>
                    <span className="text-xs text-gray-500 uppercase font-semibold">Job Match Compatibility</span>
                    <h3 className="text-xl font-bold font-outfit text-white mt-1">
                      {matchResult.job_title || "Target Position"} Match
                    </h3>
                    <p className="text-xs text-gray-500 mt-1">Semantic similarity calculation using vector embeddings</p>
                  </div>
                  
                  {/* Gauge */}
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-2xl font-extrabold text-white font-outfit block">{matchResult.match_score}%</span>
                      <span className={`text-[10px] font-semibold uppercase ${
                        matchResult.match_score >= 80 ? "text-emerald-400" : matchResult.match_score >= 60 ? "text-amber-400" : "text-red-400"
                      }`}>
                        {matchResult.match_score >= 80 ? "High Match" : matchResult.match_score >= 60 ? "Medium Match" : "Low Match"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Keywords comparison details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Matching Keywords */}
                  <div className="glass-card p-6 rounded-2xl space-y-3">
                    <h4 className="text-xs font-bold text-emerald-400 font-outfit flex items-center gap-2">
                      <CheckCircle2 size={14} />
                      <span>Matching Keywords ({matchResult.matching_details?.matching_keywords?.length || 0})</span>
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {matchResult.matching_details?.matching_keywords && matchResult.matching_details.matching_keywords.map((kw: string) => (
                        <span key={kw} className="px-2 py-1 rounded bg-emerald-500/10 border border-emerald-500/20 text-[10px] text-emerald-400 font-medium">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Missing Keywords */}
                  <div className="glass-card p-6 rounded-2xl space-y-3">
                    <h4 className="text-xs font-bold text-amber-400 font-outfit flex items-center gap-2">
                      <AlertTriangle size={14} />
                      <span>Missing Keywords ({matchResult.matching_details?.missing_keywords?.length || 0})</span>
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {matchResult.matching_details?.missing_keywords && matchResult.matching_details.missing_keywords.map((kw: string) => (
                        <span key={kw} className="px-2 py-1 rounded bg-amber-500/10 border border-amber-500/20 text-[10px] text-amber-400 font-medium">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Specific Recommendations */}
                <div className="glass-card p-6 rounded-2xl space-y-4">
                  <h4 className="text-sm font-bold text-white font-outfit flex items-center gap-2">
                    <Sparkles size={16} className="text-indigo-400" />
                    <span>Improvement Action Plan</span>
                  </h4>
                  <ul className="space-y-3">
                    {matchResult.matching_details?.suggestions && matchResult.matching_details.suggestions.map((sug: string, idx: number) => (
                      <li key={idx} className="text-xs text-gray-400 flex items-start gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0"></span>
                        <span>{sug}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Empty State result panel */}
                <div className="glass-card p-12 rounded-2xl text-center space-y-3">
                  <Briefcase className="text-gray-600 mx-auto" size={48} />
                  <h3 className="text-lg font-bold text-white font-outfit">Run Semantic Alignment</h3>
                  <p className="text-sm text-gray-500 max-w-sm mx-auto">Select an uploaded resume and copy-paste a target job description to output matching scores and critical gaps.</p>
                </div>

                {/* History Grid */}
                {history.length > 0 && (
                  <div className="glass-card p-6 rounded-2xl space-y-4">
                    <h3 className="text-sm font-bold text-white font-outfit flex items-center gap-2">
                      <History size={16} className="text-indigo-400" />
                      <span>Comparison History</span>
                    </h3>
                    <div className="space-y-3">
                      {history.slice(0, 4).map((h) => (
                        <div key={h.id} className="flex items-center justify-between p-3.5 bg-background-card border border-border rounded-xl">
                          <div>
                            <span className="text-xs font-bold text-white block">{h.job_title}</span>
                            <span className="text-[10px] text-gray-500 mt-1 block">Ran on {new Date(h.created_at).toLocaleDateString()}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-extrabold text-indigo-400">{h.match_score}%</span>
                            <button
                              onClick={() => setMatchResult(h)}
                              className="text-xs text-gray-400 hover:text-white border border-border hover:border-indigo-500/50 bg-[#12131a] px-3 py-1.5 rounded-xl transition-all"
                            >
                              Details
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
