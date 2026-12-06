"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function JoinPartyPage() {
  const router = useRouter();
  const [userName, setUserName] = useState("Friend");
  const [roomInput, setRoomInput] = useState("");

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

  const joinRoom = (targetRoomId) => {
    const cleanName = userName.trim() || "Fan";
    try {
      localStorage.setItem("w11_username", cleanName);
    } catch {
      // Ignore storage access errors
    }

    // Support pasting either a raw room ID or a full URL like http://localhost:3000/room/barca-123
    let extractedId = targetRoomId.trim();
    if (extractedId.includes("/room/")) {
      extractedId = extractedId.split("/room/")[1].split("?")[0];
    }
    if (!extractedId) return;

    router.push(`/room/${extractedId}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#090D16] dark:text-slate-100">
      {/* Top Header */}
      <header className="h-14 px-6 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#111827]/80 backdrop-blur-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="font-bold tracking-tight text-base text-slate-900 dark:text-slate-100 cursor-pointer"
          >
            Watchalong<span className="text-emerald-600 dark:text-emerald-400">11</span>
          </button>
          <span className="text-slate-300 dark:text-slate-700">/</span>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Join Party
          </span>
        </div>
        <ThemeToggle />
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-10">
        <div className="max-w-lg w-full space-y-5">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition cursor-pointer"
          >
            ← Back to Home
          </button>

          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-7 sm:p-8 space-y-6 shadow-sm">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-sky-50 text-sky-700 border border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30">
                🎟️ Private Room Access
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 pt-1">
                Join a Watchalong Party
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Enter your friend’s private room code or paste their invite link to join directly.
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="join-display-name"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Your Display Name
              </label>
              <input
                id="join-display-name"
                type="text"
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-500 transition"
              />
            </div>

            {/* Join Private Link / Code */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                joinRoom(roomInput);
              }}
              className="space-y-2"
            >
              <label
                htmlFor="join-room-input"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Paste Invite Link or Room Code
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="join-room-input"
                  type="text"
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value)}
                  placeholder="e.g. barcelona-vs-real-a1b2c or full room URL"
                  className="flex-1 bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-sky-500 transition"
                  required
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white dark:bg-sky-500 dark:hover:bg-sky-400 dark:text-slate-950 font-bold text-sm transition cursor-pointer shrink-0"
                >
                  Join Room
                </button>
              </div>
            </form>

            {/* Subtle Footer Link to Public Streams */}
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800 text-center">
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.setItem("w11_username", userName.trim() || "Fan");
                  } catch {
                    // Ignore storage access errors
                  }
                  router.push("/streams");
                }}
                className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-amber-600 dark:hover:text-amber-400 transition cursor-pointer"
              >
                Looking for open rooms? Browse Public Streams →
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
