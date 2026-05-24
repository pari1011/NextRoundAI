"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { Sparkles, ArrowRight, Lock, Mail, User, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // If token exists, send straight to dashboard
    if (localStorage.getItem("token")) {
      router.push("/dashboard");
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isRegister) {
        // Register flow
        await apiFetch("/auth/register", {
          method: "POST",
          body: JSON.stringify({ email, password, full_name: fullName }),
        });
        
        // Auto login on success
        const data = await apiFetch("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        
        saveSession(data);
      } else {
        // Login flow
        const data = await apiFetch("/auth/login", {
          method: "POST",
          body: JSON.stringify({ email, password }),
        });
        
        saveSession(data);
      }
    } catch (err: any) {
      setError(err.message || "An authentication error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const saveSession = (data: any) => {
    localStorage.setItem("token", data.access_token);
    localStorage.setItem("role", data.role);
    localStorage.setItem("email", data.email);
    localStorage.setItem("full_name", data.full_name);
    router.push("/dashboard");
  };

  const handleDemoLogin = async () => {
    setError("");
    setLoading(true);
    try {
      const data = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: "admin@nextround.ai", password: "AdminPassword123!" }),
      });
      saveSession(data);
    } catch (err: any) {
      setError("Demo credentials failed to authenticate automatically. Check backend log.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen grid grid-cols-1 md:grid-cols-2 relative bg-[#06070a] overflow-hidden">
      {/* Decorative grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none"></div>
      
      {/* Left side info panel */}
      <div className="hidden md:flex flex-col justify-between p-12 bg-gradient-to-br from-[#0c0d16] to-[#08090d] border-r border-border relative">
        <div className="absolute top-1/4 left-1/4 w-72 h-72 rounded-full bg-indigo-500/5 blur-[120px] pointer-events-none animate-pulse-glow"></div>
        <div className="absolute bottom-1/4 right-1/4 w-72 h-72 rounded-full bg-emerald-500/5 blur-[120px] pointer-events-none animate-pulse-glow"></div>
        
        {/* Top header */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-tr from-indigo-500 to-violet-600 flex items-center justify-center">
            <span className="font-extrabold text-white text-lg font-outfit">N</span>
          </div>
          <span className="font-bold text-xl font-outfit tracking-tight text-white">NextRound AI</span>
        </div>

        {/* Hero copy */}
        <div className="my-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold">
            <Sparkles size={12} />
            <span>Next-Gen Career Acceleration</span>
          </div>
          <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight font-outfit leading-tight text-white">
            Excel in your <br />
            <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-emerald-400 bg-clip-text text-transparent">
              technical rounds
            </span>
          </h2>
          <p className="text-gray-400 leading-relaxed max-w-md">
            NextRound AI combines ATS analysis, RAG matching, and WebSocket dynamic technical simulator agents to prepare you for actual interview processes.
          </p>

          <div className="space-y-4 pt-4">
            {[
              "Real-time WebSocket coding editor synchronization.",
              "Adaptive follow-ups based on candidate depth.",
              "Grammar, formatting, and ATS scoring engines.",
              "Comprehensive analytical metrics and filler word trackers."
            ].map((text, idx) => (
              <div key={idx} className="flex items-start gap-3">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 mt-2 shrink-0"></span>
                <span className="text-sm text-gray-300">{text}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <p className="text-xs text-gray-600">© 2026 NextRound AI. Deployment Ready.</p>
      </div>

      {/* Right side form panel */}
      <div className="flex flex-col justify-center px-6 py-12 lg:px-24 bg-[#08090d] relative z-10">
        <div className="max-w-md w-full mx-auto space-y-8">
          <div>
            <h2 className="text-3xl font-extrabold font-outfit text-white">
              {isRegister ? "Create your account" : "Sign in to NextRound"}
            </h2>
            <p className="text-sm text-gray-500 mt-2">
              {isRegister ? "Already registered?" : "New to the platform?"}{" "}
              <button 
                onClick={() => {
                  setError("");
                  setIsRegister(!isRegister);
                }}
                className="text-indigo-400 hover:text-indigo-300 font-semibold"
              >
                {isRegister ? "Sign in here" : "Get started for free"}
              </button>
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-xl">
                {error}
              </div>
            )}

            {isRegister && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-gray-400">Full Name</label>
                <div className="relative">
                  <User size={16} className="absolute left-3.5 top-3.5 text-gray-500" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Jane Doe"
                    className="w-full bg-[#111219] border border-border rounded-xl py-3 pl-10 pr-4 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-400">Email Address</label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-3.5 text-gray-500" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full bg-[#111219] border border-border rounded-xl py-3 pl-10 pr-4 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-gray-400">Password</label>
              <div className="relative">
                <Lock size={16} className="absolute left-3.5 top-3.5 text-gray-500" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-[#111219] border border-border rounded-xl py-3 pl-10 pr-4 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-medium py-3 rounded-xl shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 transition-all duration-200"
            >
              {loading ? (
                <span>Processing...</span>
              ) : (
                <>
                  <span>{isRegister ? "Create Account" : "Sign In"}</span>
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          {/* Quick Sandbox Bypass */}
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-border"></div></div>
            <div className="relative flex justify-center text-xs uppercase"><span className="bg-[#08090d] px-2 text-gray-500">Or Sandbox Demo</span></div>
          </div>

          <button
            onClick={handleDemoLogin}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 text-emerald-400 font-medium py-3 rounded-xl transition-all duration-200"
          >
            <ShieldCheck size={18} />
            <span>Instant Demo Admin Access</span>
          </button>
        </div>
      </div>
    </main>
  );
}
