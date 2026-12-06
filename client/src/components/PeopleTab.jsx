"use client";

import React from "react";
import { getInitials } from "@/utils/userPrefs";

export function PeopleTab({
  participants,
  voicePeers,
  userId,
  copied,
  onCopyRoomLink,
}) {
  return (
    <div className="flex-1 flex flex-col min-h-0">
      {/* Top Invite Bar */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16]/40 space-y-2.5">
        <button
          type="button"
          onClick={onCopyRoomLink}
          className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold border transition-colors cursor-pointer flex items-center justify-center gap-2 ${
            copied
              ? "bg-emerald-600 text-white border-emerald-600 dark:bg-emerald-500 dark:text-slate-950 dark:border-emerald-500"
              : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 dark:text-emerald-300 dark:border-emerald-500/30"
          }`}
        >
          {copied ? "✓ Room Invite Link Copied!" : "🔗 Copy Room Invite Link"}
        </button>

        <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span className="font-bold uppercase tracking-wider">In Room</span>
          <span>{participants.length} watching</span>
        </div>
      </div>

      {/* Google Meet-Style Participant Roster */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {participants.map((p) => {
          const isMe = p.user_id === userId;
          const inVoice = Boolean(p.in_voice || voicePeers.includes(p.user_id));

          return (
            <div
              key={p.user_id}
              className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center text-xs font-bold shrink-0">
                  {getInitials(p.name)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {p.name}
                    </span>
                    {isMe && (
                      <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                        (You)
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    {p.is_host && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30">
                        👑 Host
                      </span>
                    )}
                    {inVoice && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30">
                        🎙️ In Voice
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
