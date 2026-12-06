// Pure JS Banter Referee & Spoiler Shield — zero API keys or external calls required

const POLL_PRESETS = [
  {
    question: "What happens in the next 10 minutes?",
    options: ["Goal Incoming", "Yellow / Red Card", "Huge Goalkeeper Save", "Pure Chaos"],
  },
  {
    question: "Who takes Man of the Match right now?",
    options: ["Home Star", "Away Striker", "The Goalkeeper", "The Referee"],
  },
  {
    question: "Next big VAR / Umpire decision?",
    options: ["Penalty / Out!", "Goal / Boundary Stands", "Overturned!", "Play On"],
  },
];

let presetIndex = 0;

export function analyzeChatMessage({ text, forceSpoiler = false }) {
  const lower = text.toLowerCase();

  const spoilerRegex =
    /\b(goal+|golazo|scored|scores|\d+\s*-\s*\d+|penalty|pen!|red card|yellow card|offside|disallowed|var|wicket|out!|bowled|lbw|six!|four!|full time|ft)\b/i;

  const predictionRegex =
    /\b(bet|calling it|mark my words|watch him|gonna score|will score|predict|i swear|saving this|miss this|jinx)\b/i;

  const isSpoiler = Boolean(forceSpoiler) || spoilerRegex.test(lower);
  const isPrediction = !isSpoiler && predictionRegex.test(lower);

  return {
    is_spoiler: isSpoiler,
    spoiler_tag: isSpoiler ? "Match Event Spoiler" : "",
    is_prediction: isPrediction,
    referee_quip: isPrediction ? "📌 Receipt logged by Referee!" : "",
  };
}

export function generateMicroPoll() {
  const poll = POLL_PRESETS[presetIndex % POLL_PRESETS.length];
  presetIndex += 1;
  return poll;
}

export function generateGroupWrap({ roomTitle, messages, participants }) {
  const counts = {};
  for (const m of messages) {
    counts[m.sender_name] = (counts[m.sender_name] || 0) + 1;
  }

  let mvp = participants[0]?.name || "Host";
  let maxMsgs = 0;
  for (const [name, count] of Object.entries(counts)) {
    if (count > maxMsgs) {
      maxMsgs = count;
      mvp = name;
    }
  }

  const receipts = messages.filter((m) => m.is_prediction);
  const spoilers = messages.filter((m) => m.is_spoiler);

  return {
    headline: `${roomTitle} — Full-Time Banter Recap`,
    mvp: maxMsgs > 0 ? `${mvp} (${maxMsgs} msgs)` : mvp,
    summary: `${participants.length} watcher(s) dropped ${messages.length} messages (${spoilers.length} spoiler-shielded moments, ${receipts.length} prediction receipts).`,
    best_receipt:
      receipts.length > 0
        ? receipts[receipts.length - 1].text
        : "No bold predictions logged yet — drop one in chat!",
  };
}