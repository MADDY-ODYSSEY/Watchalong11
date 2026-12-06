import http from "http";
import express from "express";
import cors from "cors";
import { WebSocketServer } from "ws";
import { URL } from "url";
import { analyzeChatMessage, generateGroupWrap, generateMicroPoll } from "./aiReferee.js";

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

const MAX_OPEN_MICS = 6;
const rooms = new Map();

class RoomState {
  constructor(roomId, title = "Live Match Watchalong", videoId = "dQw4w9WgXcQ", isPublic = true) {
    this.roomId = roomId;
    this.title = title;
    this.videoId = videoId;
    this.isPublic = isPublic;
    this.hostId = null;
    this.canonicalTime = 0;
    this.playbackState = "PAUSED";
    this.lastUpdatedEpoch = Date.now() / 1000;
    this.clients = new Map();
    this.userNames = new Map();
    this.voicePeers = new Set(); // userIds currently connected to WebRTC Voice Lounge
    this.voiceMode = "OPEN_MESH";
    this.messages = [];
    this.activePoll = null;
  }

  getExpectedTime() {
    if (this.playbackState === "PLAYING") {
      return this.canonicalTime + Math.max(0, Date.now() / 1000 - this.lastUpdatedEpoch);
    }
    return this.canonicalTime;
  }

  evaluateVoiceMode() {
    this.voiceMode = this.clients.size > MAX_OPEN_MICS ? "STAGE_ONLY" : "OPEN_MESH";
  }

  toSnapshot() {
    const participants = [];
    for (const [uid] of this.clients) {
      participants.push({
        user_id: uid,
        name: this.userNames.get(uid) || uid,
        is_host: uid === this.hostId,
        in_voice: this.voicePeers.has(uid),
      });
    }

    return {
      type: "ROOM_STATE",
      room_id: this.roomId,
      title: this.title,
      is_public: this.isPublic,
      video_id: this.videoId,
      host_id: this.hostId,
      canonical_time: Number(this.getExpectedTime().toFixed(2)),
      playback_state: this.playbackState,
      voice_mode: this.voiceMode,
      max_open_mics: MAX_OPEN_MICS,
      voice_peers: Array.from(this.voicePeers),
      participants,
      messages: this.messages.slice(-50),
      active_poll: this.activePoll,
    };
  }
}

function broadcast(room, payload, excludeUserId = null) {
  const msg = JSON.stringify(payload);
  for (const [uid, clientWs] of room.clients) {
    if (uid === excludeUserId) continue;
    if (clientWs.readyState === 1) {
      clientWs.send(msg);
    }
  }
}

function sendToUser(room, targetUserId, payload) {
  const targetWs = room.clients.get(targetUserId);
  if (targetWs && targetWs.readyState === 1) {
    targetWs.send(JSON.stringify(payload));
  }
}

app.get("/", (_req, res) => {
  res.json({ service: "Watchalong11 Sync, Banter & WebRTC Signaling Server", status: "running" });
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", active_rooms: rooms.size });
});

app.get("/rooms", (_req, res) => {
  const publicList = [];
  for (const room of rooms.values()) {
    if (room.isPublic && room.clients.size > 0) {
      publicList.push({
        room_id: room.roomId,
        title: room.title,
        video_id: room.videoId,
        host_name: room.userNames.get(room.hostId) || "Host",
        watcher_count: room.clients.size,
        voice_mode: room.voiceMode,
      });
    }
  }
  res.json(publicList);
});

