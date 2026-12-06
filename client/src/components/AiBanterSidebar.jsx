"use client";

import React, { useEffect, useRef, useState } from "react";
import { formatSeconds } from "@/utils/youtube";

export function AiBanterSidebar({
  participants,
  messages,
  activePoll,
  groupWrap,
  myVideoTime,
  userId,
  onSendChat,
  onCreatePoll,
  onVotePoll,
  onGenerateWrap,
}) {
  const [input, setInput] = useState("");
  // Spoilers button: OFF by default (when OFF, spoilers and ahead-of-stream messages are completely hidden)
  const [spoilersEnabled, setSpoilersEnabled] = useState(false);

  // Personal Poll Builder state
  const [showPollForm, setShowPollForm] = useState(false);
  const [customQuestion, setCustomQuestion] = useState("");
  const [customOptions, setCustomOptions] = useState(["", "", ""]);

  // Toggle for viewing who voted for whom (only visible after voting & clicking View Voters)
  const [showVoters, setShowVoters] = useState(false);

  const bottomRef = useRef(null);

  useEffect(() => {
    setShowVoters(false);
  }, [activePoll?.id]);

  // Filter out spoilers completely when Spoilers is OFF
  const visibleMessages = messages.filter((msg) => {
    if (spoilersEnabled || msg.sender_id === userId) return true;
    const isFromFutureTimestamp = msg.video_time > myVideoTime + 2.0;
    return !msg.is_spoiler && !isFromFutureTimestamp;
  });

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [visibleMessages.length, activePoll, groupWrap]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const clean = input.trim();
    if (!clean) return;
    onSendChat(clean);
    setInput("");
  };

  const handleCreateCustomPoll = (e) => {
    e.preventDefault();
    const cleanQ = customQuestion.trim();
    const validOpts = customOptions.map((o) => o.trim()).filter(Boolean);
    if (!cleanQ || validOpts.length < 2) return;

    onCreatePoll({ customQuestion: cleanQ, customOptions: validOpts });
    setCustomQuestion("");
    setCustomOptions(["", "", ""]);
    setShowPollForm(false);
  };

  const totalVotes = activePoll
    ? activePoll.options.reduce((sum, opt) => sum + opt.voters.length, 0)
    : 0;

  const myVotedOption = activePoll
    ? activePoll.options.find((opt) => opt.voters.some((v) => v.user_id === userId))
    : null;
  const hasVoted = Boolean(myVotedOption);

  return (
    <div className="h-full flex flex-col bg-slate-900/60">
      {/* 1. Squad Bar + Spoilers Toggle Button (OFF by default) */}
      <div className="p-3 border-b border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Squad ({participants.length})
          </span>
          <button
            type="button"
            onClick={() => setSpoilersEnabled((v) => !v)}
            title="Toggle receiving spoiler messages from ahead in the match"
            className={`px-2.5 py-0.5 rounded text-[11px] font-semibold border transition cursor-pointer ${
              spoilersEnabled
                ? "bg-rose-500/15 text-rose-300 border-rose-500/40"
                : "bg-slate-800 text-slate-300 border-slate-700 hover:border-slate-600"
            }`}
          >
            Spoilers: {spoilersEnabled ? "ON" : "OFF"}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {participants.map((p) => (
            <span
              key={p.user_id}
              className="px-2.5 py-1 rounded-full bg-slate-950 border border-slate-800 text-xs text-slate-200 flex items-center gap-1"
            >
              {p.name}
              {p.is_host && <span className="text-amber-400 text-[10px]">👑</span>}
            </span>
          ))}
        </div>
      </div>

      {/* 2. Referee & Poll Action Bar */}
      <div className="px-3 py-2 bg-slate-950/60 border-b border-slate-800 flex items-center justify-between gap-1.5">
        <span className="text-xs font-bold text-emerald-400 truncate">
          ⚽ Banter & Polls
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setShowPollForm((v) => !v)}
            className="px-2 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold transition cursor-pointer"
          >
            {showPollForm ? "✕ Close" : "➕ Custom Poll"}
          </button>
          <button
            onClick={() => onCreatePoll({})}
            className="px-2 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-400 text-[11px] font-bold transition cursor-pointer"
          >
            ⚡ Quick Poll
          </button>
          <button
            onClick={onGenerateWrap}
            className="px-2 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-400 text-[11px] font-bold transition cursor-pointer"
          >
            🏆 Wrap
          </button>
        </div>
      </div>

      {/* 2b. Personal Custom Poll Builder Form */}
      {showPollForm && (
        <form
          onSubmit={handleCreateCustomPoll}
          className="m-3 mb-0 p-3 rounded-xl bg-slate-950 border border-emerald-500/40 space-y-2 shadow-xl"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-400">
              Create Personal Poll
            </span>
            {customOptions.length < 4 && (
              <button
                type="button"
                onClick={() => setCustomOptions([...customOptions, ""])}
                className="text-[11px] text-sky-400 hover:underline cursor-pointer"
              >
                + Add Option
              </button>
            )}
          </div>

          <input
            type="text"
            value={customQuestion}
            onChange={(e) => setCustomQuestion(e.target.value)}
            placeholder="Ask your squad (e.g. Who scores next?)"
            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
            required
          />

          <div className="space-y-1.5">
            {customOptions.map((opt, idx) => (
              <input
                key={idx}
                type="text"
                value={opt}
                onChange={(e) => {
                  const copy = [...customOptions];
                  copy[idx] = e.target.value;
                  setCustomOptions(copy);
                }}
                placeholder={`Option ${idx + 1}${idx < 2 ? " (required)" : " (optional)"}`}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                required={idx < 2}
              />
            ))}
          </div>

          <button
            type="submit"
            className="w-full py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition cursor-pointer"
          >
            Launch Poll to Room →
          </button>
        </form>
      )}

      {/* 3. Live Secret-Ballot Micro-Poll Card */}
      {activePoll && (
        <div className="m-3 mb-0 p-3 rounded-xl bg-slate-950 border border-sky-500/30 space-y-2.5 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
              📊 Poll {activePoll.created_by ? `by ${activePoll.created_by}` : ""}
            </span>
            <span className="text-[10px] text-slate-400">
              {hasVoted ? `${totalVotes} vote(s) • Locked` : "Cast 1 vote to see results"}
            </span>
          </div>

          <p className="text-xs font-bold text-white">{activePoll.question}</p>

          <div className="space-y-1.5">
            {activePoll.options.map((opt) => {
              const pct = totalVotes > 0 ? Math.round((opt.voters.length / totalVotes) * 100) : 0;
              const isMyChoice = myVotedOption?.id === opt.id;

              return (
                <div key={opt.id} className="space-y-1">
                  <button
                    type="button"
                    disabled={hasVoted}
                    onClick={() => onVotePoll(opt.id)}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg border text-xs relative overflow-hidden transition ${
                      hasVoted
                        ? isMyChoice
                          ? "border-sky-400 bg-sky-500/15 text-white font-semibold cursor-default"
                          : "border-slate-800 bg-slate-900/70 text-slate-300 cursor-default"
                        : "border-slate-700 bg-slate-900 hover:border-sky-400 text-slate-100 cursor-pointer"
                    }`}
                  >
                    {hasVoted && (
                      <div
                        className="absolute inset-y-0 left-0 bg-sky-500/20 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    )}
                    <div className="relative flex items-center justify-between">
                      <span>
                        {isMyChoice ? "✓ " : ""}
                        {opt.label}
                      </span>
                      {hasVoted && (
                        <span className="font-mono text-[11px] text-slate-300">
                          {pct}% ({opt.voters.length})
                        </span>
                      )}
                    </div>
                  </button>

                  {hasVoted && showVoters && (
                    <div className="px-2 py-1 text-[11px] text-slate-400 bg-slate-900/60 rounded border border-slate-800/80">
                      {opt.voters.length > 0 ? (
                        <span>
                          Voted by:{" "}
                          <strong className="text-slate-200">
                            {opt.voters.map((v) => v.name).join(", ")}
                          </strong>
                        </span>
                      ) : (
                        <span className="italic text-slate-500">No votes yet</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {hasVoted && (
            <div className="pt-1 flex justify-end">
              <button
                type="button"
                onClick={() => setShowVoters((v) => !v)}
                className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-sky-400 transition cursor-pointer"
              >
                {showVoters ? "🙈 Hide Voters" : "👁️ View Voters"}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 4. Post-Match Group Wrap Card */}
      {groupWrap && (
        <div className="m-3 mb-0 p-3.5 rounded-xl bg-gradient-to-br from-amber-500/15 to-slate-950 border border-amber-500/40 space-y-1.5 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
              🏆 Post-Match Group Wrap
            </span>
            <span className="text-[10px] text-amber-300 font-semibold">MVP: {groupWrap.mvp}</span>
          </div>
          <h3 className="text-sm font-extrabold text-white">{groupWrap.headline}</h3>
          <p className="text-xs text-slate-300 leading-relaxed">{groupWrap.summary}</p>
          <div className="pt-1 text-[11px] text-amber-300/90 border-t border-amber-500/20">
            📌 <strong>Top Receipt:</strong> “{groupWrap.best_receipt}”
          </div>
        </div>
      )}

      {/* 5. Banter Chat Stream (Spoilers completely omitted while Spoilers is OFF) */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {visibleMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 text-xs text-slate-500 space-y-1">
            <p className="font-semibold text-slate-400">No banter yet!</p>
            <p>
              Chat freely with your squad. While <strong>Spoilers: OFF</strong>, spoiler messages from ahead in the match stay completely hidden until your stream catches up.
            </p>
          </div>
        ) : (
          visibleMessages.map((msg) => (
            <div
              key={msg.id}
              className={`p-2.5 rounded-xl border text-xs space-y-1 ${
                msg.is_prediction
                  ? "bg-amber-500/10 border-amber-500/40"
                  : msg.is_spoiler
                  ? "bg-rose-500/10 border-rose-500/30"
                  : "bg-slate-950/90 border-slate-800"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-slate-200">{msg.sender_name}</span>
                  {msg.is_prediction && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                      📌 RECEIPT
                    </span>
                  )}
                  {msg.is_spoiler && (
                    <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                      🚨 {msg.spoiler_tag || "SPOILER"}
                    </span>
                  )}
                </div>
                <span className="font-mono text-[10px] text-slate-500">
                  @{formatSeconds(msg.video_time)}
                </span>
              </div>

              <p className="text-slate-100 leading-relaxed break-words">{msg.text}</p>

              {msg.referee_quip && (
                <p className="text-[11px] text-amber-400 font-medium pt-0.5">
                  {msg.referee_quip}
                </p>
              )}
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      {/* 6. Chat Input Box */}
      <form onSubmit={handleSubmit} className="p-3 bg-slate-950 border-t border-slate-800 flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Send banter (@${formatSeconds(myVideoTime)})...`}
          className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition cursor-pointer"
        >
          Send
        </button>
      </form>
    </div>
  );
}