"use client";

import React, { useState } from "react";

export function PollsTab({
  activePoll,
  groupWrap,
  userId,
  onCreatePoll,
  onVotePoll,
  onGenerateWrap,
}) {
  const [showPollForm, setShowPollForm] = useState(false);
  const [customQuestion, setCustomQuestion] = useState("");
  const [customOptions, setCustomOptions] = useState(["", "", ""]);
  const [votersPollId, setVotersPollId] = useState(null);

  const showVoters = Boolean(activePoll?.id && votersPollId === activePoll.id);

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
    <div className="flex-1 flex flex-col min-h-0">
      {/* Top Action Buttons */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16]/40 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setShowPollForm((v) => !v)}
          className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 dark:text-emerald-300 dark:border-emerald-500/30 text-[11px] font-bold transition-colors cursor-pointer"
        >
          {showPollForm ? "✕ Close" : "➕ Custom Poll"}
        </button>
        <button
          type="button"
          onClick={() => onCreatePoll({})}
          className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700 text-[11px] font-bold transition-colors cursor-pointer"
        >
          ⚡ Quick Poll
        </button>
        <button
          type="button"
          onClick={onGenerateWrap}
          className="px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 dark:text-amber-300 dark:border-amber-500/30 text-[11px] font-bold transition-colors cursor-pointer ml-auto"
        >
          🏆 Match Wrap
        </button>
      </div>

      {/* Scrollable Polls & Wrap Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Inline Personal Custom Poll Builder Form */}
        {showPollForm && (
          <form
            onSubmit={handleCreateCustomPoll}
            className="p-4 rounded-2xl bg-slate-50 dark:bg-[#090D16] border border-emerald-200 dark:border-emerald-500/40 space-y-2.5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                Create Personal Poll
              </span>
              {customOptions.length < 4 && (
                <button
                  type="button"
                  onClick={() => setCustomOptions([...customOptions, ""])}
                  className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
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
              className="w-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500"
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
                  className="w-full bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500"
                  required={idx < 2}
                />
              ))}
            </div>

            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 font-bold text-xs transition-colors cursor-pointer"
            >
              Launch Poll to Room →
            </button>
          </form>
        )}

        {/* Active Secret-Ballot Poll Card */}
        {activePoll ? (
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 space-y-3 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                📊 Poll {activePoll.created_by ? `by ${activePoll.created_by}` : ""}
              </span>
              <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {hasVoted ? `${totalVotes} vote(s) · Locked` : "Cast 1 vote to see results"}
              </span>
            </div>

            <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {activePoll.question}
            </p>

            <div className="space-y-2">
              {activePoll.options.map((opt) => {
                const pct =
                  totalVotes > 0 ? Math.round((opt.voters.length / totalVotes) * 100) : 0;
                const isMyChoice = myVotedOption?.id === opt.id;

                return (
                  <div key={opt.id} className="space-y-1">
                    <button
                      type="button"
                      disabled={hasVoted}
                      onClick={() => onVotePoll(opt.id)}
                      className={`w-full text-left px-3 py-2 rounded-xl border text-xs relative overflow-hidden transition-colors ${
                        hasVoted
                          ? isMyChoice
                            ? "border-emerald-500 bg-emerald-50 text-emerald-900 dark:border-emerald-500/60 dark:bg-emerald-500/15 dark:text-slate-100 font-semibold cursor-default"
                            : "border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-[#111827] dark:text-slate-300 cursor-default"
                          : "border-slate-200 bg-white hover:border-emerald-500 text-slate-900 dark:border-slate-700 dark:bg-[#111827] dark:hover:border-emerald-500 dark:text-slate-100 cursor-pointer"
                      }`}
                    >
                      {hasVoted && (
                        <div
                          className="absolute inset-y-0 left-0 bg-emerald-500/15 dark:bg-emerald-500/20 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      )}
                      <div className="relative flex items-center justify-between gap-2">
                        <span>
                          {isMyChoice ? "✓ " : ""}
                          {opt.label}
                        </span>
                        {hasVoted && (
                          <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 shrink-0">
                            {pct}% ({opt.voters.length})
                          </span>
                        )}
                      </div>
                    </button>

                    {hasVoted && showVoters && (
                      <div className="px-2.5 py-1.5 text-[11px] text-slate-500 dark:text-slate-400 bg-white dark:bg-[#111827] rounded-lg border border-slate-200 dark:border-slate-800">
                        {opt.voters.length > 0 ? (
                          <span>
                            Voted by:{" "}
                            <strong className="text-slate-800 dark:text-slate-200">
                              {opt.voters.map((v) => v.name).join(", ")}
                            </strong>
                          </span>
                        ) : (
                          <span className="italic text-slate-400 dark:text-slate-500">
                            No votes yet
                          </span>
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
                  onClick={() => setVotersPollId(showVoters ? null : activePoll.id)}
                  className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 dark:bg-[#111827] dark:hover:bg-slate-800 dark:border-slate-700 dark:text-emerald-400 text-[11px] font-semibold transition-colors cursor-pointer"
                >
                  {showVoters ? "🙈 Hide Voters" : "👁️ View Voters"}
                </button>
              </div>
            )}
          </div>
        ) : (
          !showPollForm &&
          !groupWrap && (
            <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16]/60 p-6 text-center space-y-1.5">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                No active poll yet
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                Launch a <strong>Custom Poll</strong>, trigger a <strong>Quick Poll</strong>, or generate the <strong>Match Wrap</strong> above.
              </p>
            </div>
          )
        )}

        {/* Post-Match Group Wrap Card */}
        {groupWrap && (
          <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 space-y-2 shadow-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                🏆 Post-Match Group Wrap
              </span>
              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                MVP: {groupWrap.mvp}
              </span>
            </div>
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-slate-100">
              {groupWrap.headline}
            </h3>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {groupWrap.summary}
            </p>
            <div className="pt-2 text-[11px] text-amber-800 dark:text-amber-200 border-t border-amber-200 dark:border-amber-500/20">
              📌 <strong>Top Receipt:</strong> “{groupWrap.best_receipt}”
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