wss.on("connection", (ws, req) => {
  const parsedUrl = new URL(req.url, `http://${req.headers.host}`);
  const parts = parsedUrl.pathname.split("/").filter(Boolean);
  const roomId = parts[1] || "default-room";
  const userId = parts[2] || `user_${Math.random().toString(36).slice(2, 7)}`;

  const name = parsedUrl.searchParams.get("name") || "Fan";
  const videoId = parsedUrl.searchParams.get("video_id") || "";
  const title = parsedUrl.searchParams.get("title") || "Match Watchalong";
  const isPublic = parsedUrl.searchParams.get("is_public") !== "false";

  if (!rooms.has(roomId)) {
    rooms.set(roomId, new RoomState(roomId, title, videoId || "dQw4w9WgXcQ", isPublic));
  }
  const room = rooms.get(roomId);

  if (!room.hostId) {
    room.hostId = userId;
    if (videoId) room.videoId = videoId;
    if (title) room.title = title;
    room.isPublic = isPublic;
  }

  room.clients.set(userId, ws);
  room.userNames.set(userId, name);
  room.evaluateVoiceMode();

  console.log(`[JOIN] ${name} (${userId}) -> Room "${room.title}" (${roomId}) | Host=${room.hostId}`);
  broadcast(room, room.toSnapshot());

  ws.on("message", (raw) => {
    let data;
    try {
      data = JSON.parse(raw.toString());
    } catch {
      return;
    }

    // 1. Host made a deliberate change (PLAY, PAUSE, or SEEK)
    if (data.type === "HOST_EVENT" && userId === room.hostId) {
      room.canonicalTime = Number(data.video_time || 0);
      room.playbackState = data.state || "PLAYING";
      room.lastUpdatedEpoch = Date.now() / 1000;

      broadcast(
        room,
        {
          type: "HOST_ACTION",
          host_time: room.canonicalTime,
          state: room.playbackState,
        },
        userId
      );
    }

    // 2. Fan clicked "Sync with Host"
    else if (data.type === "REQUEST_SYNC") {
      const hostWs = room.clients.get(room.hostId);
      if (hostWs && hostWs.readyState === 1 && room.hostId !== userId) {
        hostWs.send(
          JSON.stringify({
            type: "PING_HOST_TIME",
            requester_id: userId,
          })
        );
      } else {
        ws.send(
          JSON.stringify({
            type: "SYNC_NOW",
            host_time: Number(room.getExpectedTime().toFixed(2)),
            state: room.playbackState,
          })
        );
      }
    }

    // 3. Host replies with exact current timestamp
    else if (data.type === "HOST_TIME_REPLY" && userId === room.hostId) {
      room.canonicalTime = Number(data.video_time || 0);
      room.playbackState = data.state || "PLAYING";
      room.lastUpdatedEpoch = Date.now() / 1000;

      sendToUser(room, data.requester_id, {
        type: "SYNC_NOW",
        host_time: room.canonicalTime,
        state: room.playbackState,
      });
    }

    // 4. Chat Message
    else if (data.type === "CHAT_MESSAGE") {
      const cleanText = String(data.text || "").trim();
      if (!cleanText) return;

      const senderName = room.userNames.get(userId) || name;
      const videoTime = Number(data.video_time ?? room.getExpectedTime());
      const verdict = analyzeChatMessage({ text: cleanText });

      const msgObj = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        sender_id: userId,
        sender_name: senderName,
        text: cleanText,
        video_time: Number(videoTime.toFixed(1)),
        is_spoiler: verdict.is_spoiler,
        spoiler_tag: verdict.spoiler_tag,
        is_prediction: verdict.is_prediction,
        referee_quip: verdict.referee_quip,
        created_at: Date.now(),
      };

      room.messages.push(msgObj);
      broadcast(room, { type: "CHAT_NEW", message: msgObj });
    }

    // 5. Create Personal Custom Poll OR Preset Quick Poll
    else if (data.type === "CREATE_POLL") {
      const creatorName = room.userNames.get(userId) || name;
      let pollData;

      if (
        data.custom_question &&
        Array.isArray(data.custom_options) &&
        data.custom_options.filter((o) => String(o).trim()).length >= 2
      ) {
        pollData = {
          question: String(data.custom_question).trim(),
          options: data.custom_options
            .map((o) => String(o).trim())
            .filter(Boolean)
            .slice(0, 4),
        };
      } else {
        pollData = generateMicroPoll();
      }

      room.activePoll = {
        id: `poll_${Date.now()}`,
        created_by: creatorName,
        question: pollData.question,
        options: pollData.options.map((label, idx) => ({
          id: idx,
          label,
          voters: [],
        })),
      };

      broadcast(room, { type: "POLL_UPDATE", poll: room.activePoll });
    }

    // 6. Vote Once on Active Poll
    else if (data.type === "VOTE_POLL" && room.activePoll) {
      const alreadyVoted = room.activePoll.options.some((opt) =>
        opt.voters.some((v) => v.user_id === userId)
      );
      if (alreadyVoted) return;

      const optionId = Number(data.option_id);
      const targetOption = room.activePoll.options.find((opt) => opt.id === optionId);
      if (!targetOption) return;

      const voterName = room.userNames.get(userId) || name;
      targetOption.voters.push({ user_id: userId, name: voterName });

      broadcast(room, { type: "POLL_UPDATE", poll: room.activePoll });
    }

    // 7. Generate Post-Match Group Banter Wrap
    else if (data.type === "GENERATE_WRAP") {
      const participants = [];
      for (const [uid] of room.clients) {
        participants.push({ user_id: uid, name: room.userNames.get(uid) || uid });
      }
      const wrap = generateGroupWrap({
        roomTitle: room.title,
        messages: room.messages,
        participants,
      });
      broadcast(room, { type: "GROUP_WRAP", wrap });
    }

    // 8. WebRTC Voice Lounge Signaling
    else if (data.type === "VOICE_JOIN") {
      room.voicePeers.add(userId);
      broadcast(room, {
        type: "VOICE_PEER_JOINED",
        user_id: userId,
        voice_peers: Array.from(room.voicePeers),
      });
    } else if (data.type === "VOICE_LEAVE") {
      room.voicePeers.delete(userId);
      broadcast(room, {
        type: "VOICE_PEER_LEFT",
        user_id: userId,
        voice_peers: Array.from(room.voicePeers),
      });
    } else if (data.type === "RTC_OFFER" && data.target_id) {
      sendToUser(room, data.target_id, {
        type: "RTC_OFFER",
        from_id: userId,
        sdp: data.sdp,
      });
    } else if (data.type === "RTC_ANSWER" && data.target_id) {
      sendToUser(room, data.target_id, {
        type: "RTC_ANSWER",
        from_id: userId,
        sdp: data.sdp,
      });
    } else if (data.type === "RTC_ICE" && data.target_id) {
      sendToUser(room, data.target_id, {
        type: "RTC_ICE",
        from_id: userId,
        candidate: data.candidate,
      });
    }
  });

  ws.on("close", () => {
    room.clients.delete(userId);
    room.userNames.delete(userId);
    if (room.voicePeers.has(userId)) {
      room.voicePeers.delete(userId);
      broadcast(room, {
        type: "VOICE_PEER_LEFT",
        user_id: userId,
        voice_peers: Array.from(room.voicePeers),
      });
    }

    if (room.hostId === userId) {
      room.hostId = room.clients.keys().next().value || null;
    }
    room.evaluateVoiceMode();

    if (room.clients.size > 0) {
      broadcast(room, room.toSnapshot());
    } else {
      rooms.delete(roomId);
    }
  });
});

const PORT = process.env.PORT || 8000;
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Watchalong11 Server (Sync + Banter + WebRTC Signaling) running on http://0.0.0.0:${PORT}`);
});