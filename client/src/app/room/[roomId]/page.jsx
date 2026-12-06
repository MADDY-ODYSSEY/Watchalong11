"use client";

import { Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { VideoStage } from "@/components/VideoStage";
import { VoiceLounge } from "@/components/VoiceLounge";
import { ChatTab } from "@/components/ChatTab";
import { PollsTab } from "@/components/PollsTab";
import { PeopleTab } from "@/components/PeopleTab";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useSavedUserName } from "@/utils/userPrefs";

const WS_BASE = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000";

let cachedSessionUserId = "";
function getSessionUserId() {
  if (typeof window === "undefined") return "";
  if (!cachedSessionUserId) {
    cachedSessionUserId = `user_${Math.random().toString(36).slice(2, 8)}`;
  }
  return cachedSessionUserId;
}

const emptySubscribe = () => () => {};

function WatchRoomContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const roomId = params?.roomId || "default-room";
  const initialTitle = searchParams.get("title") || "Watchalong Party";
  const initialVideoId = searchParams.get("videoId") || "";
  const initialIsPublic = searchParams.get("isPublic") !== "false";

  const userId = useSyncExternalStore(emptySubscribe, getSessionUserId, () => "");
  const userName = useSavedUserName("Fan");
  const wsRef = useRef(null);

  const [roomState, setRoomState] = useState(null);
  const [latestHostAction, setLatestHostAction] = useState(null);
  const [directSyncPacket, setDirectSyncPacket] = useState(null);
  const [pingHostRequest, setPingHostRequest] = useState(null);
  const [copied, setCopied] = useState(false);

  const [myVideoTime, setMyVideoTime] = useState(0);
  const [messages, setMessages] = useState([]);
  const [activePoll, setActivePoll] = useState(null);
  const [groupWrap, setGroupWrap] = useState(null);

  // Google Meet-style 4-tab sidebar state
  const [activeTab, setActiveTab] = useState("chat");
  const [hasUnreadChat, setHasUnreadChat] = useState(false);
  const [spoilersEnabled, setSpoilersEnabled] = useState(false);

  // Refs for latest values inside ws.onmessage without reconnecting WS
  const activeTabRef = useRef(activeTab);
  const spoilersEnabledRef = useRef(spoilersEnabled);
  const myVideoTimeRef = useRef(myVideoTime);

  useEffect(() => {
    activeTabRef.current = activeTab;
  }, [activeTab]);

  useEffect(() => {
    spoilersEnabledRef.current = spoilersEnabled;
  }, [spoilersEnabled]);

  useEffect(() => {
    myVideoTimeRef.current = myVideoTime;
  }, [myVideoTime]);

  // WebRTC Voice Lounge & Auto-Ducking state
  const [voicePeers, setVoicePeers] = useState([]);
  const [rtcSignal, setRtcSignal] = useState(null);
  const [isVoiceSpeaking, setIsVoiceSpeaking] = useState(false);

  useEffect(() => {
    if (!userId) return;

    const query = new URLSearchParams({
      name: userName,
      title: initialTitle,
      video_id: initialVideoId,
      is_public: String(initialIsPublic),
    });

    const ws = new WebSocket(`${WS_BASE}/ws/${roomId}/${userId}?${query}`);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);

      if (data.type === "ROOM_STATE") {
        setRoomState(data);
        if (data.messages) setMessages(data.messages);
        if (data.active_poll) setActivePoll(data.active_poll);
        if (data.voice_peers) setVoicePeers(data.voice_peers);
      } else if (data.type === "HOST_ACTION") {
        setLatestHostAction({ ...data, seq: Date.now() });
      } else if (data.type === "SYNC_NOW") {
        setDirectSyncPacket({ ...data, seq: Date.now() });
      } else if (data.type === "PING_HOST_TIME") {
        setPingHostRequest({ requesterId: data.requester_id, seq: Date.now() });
      } else if (data.type === "CHAT_NEW") {
        setMessages((prev) => [...prev, data.message]);
        const msg = data.message;
        const canShow =
          spoilersEnabledRef.current ||
          msg.sender_id === userId ||
          (!msg.is_spoiler && msg.video_time <= myVideoTimeRef.current + 2.0);
        if (activeTabRef.current !== "chat" && canShow) {
          setHasUnreadChat(true);
        }
      } else if (data.type === "POLL_UPDATE") {
        setActivePoll(data.poll);
      } else if (data.type === "GROUP_WRAP") {
        setGroupWrap(data.wrap);
      } else if (
        data.type === "VOICE_PEER_JOINED" ||
        data.type === "VOICE_PEER_LEFT"
      ) {
        if (data.voice_peers) setVoicePeers(data.voice_peers);
        setRtcSignal({ ...data, seq: Date.now() });
      } else if (
        data.type === "RTC_OFFER" ||
        data.type === "RTC_ANSWER" ||
        data.type === "RTC_ICE"
      ) {
        setRtcSignal({ ...data, seq: Date.now() });
      }
    };

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [roomId, userId, userName, initialTitle, initialVideoId, initialIsPublic]);

  const isHost = roomState?.host_id === userId;
  const activeVideoId = roomState?.video_id || initialVideoId;

  const sendWs = useCallback((payload) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  const copyRoomLink = () => {
    const shareUrl = `${window.location.origin}/room/${roomId}`;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTabSelect = (tabId) => {
    setActiveTab(tabId);
    if (tabId === "chat") {
      setHasUnreadChat(false);
    }
  };

  const participants = roomState?.participants || [];

  return (
    <div className="h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-[#090D16] dark:text-slate-100 overflow-hidden">
      {/* Minimal Top Header */}
      <header className="h-14 px-4 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="font-extrabold text-lg tracking-tight text-slate-900 dark:text-slate-100 cursor-pointer shrink-0"
          >
            Watchalong<span className="text-emerald-600 dark:text-emerald-400">11</span>
          </button>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <h1 className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate">
            {roomState?.title || initialTitle}
          </h1>
          <span
            className={`px-2 py-0.5 text-[11px] font-semibold rounded-full border shrink-0 ${
              roomState?.is_public === false
                ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30"
                : "bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
            }`}
          >
            {roomState?.is_public === false ? "Private" : "Public"}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden sm:inline-flex text-xs font-medium text-slate-500 dark:text-slate-400">
            👥 {participants.length || 1} watching
          </span>
          <button
            type="button"
            onClick={copyRoomLink}
            className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 dark:bg-emerald-500/15 dark:hover:bg-emerald-500/25 dark:border-emerald-500/30 dark:text-emerald-300 text-xs font-semibold transition-colors cursor-pointer"
          >
            {copied ? "✓ Link Copied" : "🔗 Share"}
          </button>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => router.push("/")}
            className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer"
          >
            Leave
          </button>
        </div>
      </header>

      {/* Main Split Workspace: Video Stage + Google Meet-style 4-Tab Sidebar */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Video Stage Area */}
        <div className="flex-1 min-w-0">
          {activeVideoId ? (
            <VideoStage
              key={activeVideoId}
              videoId={activeVideoId}
              isHost={isHost}
              isVoiceSpeaking={isVoiceSpeaking}
              latestHostAction={latestHostAction}
              directSyncPacket={directSyncPacket}
              pingHostRequest={pingHostRequest}
              onSendHostEvent={(videoTime, state) =>
                sendWs({ type: "HOST_EVENT", video_time: videoTime, state })
              }
              onReplyHostTime={(requesterId, videoTime, state) =>
                sendWs({
                  type: "HOST_TIME_REPLY",
                  requester_id: requesterId,
                  video_time: videoTime,
                  state,
                })
              }
              onRequestSync={() => sendWs({ type: "REQUEST_SYNC" })}
              onLocalTimeUpdate={setMyVideoTime}
            />
          ) : (
            <div className="h-full flex items-center justify-center bg-slate-100 dark:bg-black text-slate-500 dark:text-slate-400 text-sm">
              Loading watchalong stream...
            </div>
          )}
        </div>

        {/* Google Meet-Style 4-Tab Right Sidebar */}
        <aside className="w-[360px] xl:w-[400px] shrink-0 border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] flex flex-col">
          {/* Top Segmented 4-Tab Bar */}
          <div className="p-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#090D16]/60">
            <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleTabSelect("chat")}
                className={`relative py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  activeTab === "chat"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-[#111827] dark:text-slate-100"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                <span>💬 Chat</span>
                {hasUnreadChat && (
                  <span
                    aria-label="Unread chat messages"
                    className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleTabSelect("voice")}
                className={`relative py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  activeTab === "voice"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-[#111827] dark:text-slate-100"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                <span>🎙️ Voice</span>
                {voicePeers.length > 0 && (
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleTabSelect("polls")}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  activeTab === "polls"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-[#111827] dark:text-slate-100"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                <span>📊 Polls</span>
              </button>

              <button
                type="button"
                onClick={() => handleTabSelect("people")}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1 ${
                  activeTab === "people"
                    ? "bg-white text-slate-900 shadow-sm dark:bg-[#111827] dark:text-slate-100"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                }`}
              >
                <span>👥 People</span>
              </button>
            </div>
          </div>

          {/* Tab 1: Chat */}
          {activeTab === "chat" && (
            <ChatTab
              messages={messages}
              myVideoTime={myVideoTime}
              userId={userId}
              spoilersEnabled={spoilersEnabled}
              onToggleSpoilers={() => setSpoilersEnabled((v) => !v)}
              onSendChat={(text) =>
                sendWs({ type: "CHAT_MESSAGE", text, video_time: myVideoTime })
              }
            />
          )}

          {/* Tab 2: Voice — ALWAYS mounted in DOM to preserve WebRTC audio + auto-ducking */}
          <div className={activeTab === "voice" ? "flex-1 flex flex-col min-h-0" : "hidden"}>
            <VoiceLounge
              userId={userId}
              isHost={isHost}
              voiceMode={roomState?.voice_mode || "OPEN_MESH"}
              participants={participants}
              voicePeers={voicePeers}
              rtcSignal={rtcSignal}
              sendWs={sendWs}
              onSpeakingChange={setIsVoiceSpeaking}
            />
          </div>

          {/* Tab 3: Polls & Match Wrap */}
          {activeTab === "polls" && (
            <PollsTab
              activePoll={activePoll}
              groupWrap={groupWrap}
              userId={userId}
              onCreatePoll={({ customQuestion, customOptions } = {}) =>
                sendWs({
                  type: "CREATE_POLL",
                  custom_question: customQuestion,
                  custom_options: customOptions,
                })
              }
              onVotePoll={(optionId) => sendWs({ type: "VOTE_POLL", option_id: optionId })}
              onGenerateWrap={() => sendWs({ type: "GENERATE_WRAP" })}
            />
          )}

          {/* Tab 4: People */}
          {activeTab === "people" && (
            <PeopleTab
              participants={participants}
              voicePeers={voicePeers}
              userId={userId}
              copied={copied}
              onCopyRoomLink={copyRoomLink}
            />
          )}
        </aside>
      </div>
    </div>
  );
}

export default function WatchRoomPage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen flex items-center justify-center bg-slate-50 text-slate-500 dark:bg-[#090D16] dark:text-slate-400 text-sm">
          Entering Watchalong Room...
        </div>
      }
    >
      <WatchRoomContent />
    </Suspense>
  );
}
