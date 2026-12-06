"use client";

import React, { useEffect, useRef, useState } from "react";
import { formatSeconds } from "@/utils/youtube";

export function ChatTab({
  messages,
  myVideoTime,
  userId,
  spoilersEnabled,
  onToggleSpoilers,
  onSendChat,
}) {
  const [input, setInput] = useState("");
  const bottomRef = useRef(null);

  // Filter out spoilers completely when Spoilers is OFF (no placeholder cards)
  const visibleMessages = messages.filter((msg) => {
    if (spoilersEnabled || msg.sender_id === userId) return true;
    const isFromFutureTimestamp = msg.video_time > myVideoTime + 2.0;
    return !msg.is_spoiler && !isFromFutureTimestamp;
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [visibleMessages.length]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const clean = input.trim();
    if (!clean) return;
    onSendChat(clean);
    setInput("");
  };

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Sub-header with Spoilers Toggle */}
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-[#090D16]/40">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Banter Stream
        </span>

        <button
          type="button"
          onClick={onToggleSpoilers}
          title="Toggle receiving spoiler messages from ahead in the match"
          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
            spoilersEnabled
              ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30"
              : "bg-white text-slate-600 border-slate-200 hover:border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
          }`}
        >
          Spoilers: {spoilersEnabled ? "ON" : "OFF"}
        </button>
      </div>

      {/* Banter Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {visibleMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 text-xs text-slate-500 dark:text-slate-400 space-y-1.5">
            <p className="font-semibold text-slate-700 dark:text-slate-200">
              No banter yet
            </p>
            <p className="leading-relaxed">
              Chat freely with your squad. While <strong>Spoilers: OFF</strong>, spoiler messages from ahead in the match stay completely hidden until your stream catches up.
            </p>
          </div>
        ) : (
          visibleMessages.map((msg) => (
            <div
              key={msg.id}
              className={`p-3 rounded-xl border text-xs space-y-1.5 shadow-xs ${
                msg.is_prediction
                  ? "bg-amber-50/70 border-amber-200 dark:bg-amber-500/10 dark:border-amber-500/30"
                  : msg.is_spoiler
                  ? "bg-rose-50/70 border-rose-200 dark:bg-rose-500/10 dark:border-rose-500/30"
                  : "bg-slate-50 border-slate-200 dark:bg-[#090D16] dark:border-slate-800"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <span className="font-bold text-slate-900 dark:text-slate-100 truncate">
                    {msg.sender_name}
                  </span>
                  {msg.is_prediction && (
                    <span className="px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30 text-[10px] font-bold">
                      📌 RECEIPT
                    </span>
                  )}
                  {msg.is_spoiler && (
                    <span className="px-1.5 py-0.5 rounded-md bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-500/20 dark:text-rose-300 dark:border-rose-500/30 text-[10px] font-bold">
                      🚨 {msg.spoiler_tag || "SPOILER"}
                    </span>
                  )}
                </div>
                <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400 shrink-0">
                  @{formatSeconds(msg.video_time)}
                </span>
              </div>

              <p className="text-slate-800 dark:text-slate-100 leading-relaxed break-words">
                {msg.text}
              </p>

              {msg.referee_quip && (
                <p className="text-[11px] text-amber-700 dark:text-amber-300 font-medium pt-0.5">
                  {msg.referee_quip}
                </p>
              )}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* Pinned Bottom Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="p-3 bg-white dark:bg-[#111827] border-t border-slate-200 dark:border-slate-800 flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Send banter (@${formatSeconds(myVideoTime)})...`}
          className="flex-1 bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 transition-colors"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 font-bold text-xs transition-colors cursor-pointer shrink-0"
        >
          Send
        </button>
      </form>
    </div>
  );
}
