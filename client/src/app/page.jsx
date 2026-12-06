"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function HomeLandingPage() {
  const router = useRouter();
  const [userName, setUserName] = useState("User");

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem("w11_username");
        if (saved) setUserName(saved);
      } catch {
        // Ignore storage access errors
      }
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const handleNavigate = (path) => {
    try {
      localStorage.setItem("w11_username", userName.trim() || "Fan");
    } catch {
      // Ignore storage access errors
    }
    router.push(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#090D16] dark:text-slate-100">
      {/* Minimal Top Header */}
      <header className="h-14 px-6 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#111827]/80 backdrop-blur-sm flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-600 dark:bg-emerald-500" />
          <span className="font-bold tracking-tight text-base text-slate-900 dark:text-slate-100">
            Watchalong<span className="text-emerald-600 dark:text-emerald-400">11</span>
          </span>
        </div>
        <ThemeToggle />
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-12">
        <div className="max-w-5xl w-full space-y-10">
          {/* Hero Header */}
          <div className="text-center space-y-3.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold uppercase tracking-wider rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30">
              Zero-Quality-Loss Sports Watch Parties
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
              Watchalong<span className="text-emerald-600 dark:text-emerald-400">11</span>
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
              Stream in full native HD on your own screen while staying connected with your squad, AI Spoiler Shield, live polls, and voice banter.
            </p>
          </div>

          {/* Display Name Bar */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3 max-w-xl mx-auto">
            <label
              htmlFor="home-display-name"
              className="text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Your Display Name
            </label>
            <input
              id="home-display-name"
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Enter your name"
              className="bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 w-full sm:w-64 transition"
            />
          </div>

          {/* Balanced 3-Card Action Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl w-full">
            {/* Card 1: Create a Party */}
            <button
              type="button"
              onClick={() => handleNavigate("/create")}
              className="group text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 rounded-2xl p-7 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-6"
            >
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center text-xl">
                  🎬
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition">
                  Create a Party
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Start a Public or Private watchalong room, paste any YouTube match link, and invite your squad.
                </p>
              </div>
              <span className="inline-flex items-center justify-center w-full py-2.5 px-4 rounded-xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-500/15 group-hover:bg-emerald-600 group-hover:border-emerald-600 group-hover:text-white dark:group-hover:bg-emerald-500 dark:group-hover:border-emerald-500 dark:group-hover:text-slate-950 text-emerald-700 dark:text-emerald-300 text-sm font-semibold transition">
                Host a Watchalong →
              </span>
            </button>

            {/* Card 2: Join a Party */}
            <button
              type="button"
              onClick={() => handleNavigate("/join")}
              className="group text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-sky-500 dark:hover:border-sky-500 rounded-2xl p-7 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-6"
            >
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-500/15 border border-sky-200 dark:border-sky-500/30 flex items-center justify-center text-xl">
                  🎟️
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition">
                  Join a Party
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Have a private room code or invite link from a friend? Enter it here to jump straight into their party.
                </p>
              </div>
              <span className="inline-flex items-center justify-center w-full py-2.5 px-4 rounded-xl border border-sky-200 dark:border-sky-500/30 bg-sky-50 dark:bg-sky-500/15 group-hover:bg-sky-600 group-hover:text-white dark:group-hover:bg-sky-500 dark:group-hover:text-slate-950 text-sky-700 dark:text-sky-300 text-sm font-semibold transition">
                Enter Invite Code →
              </span>
            </button>

            {/* Card 3: Public Streams */}
            <button
              type="button"
              onClick={() => handleNavigate("/streams")}
              className="group text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-amber-500 dark:hover:border-amber-500 rounded-2xl p-7 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between space-y-6"
            >
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-xl">
                  📺
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 group-hover:text-amber-600 dark:group-hover:text-amber-400 transition">
                  Public Streams
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  Explore live public watchalongs happening right now in a visual stream grid and jump into any room.
                </p>
              </div>
              <span className="inline-flex items-center justify-center w-full py-2.5 px-4 rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/15 group-hover:bg-amber-500 group-hover:text-white dark:group-hover:bg-amber-400 dark:group-hover:text-slate-950 text-amber-700 dark:text-amber-300 text-sm font-semibold transition">
                Explore Public Streams →
              </span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
