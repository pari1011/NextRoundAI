"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import Sidebar from "@/components/sidebar";
import Navbar from "@/components/navbar";
import { 
  Users, FileText, MessageSquare, ShieldCheck, Activity, Award
} from "lucide-react";

export default function AdminPanel() {
  const router = useRouter();
  const [stats, setStats] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [interviews, setInterviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("users"); // users, interviews

  useEffect(() => {
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    
    if (!token) {
      router.push("/login");
      return;
    }
    
    if (role !== "admin") {
      router.push("/dashboard");
      return;
    }

    const loadAdminData = async () => {
      try {
        const statsData = await apiFetch("/admin/stats");
        setStats(statsData);
        
        const usersData = await apiFetch("/admin/users");
        setUsers(usersData);
        
        const intData = await apiFetch("/admin/interviews");
        setInterviews(intData);
      } catch (e: any) {
        console.error("Failed to load admin controls", e);
      } finally {
        setLoading(false);
      }
    };
    loadAdminData();
  }, [router]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-[#08090d]">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="text-sm text-gray-400">Verifying administrative authority...</p>
        </div>
      </div>
    );
  }

  const statCards = [
    { name: "Global Users", value: stats?.total_users || 0, icon: Users, color: "text-blue-400" },
    { name: "Total Resumes", value: stats?.total_resumes || 0, icon: FileText, color: "text-emerald-400" },
    { name: "Mock Interviews", value: stats?.total_interviews || 0, icon: MessageSquare, color: "text-indigo-400" },
    { name: "Average ATS Rating", value: `${stats?.average_ats_score || 0}%`, icon: ShieldCheck, color: "text-violet-400" },
  ];

  return (
    <div className="flex min-h-screen bg-[#08090d]">
      <Sidebar />
      
      <main className="flex-1 pl-64 flex flex-col">
        <Navbar />
        
        <div className="p-8 space-y-8 max-w-7xl w-full mx-auto">
          {/* Header */}
          <div>
            <h2 className="text-2xl font-bold font-outfit text-white">System Administration</h2>
            <p className="text-sm text-gray-500 font-medium">Monitor global telemetry, active user accounts, and mock interview logs</p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {statCards.map((c, idx) => {
              const Icon = c.icon;
              return (
                <div key={idx} className="glass-card p-5 rounded-2xl flex items-center justify-between">
                  <div className="space-y-1">
                    <span className="text-xs font-semibold text-gray-500">{c.name}</span>
                    <h3 className="text-2xl font-extrabold text-white font-outfit">{c.value}</h3>
                  </div>
                  <div className={`p-3 rounded-xl bg-background-card border border-border ${c.color}`}>
                    <Icon size={20} />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tables selection */}
          <div className="flex border-b border-border gap-6">
            <button
              onClick={() => setActiveTab("users")}
              className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
                activeTab === "users" ? "border-indigo-500 text-indigo-400" : "border-transparent text-gray-400 hover:text-gray-200"
              }`}
            >
              <Users size={16} />
              <span>User Registers ({users.length})</span>
            </button>
            <button
              onClick={() => setActiveTab("interviews")}
              className={`pb-3 text-sm font-semibold flex items-center gap-2 border-b-2 transition-all ${
                activeTab === "interviews" ? "border-indigo-500 text-indigo-400" : "border-transparent text-gray-400 hover:text-gray-200"
              }`}
            >
              <Activity size={16} />
              <span>Global Interview Logs ({interviews.length})</span>
            </button>
          </div>

          {/* Tables layout */}
          <div className="glass-card rounded-2xl overflow-hidden border border-border bg-[#0d0e15]/40">
            {activeTab === "users" ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-[#0f1118]/80 text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                      <th className="p-4 pl-6">ID</th>
                      <th className="p-4">Name</th>
                      <th className="p-4">Email</th>
                      <th className="p-4">Role</th>
                      <th className="p-4 text-center">Resumes</th>
                      <th className="p-4 text-center">Interviews</th>
                      <th className="p-4 pr-6">Created At</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-xs text-gray-300">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-background-hover/50 transition-colors">
                        <td className="p-4 pl-6 font-mono text-gray-500">{u.id}</td>
                        <td className="p-4 font-bold text-white">{u.full_name || "N/A"}</td>
                        <td className="p-4 text-indigo-400">{u.email}</td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            u.role === "admin" ? "bg-violet-500/10 text-violet-400 border border-violet-500/20" : "bg-background-card text-gray-400"
                          }`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="p-4 text-center font-semibold">{u.resumes_uploaded}</td>
                        <td className="p-4 text-center font-semibold">{u.interviews_completed}</td>
                        <td className="p-4 pr-6 text-gray-500">{new Date(u.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-[#0f1118]/80 text-[10px] uppercase font-bold text-gray-400 tracking-wider">
                      <th className="p-4 pl-6">Session ID</th>
                      <th className="p-4">Candidate</th>
                      <th className="p-4">Format</th>
                      <th className="p-4">Difficulty</th>
                      <th className="p-4">Status</th>
                      <th className="p-4 text-right">Final Score</th>
                      <th className="p-4 pr-6">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border text-xs text-gray-300">
                    {interviews.map((i) => (
                      <tr key={i.id} className="hover:bg-background-hover/50 transition-colors">
                        <td className="p-4 pl-6 font-mono text-gray-500 text-[10px] truncate max-w-[120px]">{i.id}</td>
                        <td className="p-4 text-indigo-400 font-medium">{i.user_email}</td>
                        <td className="p-4 font-bold text-white">{i.role_type}</td>
                        <td className="p-4 uppercase tracking-wider text-[10px] font-semibold text-gray-400">{i.difficulty}</td>
                        <td className="p-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            i.status === "completed" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                          }`}>
                            {i.status}
                          </span>
                        </td>
                        <td className="p-4 text-right font-extrabold text-indigo-400">
                          {i.final_score !== null ? `${i.final_score}%` : "—"}
                        </td>
                        <td className="p-4 pr-6 text-gray-500">{new Date(i.created_at).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
