"use client";

import React, { useEffect, useState } from "react";
import { extractYouTubeId } from "@/utils/youtube";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export function Lobby({ onJoinRoom }) {
  const [userName, setUserName] = useState("User");
  const [title, setTitle] = useState("Stream 1");
  const [youtubeUrl, setYoutubeUrl] = useState("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
  const [isPublic, setIsPublic] = useState(true);
  const [joinCode, setJoinCode] = useState("");
  const [publicRooms, setPublicRooms] = useState([]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const roomFromUrl = params.get("room");
    if (roomFromUrl) setJoinCode(roomFromUrl);
  }, []);

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        const res = await fetch(`${API_BASE}/rooms`);
        if (res.ok) setPublicRooms(await res.json());
      } catch {
        // Server starting up
      }
    };
    fetchRooms();
    const timer = setInterval(fetchRooms, 3000);
    return () => clearInterval(timer);
  }, []);

  const handleCreate = (e) => {
    e.preventDefault();
    const slug = Math.random().toString(36).substring(2, 7);
    const roomId = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 18)}-${slug}`;
    onJoinRoom({
      roomId,
      userName: userName.trim() || "Host",
      title: title.trim() || "Live Match Watchalong",
      videoId: extractYouTubeId(youtubeUrl),
      isPublic,
    });
  };

  const handleJoinByCode = (e) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    onJoinRoom({
      roomId: joinCode.trim(),
      userName: userName.trim() || "Friend",
      title: "Watchalong Party",
      videoId: "",
      isPublic: true,
    });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-slate-950 text-slate-100">
      <div className="max-w-4xl w-full space-y-8">
        <div className="text-center space-y-2">
          <span className="px-3 py-1 text-xs font-semibold uppercase tracking-wider rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
            Zero-Quality-Loss Watch Parties
          </span>
          <h1 className="text-4xl font-extrabold tracking-tight text-white">
            Watchalong<span className="text-emerald-400">11</span>
          </h1>
          <p className="text-slate-400 text-sm max-w-xl mx-auto">
            Stream locally in full HD on your laptop while our shared clock, voice lounge, and AI Spoiler Shield keep your squad locked in.
          </p>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-4 flex items-center justify-between gap-4">
          <label className="text-sm font-medium text-slate-300">Your Watch-Party Name:</label>
          <input
            type="text"
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            placeholder="Enter your name"
            className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white focus:outline-none focus:border-emerald-500 w-64"
          />
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <form
            onSubmit={handleCreate}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-xl"
          >
            <h2 className="text-lg font-bold text-white">Create a Watchalong Room</h2>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Match / Room Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">YouTube Stream / Highlights URL</label>
              <input
                type="text"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                required
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-slate-400">Room Visibility:</span>
              <div className="flex rounded-lg bg-slate-950 p-1 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsPublic(true)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition cursor-pointer ${
                    isPublic ? "bg-emerald-500 text-slate-950 font-semibold" : "text-slate-400"
                  }`}
                >
                  Public Lobby
                </button>
                <button
                  type="button"
                  onClick={() => setIsPublic(false)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition cursor-pointer ${
                    !isPublic ? "bg-amber-500 text-slate-950 font-semibold" : "text-slate-400"
                  }`}
                >
                  Private (Link Only)
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition cursor-pointer"
            >
              Start Watchalong Party →
            </button>
          </form>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-6 shadow-xl">
            <form onSubmit={handleJoinByCode} className="space-y-3">
              <h2 className="text-lg font-bold text-white">Join via Invite Code / Link</h2>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  placeholder="Paste room ID"
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold transition cursor-pointer"
                >
                  Join
                </button>
              </div>
            </form>

            <div className="space-y-3 flex-1">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-300">Live Public Rooms</h3>
                <span className="text-xs text-emerald-400">● {publicRooms.length} Live</span>
              </div>

              {publicRooms.length === 0 ? (
                <div className="border border-dashed border-slate-800 rounded-xl p-6 text-center text-xs text-slate-500">
                  No public watchalongs active yet. Create one on the left!
                </div>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {publicRooms.map((room) => (
                    <div
                      key={room.room_id}
                      className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/40 transition"
                    >
                      <div>
                        <p className="text-sm font-semibold text-white">{room.title}</p>
                        <p className="text-xs text-slate-400">
                          Host: {room.host_name} • {room.watcher_count} watching
                        </p>
                      </div>
                      <button
                        onClick={() =>
                          onJoinRoom({
                            roomId: room.room_id,
                            userName: userName.trim() || "Fan",
                            title: room.title,
                            videoId: room.video_id,
                            isPublic: true,
                          })
                        }
                        className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-400 hover:text-slate-950 text-xs font-bold transition cursor-pointer"
                      >
                        Join
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}