"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { WS_BASE_URL, apiFetch } from "@/lib/api";
import Sidebar from "@/components/sidebar";
import Navbar from "@/components/navbar";
import { 
  Send, RefreshCw, Code, MessageSquare, Timer, Award, AlertTriangle, ArrowLeft, LayoutDashboard, Terminal
} from "lucide-react";

export default function InterviewRoom() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.sessionId as string;

  const [session, setSession] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [codeValue, setCodeValue] = useState(`def solve(inputs):\n    # Write your solution here\n    pass`);
  const [typing, setTyping] = useState(false);
  const [connected, setConnected] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(1800); // 30 minutes
  const [feedback, setFeedback] = useState<any>(null);
  const [error, setError] = useState("");
  
  const wsRef = useRef<WebSocket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // 1. Fetch Session Info
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    const fetchSession = async () => {
      try {
        const sess = await apiFetch(`/interviews/sessions/${sessionId}`);
        setSession(sess);
        if (sess.status === "completed") {
          // If already completed, load feedback report
          const fb = await apiFetch(`/interviews/sessions/${sessionId}/feedback`);
          setFeedback(fb);
        } else {
          // Load previous messages if any
          const msgs = await apiFetch(`/interviews/sessions/${sessionId}/messages`);
          setMessages(msgs.map((m: any) => ({
            id: m.id,
            sender: m.sender,
            content: m.content,
            code_solution: m.code_solution,
            timestamp: m.timestamp
          })));
          // Init WS
          initWebSocket();
        }
      } catch (e: any) {
        setError(e.message || "Failed to load session info.");
      }
    };
    fetchSession();

    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, [sessionId, router]);

  // 2. Timer Loop
  useEffect(() => {
    if (feedback || !connected) return;
    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [feedback, connected]);

  // 3. Auto Scroll messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const initWebSocket = () => {
    const token = localStorage.getItem("token");
    const ws = new WebSocket(`${WS_BASE_URL}/interviews/ws/${sessionId}`);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
    };

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      
      switch (data.event) {
        case "message":
          setMessages((prev) => [...prev, {
            id: data.id,
            sender: data.sender,
            content: data.content,
            timestamp: data.timestamp
          }]);
          break;
        case "typing":
          setTyping(data.typing);
          break;
        case "editor_sync":
          // If code changed elsewhere (admin view or sync)
          if (data.code !== codeValue) {
            setCodeValue(data.code);
          }
          break;
        case "completed":
          setFeedback(data.feedback);
          setTyping(false);
          if (wsRef.current) wsRef.current.close();
          break;
        default:
          break;
      }
    };

    ws.onclose = () => {
      setConnected(false);
    };

    ws.onerror = () => {
      setError("WebSocket connection failed. Retry connecting...");
      setConnected(false);
    };
  };

  const handleSendMessage = () => {
    if (!inputValue.trim() || !wsRef.current || !connected) return;
    
    // Send message structure
    wsRef.current.send(JSON.stringify({
      event: "chat_message",
      content: inputValue
    }));
    
    setInputValue("");
  };

  const handleCodeChange = (newCode: string) => {
    setCodeValue(newCode);
    if (wsRef.current && connected) {
      wsRef.current.send(JSON.stringify({
        event: "editor_change",
        code: newCode
      }));
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // Render Feedback Report Panel
  if (feedback) {
    return (
      <div className="flex min-h-screen bg-[#08090d]">
        <Sidebar />
        <main className="flex-1 pl-64 flex flex-col">
          <Navbar />
          <div className="p-8 max-w-5xl w-full mx-auto space-y-8">
            <div className="flex justify-between items-center">
              <div>
                <span className="text-[10px] uppercase font-bold text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-xl border border-indigo-500/20">Evaluation Completed</span>
                <h2 className="text-3xl font-extrabold text-white font-outfit mt-2">Interview Summary</h2>
                <p className="text-xs text-gray-500">Constructive feedback based on your responses and solutions</p>
              </div>
              <button 
                onClick={() => router.push("/dashboard")}
                className="flex items-center gap-2 bg-[#12131a] hover:bg-[#181a24] border border-border px-4 py-2 rounded-xl text-sm text-gray-300 font-semibold transition-colors"
              >
                <LayoutDashboard size={16} />
                <span>Return to Dashboard</span>
              </button>
            </div>

            {/* Score grids */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Overall Score */}
              <div className="glass-card p-6 rounded-2xl flex flex-col items-center justify-center space-y-3">
                <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Overall score</span>
                <div className="w-24 h-24 rounded-full border-4 border-indigo-500 bg-indigo-500/5 flex items-center justify-center font-extrabold text-3xl text-white font-outfit">
                  {feedback.overall_score}%
                </div>
                <span className="text-xs text-indigo-400 font-medium">Ready for next round</span>
              </div>

              {/* Subscores */}
              <div className="glass-card p-6 rounded-2xl col-span-2 space-y-4">
                <h4 className="text-sm font-bold text-white font-outfit">Core Metric Ratings</h4>
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-gray-400">Technical Depth</span>
                      <span className="text-white">{feedback.technical_score}%</span>
                    </div>
                    <div className="h-2 bg-background-card border border-border rounded-full overflow-hidden">
                      <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${feedback.technical_score}%` }}></div>
                    </div>
                  </div>
                  
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-gray-400">Communication Quality</span>
                      <span className="text-white">{feedback.communication_score}%</span>
                    </div>
                    <div className="h-2 bg-background-card border border-border rounded-full overflow-hidden">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${feedback.communication_score}%` }}></div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3.5 bg-background-card border border-border rounded-xl">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="text-amber-400 shrink-0" size={18} />
                      <span className="text-xs text-gray-300 font-medium">Detected Filler Words</span>
                    </div>
                    <span className="text-xs font-bold text-amber-400 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20">
                      {feedback.filler_word_count} occurrence{feedback.filler_word_count !== 1 && "s"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
              {/* Detailed analytics subscores list */}
              <div className="glass-card p-6 rounded-2xl md:col-span-2 space-y-4">
                <h3 className="text-sm font-bold text-white font-outfit">Skill Competencies</h3>
                <div className="space-y-3.5">
                  {feedback.detailed_analytics && Object.entries(feedback.detailed_analytics).map(([skill, score]: any) => (
                    <div key={skill} className="flex items-center justify-between py-1 border-b border-border last:border-0">
                      <span className="text-xs text-gray-400 font-medium">{skill}</span>
                      <span className="text-xs font-bold text-white">{score}%</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action plan list */}
              <div className="glass-card p-6 rounded-2xl md:col-span-3 space-y-4">
                <h3 className="text-sm font-bold text-white font-outfit flex items-center gap-2">
                  <Award size={18} className="text-indigo-400" />
                  <span>Actionable Suggestions</span>
                </h3>
                <ul className="space-y-4">
                  {feedback.suggestions && feedback.suggestions.map((sug: string, idx: number) => (
                    <li key={idx} className="flex gap-3 text-xs text-gray-400 leading-relaxed">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-2 shrink-0"></span>
                      <span>{sug}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Active Simulator Room View
  return (
    <div className="flex min-h-screen bg-[#08090d]">
      <Sidebar />
      <main className="flex-1 pl-64 flex flex-col">
        {/* Navbar with timer status and WebSocket connection indicators */}
        <header className="h-16 border-b border-border bg-[#0d0e15]/70 backdrop-blur-md flex items-center justify-between px-8 sticky top-0 z-10 w-full">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => router.push("/interview")}
              className="p-2 text-gray-500 hover:text-white rounded-lg transition-colors"
            >
              <ArrowLeft size={16} />
            </button>
            <div>
              <h1 className="text-sm font-bold text-white uppercase tracking-wider">{session?.role_type || "Technical"} Mock</h1>
              <span className="text-[10px] text-gray-500">{session?.difficulty || "Medium"} Difficulty</span>
            </div>
          </div>

          <div className="flex items-center gap-6">
            {/* Timer status */}
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold">
              <Timer size={14} />
              <span>Time Left: {formatTime(timeRemaining)}</span>
            </div>

            {/* Socket status */}
            <div className={`w-2.5 h-2.5 rounded-full ${connected ? "bg-emerald-500 shadow-md shadow-emerald-500/20" : "bg-red-500"}`}></div>
          </div>
        </header>

        {/* Dual panel Grid layout */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 overflow-hidden h-[calc(100vh-4rem)]">
          {/* Left Panel: Chat messages loop */}
          <div className="flex flex-col border-r border-border bg-[#0b0c11] h-full overflow-hidden">
            {/* Thread Area */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4 min-w-0">
              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-xs rounded-xl flex items-center gap-2">
                  <AlertTriangle size={14} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {messages.map((m, idx) => {
                const isAI = m.sender === "ai";
                return (
                  <div 
                    key={idx} 
                    className={`flex ${isAI ? "justify-start" : "justify-end"} items-start gap-3`}
                  >
                    {isAI && (
                      <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
                        <Terminal size={14} className="text-indigo-400" />
                      </div>
                    )}
                    <div className={`p-4 rounded-2xl max-w-md text-xs leading-relaxed border ${
                      isAI 
                        ? "bg-[#12131a] border-border text-gray-200" 
                        : "bg-indigo-500 text-white border-transparent"
                    }`}>
                      <p className="whitespace-pre-line">{m.content}</p>
                    </div>
                  </div>
                );
              })}

              {typing && (
                <div className="flex justify-start items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
                    <Terminal size={14} className="text-indigo-400" />
                  </div>
                  <div className="p-3 rounded-2xl bg-[#12131a] border border-border flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.2s]"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-bounce [animation-delay:0.4s]"></span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Form Footer */}
            <div className="p-4 border-t border-border bg-[#0d0e15]/40 flex gap-3">
              <input
                type="text"
                value={inputValue}
                disabled={!connected}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") handleSendMessage();
                }}
                placeholder={connected ? "Type your response to the interviewer..." : "Connecting to interviewer agent..."}
                className="flex-1 bg-[#111219] border border-border rounded-xl px-4 py-3 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={handleSendMessage}
                disabled={!inputValue.trim() || !connected}
                className="p-3 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-50 text-white rounded-xl transition-all"
              >
                <Send size={16} />
              </button>
            </div>
          </div>

          {/* Right Panel: Coding Editor buffer */}
          <div className="flex flex-col bg-[#07080b] h-full overflow-hidden">
            {/* Toolbar header */}
            <div className="h-12 border-b border-border bg-[#0c0d12] flex items-center justify-between px-6 shrink-0">
              <div className="flex items-center gap-2">
                <Code size={16} className="text-indigo-400" />
                <span className="text-xs font-bold text-gray-300">Live Coding Editor (Python Sandbox)</span>
              </div>
              <span className="text-[10px] text-gray-500 bg-background-card px-2 py-0.5 border border-border rounded uppercase">UTF-8 buffer</span>
            </div>

            {/* Editor body text area */}
            <div className="flex-1 relative">
              <textarea
                value={codeValue}
                onChange={(e) => handleCodeChange(e.target.value)}
                className="w-full h-full bg-[#08090d] text-emerald-400 font-mono text-xs p-6 border-0 focus:ring-0 focus:outline-none resize-none"
                style={{ tabSize: 4 }}
              ></textarea>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
