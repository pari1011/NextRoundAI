"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { 
  LayoutDashboard, 
  FileText, 
  Sparkles, 
  MessageSquare, 
  BrainCircuit, 
  ShieldAlert, 
  LogOut,
  User
} from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [userName, setUserName] = useState("User");
  const [role, setRole] = useState("user");

  useEffect(() => {
    const storedName = localStorage.getItem("full_name");
    const storedRole = localStorage.getItem("role");
    if (storedName) setUserName(storedName);
    if (storedRole) setRole(storedRole);
  }, []);

  const handleLogout = () => {
    localStorage.clear();
    router.push("/login");
  };

  const navItems = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Resume intelligence", href: "/resume", icon: FileText },
    { name: "Job Matching", href: "/match", icon: Sparkles },
    { name: "Mock Interviews", href: "/interview", icon: MessageSquare },
    { name: "Knowledge base (RAG)", href: "/rag", icon: BrainCircuit },
  ];

  return (
    <aside className="w-64 border-r border-border bg-[#0d0e15] flex flex-col fixed h-screen left-0 top-0 z-20">
      {/* Logo */}
      <div className="p-6 border-b border-border flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
          <span className="font-extrabold text-white text-lg font-outfit">N</span>
        </div>
        <div>
          <span className="font-bold text-lg font-outfit tracking-tight text-white">NextRound</span>
          <span className="text-indigo-400 font-semibold text-xs ml-1 bg-indigo-500/10 px-1.5 py-0.5 rounded">AI</span>
        </div>
      </div>

      {/* Nav items */}
      <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                isActive
                  ? "bg-indigo-500/10 text-indigo-400 border-l-2 border-indigo-500 font-medium"
                  : "text-gray-400 hover:bg-background-hover hover:text-gray-200"
              }`}
            >
              <Icon size={18} />
              <span className="text-sm">{item.name}</span>
            </Link>
          );
        })}

        {/* Admin section */}
        {role === "admin" && (
          <div className="pt-6 border-t border-border mt-6">
            <span className="px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider block mb-2">
              Management
            </span>
            <Link
              href="/admin"
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
                pathname.startsWith("/admin")
                  ? "bg-violet-500/10 text-violet-400 border-l-2 border-violet-500 font-medium"
                  : "text-gray-400 hover:bg-background-hover hover:text-gray-200"
              }`}
            >
              <ShieldAlert size={18} />
              <span className="text-sm">Admin Panel</span>
            </Link>
          </div>
        )}
      </nav>

      {/* User info & logout */}
      <div className="p-4 border-t border-border bg-[#0a0a0f] flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-background-hover flex items-center justify-center border border-border shrink-0">
            <User size={18} className="text-indigo-400" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{userName}</p>
            <p className="text-xs text-gray-500 truncate capitalize">{role}</p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
          title="Logout"
        >
          <LogOut size={16} />
        </button>
      </div>
    </aside>
  );
}
