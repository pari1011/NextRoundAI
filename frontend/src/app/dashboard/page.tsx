"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import Sidebar from "@/components/sidebar";
import Navbar from "@/components/navbar";
import { 
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from "recharts";
import { 
  FileText, Award, Calendar, AlertCircle, ArrowUpRight, Plus, ExternalLink
} from "lucide-react";

export default function Dashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    const fetchDashboardData = async () => {
      try {
        const data = await apiFetch("/analytics/overview");
        setStats(data);
      } catch (e) {
        console.error("Failed to load dashboard statistics:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, [router]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#08090d]">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-sm text-gray-400">Assembling your workspace dashboard...</p>
        </div>
      </div>
    );
  }

  const metricCards = [
    { title: "Average ATS Score", value: `${stats?.average_ats_score || 0}%`, icon: FileText, color: "text-blue-400", bg: "bg-blue-500/10" },
    { title: "Interviews Completed", value: stats?.interviews_completed || 0, icon: Calendar, color: "text-emerald-400", bg: "bg-emerald-500/10" },
    { title: "Avg Mock Score", value: `${stats?.average_interview_score || 0}%`, icon: Award, color: "text-indigo-400", bg: "bg-indigo-500/10" },
  ];

  return (
    <div className="flex min-h-screen bg-[#08090d]">
      <Sidebar />
      
      <main className="flex-1 pl-64 flex flex-col">
        <Navbar />
        
        <div className="p-8 space-y-8 max-w-7xl w-full mx-auto">
          {/* Top Actions */}
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-2xl font-bold font-outfit text-white">Performance Overview</h2>
              <p className="text-sm text-gray-500">Track resume parsing scores and real-time simulator analytics</p>
            </div>
            <div className="flex gap-4">
              <button 
                onClick={() => router.push("/resume")}
                className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors shadow-lg shadow-indigo-500/15"
              >
                <Plus size={16} />
                <span>Upload Resume</span>
              </button>
              <button 
                onClick={() => router.push("/interview")}
                className="flex items-center gap-2 bg-[#12131a] hover:bg-[#181a24] border border-border text-white px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors"
              >
                <span>Start Mock Session</span>
                <ArrowUpRight size={16} />
              </button>
            </div>
          </div>

          {/* Metric Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {metricCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <div key={idx} className="glass-card p-6 rounded-2xl flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-sm text-gray-500 font-medium">{card.title}</span>
                    <h3 className="text-3xl font-bold font-outfit text-white">{card.value}</h3>
                  </div>
                  <div className={`p-4 rounded-xl ${card.bg} ${card.color}`}>
                    <Icon size={24} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Resume Trend */}
            <div className="glass-card p-6 rounded-2xl space-y-4">
              <div>
                <h4 className="text-base font-bold text-white font-outfit">Resume ATS Scans</h4>
                <p className="text-xs text-gray-500">Resume grading trend over uploads</p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={stats?.resume_score_trend || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#202330" />
                    <XAxis dataKey="date" stroke="#6b7280" fontSize={12} />
                    <YAxis domain={[0, 100]} stroke="#6b7280" fontSize={12} />
                    <Tooltip contentStyle={{ backgroundColor: "#12131a", borderColor: "#202330", color: "#f3f4f6" }} />
                    <Line type="monotone" dataKey="score" stroke="#6366f1" strokeWidth={3} dot={{ r: 4 }} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Interview Performance */}
            <div className="glass-card p-6 rounded-2xl space-y-4">
              <div>
                <h4 className="text-base font-bold text-white font-outfit">Mock Interview Progress</h4>
                <p className="text-xs text-gray-500">Grading across mock simulation roles</p>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats?.interview_performance || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#202330" />
                    <XAxis dataKey="session" stroke="#6b7280" fontSize={11} />
                    <YAxis domain={[0, 100]} stroke="#6b7280" fontSize={12} />
                    <Tooltip contentStyle={{ backgroundColor: "#12131a", borderColor: "#202330", color: "#f3f4f6" }} />
                    <Bar dataKey="score" fill="#10b981" radius={[8, 8, 0, 0]} maxBarSize={45} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Bottom Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Weak topics / Action Suggestions */}
            <div className="glass-card p-6 rounded-2xl space-y-4 lg:col-span-2">
              <h4 className="text-base font-bold text-white font-outfit">Focus Areas & Recommendations</h4>
              <div className="space-y-4">
                {stats?.weak_topics && stats.weak_topics.length > 0 ? (
                  stats.weak_topics.map((topic: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between p-4 bg-background-card border border-border rounded-xl">
                      <div className="flex items-center gap-3">
                        <AlertCircle className={`shrink-0 ${topic.priority === "High" ? "text-red-400" : "text-amber-400"}`} size={20} />
                        <div>
                          <p className="text-sm font-semibold text-white">{topic.topic}</p>
                          <p className="text-xs text-gray-500">Avg performance rating: {topic.score}%</p>
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${
                        topic.priority === "High" 
                          ? "bg-red-500/10 text-red-400 border border-red-500/20" 
                          : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                      }`}>
                        {topic.priority} Priority
                      </span>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-gray-500">No major weakness identified yet. Keep it up!</p>
                )}
              </div>
            </div>

            {/* Heatmap/Activity tracker overview */}
            <div className="glass-card p-6 rounded-2xl space-y-4">
              <h4 className="text-base font-bold text-white font-outfit">Recent Activities</h4>
              <div className="space-y-3">
                {stats?.activity_heatmap && stats.activity_heatmap.slice(0, 5).map((act: any, idx: number) => (
                  <div key={idx} className="flex justify-between items-center py-2 border-b border-border last:border-0">
                    <span className="text-sm text-gray-300 font-medium">{act.date}</span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      act.count > 0 ? "bg-indigo-500/10 text-indigo-400" : "bg-background-hover text-gray-500"
                    }`}>
                      {act.count} action{act.count !== 1 && "s"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
