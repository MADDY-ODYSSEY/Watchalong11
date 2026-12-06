"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { getInitials } from "@/utils/userPrefs";

const ICE_SERVERS = {
  iceServers: [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
  ],
};

export function VoiceLounge({
  userId,
  isHost,
  voiceMode,
  participants,
  voicePeers,
  rtcSignal,
  sendWs,
  onSpeakingChange,
}) {
  const [inVoice, setInVoice] = useState(false);
  const [muted, setMuted] = useState(false);
  const [autoDuckEnabled, setAutoDuckEnabled] = useState(true);
  const [speakingUsers, setSpeakingUsers] = useState({});
  const [micError, setMicError] = useState("");
  const [testingMic, setTestingMic] = useState(false);
  const [micLevel, setMicLevel] = useState(0);

  const localStreamRef = useRef(null);
  const testStreamRef = useRef(null);
  const testAnalyserRef = useRef(null);
  const pcsRef = useRef({});
  const remoteAudiosRef = useRef({});
  const analysersRef = useRef({});
  const audioCtxRef = useRef(null);
  const inVoiceRef = useRef(false);
  const autoDuckRef = useRef(autoDuckEnabled);
  const sendWsRef = useRef(sendWs);
  const onSpeakingChangeRef = useRef(onSpeakingChange);

  useEffect(() => {
    sendWsRef.current = sendWs;
  }, [sendWs]);

  useEffect(() => {
    onSpeakingChangeRef.current = onSpeakingChange;
  }, [onSpeakingChange]);

  useEffect(() => {
    autoDuckRef.current = autoDuckEnabled;
  }, [autoDuckEnabled]);

  const attachAnalyser = useCallback((peerKey, stream) => {
    try {
      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === "suspended") {
        audioCtxRef.current.resume();
      }
      const source = audioCtxRef.current.createMediaStreamSource(stream);
      const analyser = audioCtxRef.current.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analysersRef.current[peerKey] = {
        analyser,
        dataArray: new Uint8Array(analyser.frequencyBinCount),
      };
    } catch {
      // AudioContext blocked or unsupported
    }
  }, []);

  const cleanupPeer = useCallback((peerId) => {
    if (pcsRef.current[peerId]) {
      pcsRef.current[peerId].close();
      delete pcsRef.current[peerId];
    }
    if (remoteAudiosRef.current[peerId]) {
      remoteAudiosRef.current[peerId].srcObject = null;
      delete remoteAudiosRef.current[peerId];
    }
    delete analysersRef.current[peerId];
  }, []);

  const createPeerConnection = useCallback(
    (targetId, isInitiator) => {
      if (pcsRef.current[targetId]) return pcsRef.current[targetId];

      const pc = new RTCPeerConnection(ICE_SERVERS);
      pcsRef.current[targetId] = pc;

      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((track) => {
          pc.addTrack(track, localStreamRef.current);
        });
      }

      pc.onicecandidate = (e) => {
        if (e.candidate) {
          sendWsRef.current({
            type: "RTC_ICE",
            target_id: targetId,
            candidate: e.candidate,
          });
        }
      };

      pc.ontrack = (e) => {
        const [remoteStream] = e.streams;
        if (!remoteStream) return;

        let audioEl = remoteAudiosRef.current[targetId];
        if (!audioEl) {
          audioEl = new Audio();
          audioEl.autoplay = true;
          remoteAudiosRef.current[targetId] = audioEl;
        }
        audioEl.srcObject = remoteStream;
        attachAnalyser(targetId, remoteStream);
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed" || pc.connectionState === "closed") {
          cleanupPeer(targetId);
        }
      };

      if (isInitiator) {
        pc.createOffer()
          .then((offer) => {
            if (pc.signalingState !== "stable") return null;
            return pc.setLocalDescription(offer);
          })
          .then(() => {
            if (pc.localDescription) {
              sendWsRef.current({
                type: "RTC_OFFER",
                target_id: targetId,
                sdp: pc.localDescription,
              });
            }
          })
          .catch(() => {});
      }

      return pc;
    },
    [attachAnalyser, cleanupPeer]
  );

  // Handle incoming WebRTC signaling packets with collision & state guards
  useEffect(() => {
    if (!rtcSignal || !inVoiceRef.current) return;

    const handleSignal = async () => {
      try {
        if (rtcSignal.type === "VOICE_PEER_JOINED") {
          const peerId = rtcSignal.user_id;
          // Deterministic tie-breaker: only one peer initiates the offer
          if (peerId && peerId !== userId && userId > peerId) {
            createPeerConnection(peerId, true);
          }
        } else if (rtcSignal.type === "VOICE_PEER_LEFT") {
          cleanupPeer(rtcSignal.user_id);
        } else if (rtcSignal.type === "RTC_OFFER") {
          const pc = createPeerConnection(rtcSignal.from_id, false);
          if (pc.signalingState !== "stable") {
            await pc.setLocalDescription({ type: "rollback" });
          }
          await pc.setRemoteDescription(new RTCSessionDescription(rtcSignal.sdp));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          sendWsRef.current({
            type: "RTC_ANSWER",
            target_id: rtcSignal.from_id,
            sdp: pc.localDescription,
          });
        } else if (rtcSignal.type === "RTC_ANSWER") {
          const pc = pcsRef.current[rtcSignal.from_id];
          // Only apply answer when awaiting one (prevents "wrong state: stable" error)
          if (pc && pc.signalingState === "have-local-offer") {
            await pc.setRemoteDescription(new RTCSessionDescription(rtcSignal.sdp));
          }
        } else if (rtcSignal.type === "RTC_ICE") {
          const pc = pcsRef.current[rtcSignal.from_id];
          if (pc && pc.remoteDescription && rtcSignal.candidate) {
            await pc.addIceCandidate(new RTCIceCandidate(rtcSignal.candidate));
          }
        }
      } catch (err) {
        console.warn("[WebRTC Signaling Guard]:", err.message);
      }
    };

    handleSignal();
  }, [rtcSignal, userId, createPeerConnection, cleanupPeer]);

  // Voice Activity Detection loop (250ms) for speaking indicators + YouTube Auto-Ducking
  useEffect(() => {
    if (!inVoice) return;

    const interval = setInterval(() => {
      const nextSpeaking = {};
      let anyoneSpeaking = false;

      for (const [uid, entry] of Object.entries(analysersRef.current)) {
        entry.analyser.getByteFrequencyData(entry.dataArray);
        let sum = 0;
        for (let i = 0; i < entry.dataArray.length; i++) {
          sum += entry.dataArray[i];
        }
        const avg = sum / entry.dataArray.length;
        if (avg > 18) {
          nextSpeaking[uid] = true;
          anyoneSpeaking = true;
        }
      }

      setSpeakingUsers(nextSpeaking);
      if (onSpeakingChangeRef.current) {
        onSpeakingChangeRef.current(autoDuckRef.current ? anyoneSpeaking : false);
      }
    }, 250);

    return () => clearInterval(interval);
  }, [inVoice]);

  const stopMicTest = useCallback(() => {
    if (testStreamRef.current) {
      testStreamRef.current.getTracks().forEach((t) => t.stop());
      testStreamRef.current = null;
    }
    testAnalyserRef.current = null;
    setTestingMic(false);
    setMicLevel(0);
  }, []);

  // Poll mic input level while testing mic
  useEffect(() => {
    if (!testingMic) return;

    const meterTimer = setInterval(() => {
      const entry = inVoiceRef.current
        ? analysersRef.current[userId]
        : testAnalyserRef.current;

      if (!entry) {
        setMicLevel(0);
        return;
      }

      entry.analyser.getByteFrequencyData(entry.dataArray);
      let sum = 0;
      for (let i = 0; i < entry.dataArray.length; i++) {
        sum += entry.dataArray[i];
      }
      const avg = sum / entry.dataArray.length;
      setMicLevel(Math.min(100, Math.round((avg / 80) * 100)));
    }, 100);

    return () => clearInterval(meterTimer);
  }, [testingMic, userId]);

  const toggleMicTest = async () => {
    if (testingMic) {
      stopMicTest();
      return;
    }

    setMicError("");
    if (inVoiceRef.current) {
      setTestingMic(true);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });
      testStreamRef.current = stream;

      if (!audioCtxRef.current) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === "suspended") {
        await audioCtxRef.current.resume();
      }
      const source = audioCtxRef.current.createMediaStreamSource(stream);
      const analyser = audioCtxRef.current.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      testAnalyserRef.current = {
        analyser,
        dataArray: new Uint8Array(analyser.frequencyBinCount),
      };
      setTestingMic(true);
    } catch {
      setMicError("Mic blocked or unavailable — check browser mic permissions.");
    }
  };

  const joinVoiceLounge = async () => {
    setMicError("");
    stopMicTest();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      });

      localStreamRef.current = stream;
      inVoiceRef.current = true;
      setInVoice(true);
      setMuted(false);
      attachAnalyser(userId, stream);

      sendWsRef.current({ type: "VOICE_JOIN" });

      // Connect to existing peers using the same deterministic tie-breaker
      for (const peerId of voicePeers) {
        if (peerId !== userId && userId > peerId) {
          createPeerConnection(peerId, true);
        }
      }
    } catch {
      setMicError("Mic blocked or unavailable — check browser mic permissions.");
    }
  };

  const leaveVoiceLounge = useCallback(() => {
    inVoiceRef.current = false;
    setInVoice(false);
    setMuted(false);
    setSpeakingUsers({});
    stopMicTest();

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    delete analysersRef.current[userId];

    for (const peerId of Object.keys(pcsRef.current)) {
      cleanupPeer(peerId);
    }

    sendWsRef.current({ type: "VOICE_LEAVE" });
    if (onSpeakingChangeRef.current) onSpeakingChangeRef.current(false);
  }, [cleanupPeer, stopMicTest, userId]);

  const toggleMute = () => {
    if (!localStreamRef.current) return;
    const nextMuted = !muted;
    localStreamRef.current.getAudioTracks().forEach((t) => {
      t.enabled = !nextMuted;
    });
    setMuted(nextMuted);
    if (nextMuted) {
      delete analysersRef.current[userId];
    } else {
      attachAnalyser(userId, localStreamRef.current);
    }
  };

  const toggleAutoDuck = () => {
    setAutoDuckEnabled((prev) => {
      const next = !prev;
      if (!next && onSpeakingChangeRef.current) {
        onSpeakingChangeRef.current(false);
      }
      return next;
    });
  };

  useEffect(() => {
    return () => {
      if (testStreamRef.current) {
        testStreamRef.current.getTracks().forEach((t) => t.stop());
        testStreamRef.current = null;
      }
      if (inVoiceRef.current) {
        leaveVoiceLounge();
      }
    };
  }, [leaveVoiceLounge]);

  const stageLockedForGuest = voiceMode === "STAGE_ONLY" && !isHost;
  const activeVoiceNames = participants.filter(
    (p) => voicePeers.includes(p.user_id) || (inVoice && p.user_id === userId)
  );

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-white dark:bg-[#111827]">
      {/* Sub-header: Mode Badge + Auto-Duck Toggle */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700">
            {voiceMode === "STAGE_ONLY" ? "Stage Mode (>6)" : "Open Mic (≤6)"}
          </span>
          {inVoice && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={toggleAutoDuck}
          title="Automatically lower YouTube volume while squad is talking"
          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer shrink-0 ${
            autoDuckEnabled
              ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30"
              : "bg-slate-100 text-slate-500 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700"
          }`}
        >
          Auto-Duck: {autoDuckEnabled ? "ON" : "OFF"}
        </button>
      </div>

      {/* Vertical Call Participant List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            In Call ({activeVoiceNames.length})
          </span>
        </div>

        {activeVoiceNames.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16]/60 p-6 text-center space-y-2">
            <div className="w-10 h-10 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/30 flex items-center justify-center mx-auto text-lg">
              🎙️
            </div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Voice Lounge is quiet
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              Join the call for zero-latency peer-to-peer squad audio with automatic YouTube volume ducking.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {activeVoiceNames.map((p) => {
              const isMe = p.user_id === userId;
              const isTalking = Boolean(speakingUsers[p.user_id]);
              const isMeMuted = isMe && muted;

              return (
                <div
                  key={p.user_id}
                  className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-all ${
                    isTalking
                      ? "bg-emerald-50/70 border-emerald-300 dark:bg-emerald-500/10 dark:border-emerald-500/40 shadow-sm"
                      : "bg-slate-50 border-slate-200 dark:bg-[#090D16] dark:border-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-all ${
                        isTalking
                          ? "bg-emerald-600 text-white dark:bg-emerald-500 dark:text-slate-950 ring-2 ring-emerald-500 ring-offset-2 ring-offset-white dark:ring-offset-[#111827]"
                          : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      }`}
                    >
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
                        {p.is_host && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30">
                            👑 Host
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {isMeMuted
                          ? "Mic muted"
                          : isTalking
                          ? "Speaking..."
                          : "Listening"}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 ${
                      isMeMuted
                        ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30"
                        : isTalking
                        ? "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/40"
                        : "bg-white text-slate-500 border-slate-200 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-700"
                    }`}
                  >
                    {isMeMuted ? "🔇 Muted" : isTalking ? "🔊 Active" : "🎙️ Ready"}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090D16]/60 space-y-2.5">
        {testingMic && (
          <div className="p-2.5 rounded-xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {inVoice && muted ? "Mic is muted — unmute to test" : "Mic Input Level"}
              </span>
              <span className="font-mono text-emerald-600 dark:text-emerald-400">
                {micLevel}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-600 dark:bg-emerald-500 transition-all duration-100"
                style={{ width: `${micLevel}%` }}
              />
            </div>
          </div>
        )}

        {micError && (
          <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
            {micError}
          </p>
        )}

        {!inVoice ? (
          <div className="flex gap-2">
            <button
              type="button"
              disabled={stageLockedForGuest}
              onClick={joinVoiceLounge}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-colors ${
                stageLockedForGuest
                  ? "bg-slate-100 text-slate-400 border border-slate-200 dark:bg-slate-900 dark:text-slate-500 dark:border-slate-800 cursor-not-allowed"
                  : "bg-emerald-600 hover:bg-emerald-500 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 shadow-sm cursor-pointer"
              }`}
            >
              {stageLockedForGuest
                ? "🔒 Host-Only Stage Active (>6)"
                : "🎧 Join Live Voice Lounge"}
            </button>
            <button
              type="button"
              onClick={toggleMicTest}
              className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer shrink-0 ${
                testingMic
                  ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30"
                  : "bg-white hover:bg-slate-100 text-slate-700 border-slate-200 dark:bg-[#111827] dark:hover:bg-slate-800 dark:text-slate-200 dark:border-slate-700"
              }`}
            >
              {testingMic ? "Stop Test" : "Test Mic"}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={toggleMute}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                muted
                  ? "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30"
              }`}
            >
              {muted ? "🔇 Unmute" : "🎙️ Mute"}
            </button>
            <button
              type="button"
              onClick={toggleMicTest}
              className={`px-3 py-2.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                testingMic
                  ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30"
                  : "bg-white hover:bg-slate-100 text-slate-700 border-slate-200 dark:bg-[#111827] dark:hover:bg-slate-800 dark:text-slate-200 dark:border-slate-700"
              }`}
            >
              {testingMic ? "Stop Test" : "Test Mic"}
            </button>
            <button
              type="button"
              onClick={leaveVoiceLounge}
              className="px-3.5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Leave
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
