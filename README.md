# Watchalong11

Zero-quality-loss sports watch parties where every participant streams native HD video locally while staying connected via event-driven playback sync, timestamp-gated banter, secret-ballot polls, and peer-to-peer WebRTC voice with automatic YouTube audio ducking.

## Architecture

- **Event-Driven Sync & Fan Pause Priority**
  - The host broadcasts explicit `HOST_EVENT` play/pause/seek changes (`HOST_ACTION`).
  - Fans default to following host events, and can request an exact timestamp anytime via `REQUEST_SYNC` (`PING_HOST_TIME` → `HOST_TIME_REPLY` → `SYNC_NOW`).
  - Pausing, seeking, or jumping locally switches a fan into **Independent Mode**, ensuring personal pauses and replays are never overwritten by background sync ticks. Includes per-viewer **Dish TV / Stream Offset** (`±2s`) adjustments.
- **Timestamp-Gated Spoiler Shield & Banter**
  - Every chat message is tagged with the sender's current `video_time`.
  - When **Spoilers: OFF** (default), spoiler-flagged messages and messages from ahead of the viewer's `myVideoTime + 2.0` timeline are completely omitted until the viewer catches up.
  - Bold predictions are tagged as `📌 RECEIPT` moments, paired with **Secret-Ballot Polls** (`CREATE_POLL`, `VOTE_POLL` with optional voter reveal after voting) and a **Post-Match Group Wrap** (`GENERATE_WRAP`).
- **WebRTC Voice Lounge with Auto-Ducking**
  - Peer-to-peer WebRTC audio mesh (`VOICE_JOIN`, `VOICE_LEAVE`, `RTC_OFFER`, `RTC_ANSWER`, `RTC_ICE`) with deterministic offer tie-breaking, **Open Mic (`≤6`)** / **Stage Mode (`>6`)**, and a pre-join mic tester.
  - Built-in Web Audio API voice activity detection automatically ducks YouTube playback volume (100% → 25%) while squad members are speaking.

## Project Structure

- `client/` — Next.js (App Router), React, and Tailwind CSS frontend (`Pitchside Minimal` Light & Dark theme, 4-tab Watch Room sidebar, Public Streams discovery grid).
- `server/` — Node.js, Express, and `ws` WebSocket server handling room state, playback sync signaling, banter/polls, and WebRTC signaling.

## Local Development

### 1. Start the Backend (`server/`)

```bash
cd server
npm install
npm start
```

The server listens on `http://0.0.0.0:8000` (or `process.env.PORT`).

### 2. Start the Frontend (`client/`)

Copy `client/.env.example` to `client/.env.local` if not already present:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_WS_URL=ws://localhost:8000
```

Then install dependencies and run Next.js:

```bash
cd client
npm install
npm run dev
```

Open `http://localhost:3000`.

## Cloud Deployment

### Backend on Render (`server/`)
- **Root Directory:** `server`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- Render automatically injects `PORT`; `server/index.js` binds to `0.0.0.0:$PORT`.

### Frontend on Vercel (`client/`)
- **Root Directory:** `client`
- **Framework Preset:** Next.js
- **Environment Variables:**
  - `NEXT_PUBLIC_API_URL` → `https://<your-render-service>.onrender.com`
  - `NEXT_PUBLIC_WS_URL` → `wss://<your-render-service>.onrender.com`
