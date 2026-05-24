"use client";

import { useEffect, useState } from "react";
import { API_BASE_URL } from "@/lib/api";
import { Activity, Bell, Wifi, WifiOff } from "lucide-react";

export default function Navbar() {
  const [userName, setUserName] = useState("");
  const [isOnline, setIsOnline] = useState(true);
  const [greeting, setGreeting] = useState("Welcome");

  useEffect(() => {
    // Set user name
    const storedName = localStorage.getItem("full_name");
    if (storedName) {
      setUserName(storedName.split(" ")[0]); // Use first name
    }

    // Ping server
    const checkServer = async () => {
      try {
        const res = await fetch(`${API_BASE_URL.replace("/api/v1", "")}/`);
        if (res.ok) setIsOnline(true);
        else setIsOnline(false);
      } catch (e) {
        setIsOnline(false);
      }
    };
    checkServer();
    const interval = setInterval(checkServer, 15000);

    // Set Greeting
    const hour = new Date().getHours();
    if (hour < 12) setGreeting("Good morning");
    else if (hour < 18) setGreeting("Good afternoon");
    else setGreeting("Good evening");

    return () => clearInterval(interval);
  }, []);

  return (
    <header className="h-16 border-b border-border bg-[#0d0e15]/70 backdrop-blur-md flex items-center justify-between px-8 sticky top-0 z-10 w-full">
      <div>
        <h1 className="text-base font-semibold text-white">
          {greeting}{userName ? `, ${userName}` : ""}
        </h1>
        <p className="text-xs text-gray-500">Ready to boost your interview skills?</p>
      </div>

      <div className="flex items-center gap-6">
        {/* Status indicator */}
        <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border ${
          isOnline 
            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" 
            : "bg-red-500/10 text-red-400 border-red-500/20"
        }`}>
          {isOnline ? (
            <>
              <Wifi size={12} className="animate-pulse" />
              <span>Platform Core Online</span>
            </>
          ) : (
            <>
              <WifiOff size={12} />
              <span>Server Offline</span>
            </>
          )}
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-2">
          <button className="p-2 text-gray-400 hover:text-white hover:bg-background-hover rounded-lg transition-colors relative">
            <Bell size={18} />
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 absolute top-2 right-2"></span>
          </button>
        </div>
      </div>
    </header>
  );
}
