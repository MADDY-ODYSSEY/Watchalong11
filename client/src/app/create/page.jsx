"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { extractYouTubeId } from "@/utils/youtube";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useSavedUserName } from "@/utils/userPrefs";

export default function CreatePartyPage() {
  const router = useRouter();
  const savedUserName = useSavedUserName("User");
  const [draftName, setDraftName] = useState(null);
  const userName = draftName !== null ? draftName : savedUserName;

  const [title, setTitle] = useState("Stream 1");
  const [youtubeUrl, setYoutubeUrl] = useState("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  const [isPublic, setIsPublic] = useState(true);

  const handleCreate = (e) => {
    e.preventDefault();
    const cleanName = userName.trim() || "Host";
    try {
      localStorage.setItem("w11_username", cleanName);
    } catch {
      // Ignore storage errors
    }

    const slug = Math.random().toString(36).substring(2, 7);
    const roomId = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 18)}-${slug}`;
    const videoId = extractYouTubeId(youtubeUrl);

    const params = new URLSearchParams({
      title: title.trim() || "Live Match Watchalong",
      videoId,
      isPublic: String(isPublic),
    });

    router.push(`/room/${roomId}?${params.toString()}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#090D16] dark:text-slate-100">
      {/* Top Header */}
      <header className="h-14 px-6 border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#111827]/80 backdrop-blur-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="font-extrabold text-lg tracking-tight text-slate-900 dark:text-slate-100 cursor-pointer"
          >
            Watchalong<span className="text-emerald-600 dark:text-emerald-400">11</span>
          </button>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Create Party
          </span>
        </div>
        <ThemeToggle />
      </header>

      {/* Main Form */}
      <main className="flex-1 flex flex-col items-center justify-center p-6">
        <div className="max-w-lg w-full space-y-5">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors cursor-pointer"
          >
            ← Back to Home
          </button>

          <form
            onSubmit={handleCreate}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 space-y-5 shadow-sm"
          >
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 tracking-tight">
                Create a Watchalong Party
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                You will be the Host. Your play, pause, and seek actions set the room reference clock.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Your Host Name
              </label>
              <input
                type="text"
                value={userName}
                onChange={(e) => setDraftName(e.target.value)}
                className="w-full bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 transition-colors"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                Match / Room Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Stream 1"
                className="w-full bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 transition-colors"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                YouTube Stream / Video Link
              </label>
              <input
                type="text"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 transition-colors"
                required
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                Room Privacy
              </span>
              <div className="flex rounded-xl bg-slate-100 dark:bg-[#090D16] p-1 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsPublic(true)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                    isPublic
                      ? "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 shadow-sm"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  Public Lobby
                </button>
                <button
                  type="button"
                  onClick={() => setIsPublic(false)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition cursor-pointer ${
                    !isPublic
                      ? "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 shadow-sm"
                      : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                  }`}
                >
                  Private (Link Only)
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 font-bold text-sm transition-colors cursor-pointer shadow-sm"
            >
              Launch Watchalong Room →
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
