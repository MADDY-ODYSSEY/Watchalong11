"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ThemeToggle } from "@/components/ThemeToggle";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function getInitials(name = "?") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function PublicStreamsPage() {
  const router = useRouter();
  const [userName, setUserName] = useState("Fan");
  const [searchQuery, setSearchQuery] = useState("");
  const [publicRooms, setPublicRooms] = useState([]);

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

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const res = await fetch(`${API_BASE}/rooms`);
        if (res.ok) setPublicRooms(await res.json());
      } catch {
        // Backend starting up
      }
    };
    fetchRooms();
    const timer = setInterval(fetchRooms, 3000);
    return () => clearInterval(timer);
  }, []);

  const handleNameChange = (value) => {
    setUserName(value);
    try {
      localStorage.setItem("w11_username", value.trim() || "Fan");
    } catch {
      // Ignore storage access errors
    }
  };

  const handleJoinStream = (roomId) => {
    try {
      localStorage.setItem("w11_username", userName.trim() || "Fan");
    } catch {
      // Ignore storage access errors
    }
    router.push(`/room/${roomId}`);
  };

  const handleHostStream = () => {
    try {
      localStorage.setItem("w11_username", userName.trim() || "Fan");
    } catch {
      // Ignore storage access errors
    }
    router.push("/create");
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredRooms = normalizedQuery
    ? publicRooms.filter(
        (room) =>
          String(room.title || "").toLowerCase().includes(normalizedQuery) ||
          String(room.host_name || "").toLowerCase().includes(normalizedQuery)
      )
    : publicRooms;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#090D16] dark:text-slate-100">
      {/* YouTube-Style Top Navigation Bar */}
      <header className="sticky top-0 z-20 px-4 sm:px-6 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#111827]/90 backdrop-blur-sm flex flex-wrap items-center justify-between gap-3">
        {/* Left: Logo + Search Input */}
        <div className="flex items-center gap-4 flex-1 min-w-[260px]">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="flex items-center gap-2 font-extrabold tracking-tight text-base sm:text-lg text-slate-900 dark:text-slate-100 cursor-pointer shrink-0"
          >
            <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-600 dark:bg-emerald-500" />
            <span>
              Watchalong<span className="text-emerald-600 dark:text-emerald-400">11</span>
            </span>
          </button>

          <div className="relative flex-1 max-w-md">
            <svg
              className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.3-4.3" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search live public watchalongs by title or host..."
              className="w-full bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 rounded-full pl-9 pr-4 py-1.5 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 transition"
            />
          </div>
        </div>

        {/* Right: Inline Name + Host Stream + Theme Toggle */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden sm:flex items-center gap-2 bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 rounded-xl px-2.5 py-1">
            <label
              htmlFor="streams-display-name"
              className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0"
            >
              Your Name
            </label>
            <input
              id="streams-display-name"
              type="text"
              value={userName}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Fan"
              className="w-28 bg-transparent text-xs font-medium text-slate-900 dark:text-slate-100 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleHostStream}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 text-xs font-bold transition cursor-pointer shadow-xs shrink-0"
          >
            + Host Stream
          </button>

          <ThemeToggle />
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Section Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Live Public Streams
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any stream card to jump into the room and watch in native HD with your own controls.
            </p>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30">
            <span className="h-2 w-2 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse" />
            {publicRooms.length} {publicRooms.length === 1 ? "Stream" : "Streams"} Live
          </span>
        </div>

        {/* Mobile Inline Display Name */}
        <div className="sm:hidden bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3 shadow-sm">
          <label
            htmlFor="streams-display-name-mobile"
            className="text-xs font-medium text-slate-600 dark:text-slate-400 shrink-0"
          >
            Your Name
          </label>
          <input
            id="streams-display-name-mobile"
            type="text"
            value={userName}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="Fan"
            className="flex-1 bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500"
          />
        </div>

        {/* Empty State vs Filtered Empty vs Stream Grid */}
        {publicRooms.length === 0 ? (
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center shadow-sm flex flex-col items-center justify-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-500/15 border border-amber-200 dark:border-amber-500/30 flex items-center justify-center text-2xl">
              📺
            </div>
            <div className="space-y-1.5 max-w-md">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                No public streams live right now
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                Be the first to fire up a public watchalong room and invite fans to join your commentary.
              </p>
            </div>
            <button
              type="button"
              onClick={handleHostStream}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 text-xs sm:text-sm font-bold transition cursor-pointer shadow-xs"
            >
              Start the First Public Stream →
            </button>
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center shadow-sm space-y-3">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              No streams match &ldquo;{searchQuery.trim()}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#090D16] hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
            >
              Clear Search
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRooms.map((room) => (
              <button
                key={room.room_id}
                type="button"
                onClick={() => handleJoinStream(room.room_id)}
                className="group text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-emerald-500/60 dark:hover:border-emerald-500/50 rounded-2xl p-3 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col gap-3"
              >
                {/* 16:9 YouTube Thumbnail */}
                <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-900">
                  <img
                    src={`https://img.youtube.com/vi/${room.video_id || "dQw4w9WgXcQ"}/hqdefault.jpg`}
                    alt={room.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />

                  {/* Top-Left Live Pill */}
                  <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase bg-rose-600/95 text-white shadow-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                    ● LIVE WATCHALONG
                  </span>

                  {/* Bottom-Right Watcher Count */}
                  <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-black/75 text-white backdrop-blur-xs">
                    👥 {room.watcher_count} watching
                  </span>
                </div>

                {/* Card Metadata Below Thumbnail */}
                <div className="flex items-start gap-3 px-1 pb-1">
                  <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                    {getInitials(room.host_name)}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition">
                      {room.title}
                    </h2>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="truncate">
                        Hosted by{" "}
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {room.host_name}
                        </span>
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 shrink-0">
                        {room.voice_mode === "STAGE_ONLY" ? "Stage Mode" : "Open Mic"}
                      </span>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
