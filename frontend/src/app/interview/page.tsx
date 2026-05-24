"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import Sidebar from "@/components/sidebar";
import Navbar from "@/components/navbar";
import { 
  MessageSquare, User, Laptop, Settings, HelpCircle, ShieldAlert, Award, ArrowRight, RefreshCw, Calendar
} from "lucide-react";

export default function MockInterviewSetup() {
  const router = useRouter();
  const [sessions, setSessions] = useState<any[]>([]);
  const [roleType, setRoleType] = useState("Technical");
  const [difficulty, setDifficulty] = useState("Medium");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }
    fetchSessions();
  }, [router]);

  const fetchSessions = async () => {
    try {
      const data = await apiFetch("/interviews/sessions");
      setSessions(data);
    } catch (e: any) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleStartInterview = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setCreating(true);

    try {
      const session = await apiFetch("/interviews/sessions", {
        method: "POST",
        body: JSON.stringify({
          role_type: roleType,
          difficulty: difficulty
        })
      });
      // Redirect to the interview session room!
      router.push(`/interview/${session.id}`);
    } catch (err: any) {
      setError(err.message || "Failed to initialize interview simulator. Try again.");
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#08090d]">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-sm text-gray-400">Loading simulator dashboard...</p>
        </div>
      </div>
    );
  }

  const roleCards = [
    { type: "Technical", desc: "Covers process/concurrency, caching, APIs, frameworks, and programming details.", icon: Laptop },
    { type: "DSA", desc: "Algorithmic thinking, complexity analyses, lists, arrays, queues, trees, and logic coding.", icon: HelpCircle },
    { type: "System Design", desc: "Scale architecture, partitioning, CDNs, DB replicas, load balancing, message queues.", icon: Settings },
    { type: "Behavioral", desc: "Standard prompt responses using the STAR method, team conflict solutions, timeline struggles.", icon: User },
    { type: "HR", desc: "Cultural fitting questions, expected salaries, career paths, and values assessments.", icon: MessageSquare },
  ];

  return (
    <div className="flex min-h-screen bg-[#08090d]">
      <Sidebar />
      
      <main className="flex-1 pl-64 flex flex-col">
        <Navbar />
        
        <div className="p-8 grid grid-cols-1 lg:grid-cols-3 gap-8 max-w-7xl w-full mx-auto">
          {/* Interview setup controller panel */}
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-card p-6 rounded-2xl space-y-5">
              <div>
                <h3 className="text-base font-bold text-white font-outfit">Configure Mock Simulation</h3>
                <p className="text-xs text-gray-500 font-medium">Select target domain and difficulty. The simulator adapts dynamically to your inputs.</p>
              </div>

              <form onSubmit={handleStartInterview} className="space-y-6">
                {error && (
                  <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl">
                    {error}
                  </div>
                )}

                {/* Role Types Grid selection */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-gray-400 block">Interview Format</label>
                  <div className="grid grid-cols-1 gap-2.5">
                    {roleCards.map((card) => {
                      const Icon = card.icon;
                      const isSelected = roleType === card.type;
                      return (
                        <button
                          key={card.type}
                          type="button"
                          onClick={() => setRoleType(card.type)}
                          className={`w-full text-left p-3.5 rounded-xl border transition-all flex items-start gap-3.5 ${
                            isSelected
                              ? "bg-indigo-500/10 border-indigo-500/40 text-indigo-400"
                              : "bg-[#111219] border-border hover:bg-background-hover text-gray-400"
                          }`}
                        >
                          <div className={`p-2 rounded-lg shrink-0 ${isSelected ? "bg-indigo-500/20 text-indigo-400" : "bg-background-card text-gray-500"}`}>
                            <Icon size={18} />
                          </div>
                          <div>
                            <span className="text-xs font-bold block text-white">{card.type}</span>
                            <span className="text-[10px] text-gray-500 mt-1 block leading-relaxed">{card.desc}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Difficulty options */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-gray-400 block">Select Difficulty</label>
                  <div className="grid grid-cols-3 gap-3">
                    {["Easy", "Medium", "Hard"].map((level) => {
                      const isSelected = difficulty === level;
                      return (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setDifficulty(level)}
                          className={`py-3 rounded-xl border font-bold text-xs transition-all ${
                            isSelected
                              ? "bg-indigo-500/10 border-indigo-500/40 text-indigo-400"
                              : "bg-[#111219] border-border hover:bg-background-hover text-gray-400"
                          }`}
                        >
                          {level}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={creating}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-medium py-3.5 rounded-xl shadow-lg shadow-indigo-500/20 transition-all duration-200"
                >
                  {creating ? (
                    <>
                      <RefreshCw className="animate-spin" size={14} />
                      <span>Creating Simulator Session...</span>
                    </>
                  ) : (
                    <>
                      <span>Enter Simulator Room</span>
                      <ArrowRight size={14} />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Past interview sessions list */}
          <div className="lg:col-span-1 space-y-6">
            <div className="glass-card p-6 rounded-2xl space-y-4">
              <h3 className="text-base font-bold text-white font-outfit">Previous Sessions</h3>
              <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                {sessions.length > 0 ? (
                  sessions.map((s) => (
                    <div 
                      key={s.id}
                      className="p-3.5 bg-background-card border border-border rounded-xl flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-bold text-white block truncate">{s.role_type}</span>
                        <div className="flex items-center gap-1.5 mt-1 text-[10px] text-gray-500 font-semibold">
                          <span className="uppercase">{s.difficulty}</span>
                          <span>•</span>
                          <span className="capitalize">{s.status}</span>
                        </div>
                      </div>
                      
                      <div className="shrink-0 flex items-center gap-2">
                        {s.status === "completed" ? (
                          <div className="text-right">
                            <span className="text-xs font-extrabold text-indigo-400 block">{s.final_score}%</span>
                            <button
                              onClick={() => router.push(`/interview/${s.id}`)}
                              className="text-[9px] text-indigo-500 hover:underline font-bold mt-0.5 block"
                            >
                              Report
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => router.push(`/interview/${s.id}`)}
                            className="bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 px-2.5 py-1 rounded text-[10px] font-bold border border-indigo-500/20 transition-colors"
                          >
                            Resume
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6">
                    <Award className="text-gray-700 mx-auto mb-2" size={32} />
                    <p className="text-xs text-gray-500 leading-relaxed">No mock interviews completed yet. Start your first session above!</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
