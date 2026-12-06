"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { parseTimeInput } from "@/utils/youtube";

export function VideoStage({
  videoId,
  isHost,
  isVoiceSpeaking,
  latestHostAction,
  directSyncPacket,
  pingHostRequest,
  onSendHostEvent,
  onReplyHostTime,
  onRequestSync,
  onLocalTimeUpdate,
}) {
  const playerRef = useRef(null);
  const reactId = useId();
  const playerElementId = `yt-player-${reactId.replace(/:/g, "")}`;
  const [playerReady, setPlayerReady] = useState(false);

  const [followingHost, setFollowingHost] = useState(true);
  const [manualOffset, setManualOffset] = useState(0);
  const [jumpInput, setJumpInput] = useState("");

  const isHostRef = useRef(isHost);
  const followingHostRef = useRef(followingHost);
  const manualOffsetRef = useRef(manualOffset);
  const isProgrammaticAction = useRef(false);
  const lastHostPosRef = useRef(0);

  const onSendHostEventRef = useRef(onSendHostEvent);
  const onReplyHostTimeRef = useRef(onReplyHostTime);
  const onRequestSyncRef = useRef(onRequestSync);

  useEffect(() => {
    isHostRef.current = isHost;
  }, [isHost]);

  useEffect(() => {
    followingHostRef.current = followingHost;
  }, [followingHost]);

  useEffect(() => {
    manualOffsetRef.current = manualOffset;
  }, [manualOffset]);

  useEffect(() => {
    onSendHostEventRef.current = onSendHostEvent;
  }, [onSendHostEvent]);

  useEffect(() => {
    onReplyHostTimeRef.current = onReplyHostTime;
  }, [onReplyHostTime]);

  useEffect(() => {
    onRequestSyncRef.current = onRequestSync;
  }, [onRequestSync]);

  // Auto-duck YouTube stream volume when someone speaks in the WebRTC Voice Lounge
  useEffect(() => {
    if (!playerReady || !playerRef.current?.setVolume) return;
    if (isVoiceSpeaking) {
      playerRef.current.setVolume(25);
    } else {
      playerRef.current.setVolume(100);
    }
  }, [isVoiceSpeaking, playerReady]);

  // 1. Initialize YouTube IFrame Player once
  useEffect(() => {
    const initPlayer = () => {
      if (playerRef.current) return;
      playerRef.current = new window.YT.Player(playerElementId, {
        videoId,
        playerVars: {
          autoplay: 1,
          mute: 1,
          controls: 1,
          rel: 0,
          modestbranding: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: (e) => {
            setPlayerReady(true);
            e.target.playVideo();
            if (!isHostRef.current && onRequestSyncRef.current) {
              onRequestSyncRef.current();
            }
          },
          onStateChange: (event) => {
            if (!playerRef.current) return;
            const current = playerRef.current.getCurrentTime?.() || 0;
            const ytState = event.data; // 1 = PLAYING, 2 = PAUSED

            if (isProgrammaticAction.current) {
              isProgrammaticAction.current = false;
              return;
            }

            if (isHostRef.current) {
              if (ytState === 1) onSendHostEventRef.current?.(current, "PLAYING");
              if (ytState === 2) onSendHostEventRef.current?.(current, "PAUSED");
            } else {
              if (ytState === 2) {
                setFollowingHost(false);
              } else if (ytState === 1 && Math.abs(current - lastHostPosRef.current) > 3.0) {
                setFollowingHost(false);
              }
            }
          },
        },
      });
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      const existing = document.getElementById("yt-iframe-api");
      if (!existing) {
        const tag = document.createElement("script");
        tag.id = "yt-iframe-api";
        tag.src = "https://www.youtube.com/iframe_api";
        document.body.appendChild(tag);
      }
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prevCallback) prevCallback();
        initPlayer();
      };
    }

    return () => {
      if (playerRef.current?.destroy) {
        playerRef.current.destroy();
        playerRef.current = null;
      }
    };
  }, [videoId, playerElementId]);

  // 2. Host responds when a Fan clicks "Sync with Host"
  useEffect(() => {
    if (!pingHostRequest || !isHostRef.current || !playerReady || !playerRef.current?.getCurrentTime) {
      return;
    }
    const cur = playerRef.current.getCurrentTime();
    const stateCode = playerRef.current.getPlayerState?.();
    onReplyHostTimeRef.current?.(
      pingHostRequest.requesterId,
      cur,
      stateCode === 1 ? "PLAYING" : "PAUSED"
    );
  }, [pingHostRequest, playerReady]);

  // 3. Apply Host's deliberate Play/Pause/Seek ONLY if Fan hasn't paused or roamed away
  useEffect(() => {
    if (!latestHostAction || isHost || !playerReady || !playerRef.current?.seekTo) return;
    lastHostPosRef.current = latestHostAction.host_time;

    if (!followingHostRef.current) return;

    const target = Math.max(0, latestHostAction.host_time + manualOffsetRef.current);
    isProgrammaticAction.current = true;
    playerRef.current.seekTo(target, true);

    if (latestHostAction.state === "PAUSED") {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  }, [latestHostAction, isHost, playerReady]);

  // 4. Apply explicit "Sync with Host" response immediately
  useEffect(() => {
    if (!directSyncPacket || isHost || !playerReady || !playerRef.current?.seekTo) return;
    lastHostPosRef.current = directSyncPacket.host_time;

    const target = Math.max(0, directSyncPacket.host_time + manualOffsetRef.current);
    isProgrammaticAction.current = true;
    playerRef.current.seekTo(target, true);

    if (directSyncPacket.state === "PAUSED") {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  }, [directSyncPacket, isHost, playerReady]);

  // 5. Local-only clock update for the Spoiler Filter (zero network traffic)
  useEffect(() => {
    if (!playerReady || !onLocalTimeUpdate) return;
    const tick = setInterval(() => {
      if (playerRef.current?.getCurrentTime) {
        onLocalTimeUpdate(playerRef.current.getCurrentTime() + manualOffsetRef.current);
      }
    }, 1000);
    return () => clearInterval(tick);
  }, [playerReady, onLocalTimeUpdate]);

  const handleSyncWithHostClick = () => {
    setFollowingHost(true);
    setManualOffset(0);
    if (onRequestSyncRef.current) onRequestSyncRef.current();
  };

  const handleManualJump = (e) => {
    e.preventDefault();
    const seconds = parseTimeInput(jumpInput);
    if (seconds === null || !playerReady || !playerRef.current?.seekTo) return;

    isProgrammaticAction.current = true;
    playerRef.current.seekTo(Math.max(0, seconds), true);
    setJumpInput("");

    if (isHost) {
      const stateCode = playerRef.current.getPlayerState?.();
      onSendHostEventRef.current?.(seconds, stateCode === 1 ? "PLAYING" : "PAUSED");
    } else {
      setFollowingHost(false);
    }
  };

  const adjustDishOffset = (delta) => {
    const nextOffset = manualOffset + delta;
    setManualOffset(nextOffset);
    if (onLocalTimeUpdate && playerRef.current?.getCurrentTime) {
      onLocalTimeUpdate(playerRef.current.getCurrentTime() + nextOffset);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-[#090D16]">
      {/* Top Sync Status Bar */}
      <div className="px-4 py-2.5 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {isHost ? (
            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30">
              👑 HOST · Broadcasting Play/Pause/Seek
            </span>
          ) : followingHost ? (
            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30">
              ● Following Host Timeline
            </span>
          ) : (
            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30">
              🎧 Independent Mode · Your Timeline
            </span>
          )}

          {isVoiceSpeaking && (
            <span className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30">
              🔉 Auto-Ducked (Squad Speaking)
            </span>
          )}
        </div>

        {!isHost && (
          <button
            type="button"
            onClick={handleSyncWithHostClick}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
              followingHost
                ? "bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700"
                : "bg-emerald-600 hover:bg-emerald-500 text-white dark:bg-emerald-500 dark:hover:bg-emerald-400 dark:text-slate-950 shadow-sm"
            }`}
          >
            🔄 Sync with Host
          </button>
        )}
      </div>

      {/* Video Stage Frame */}
      <div className="flex-1 bg-black flex items-center justify-center relative min-h-[360px]">
        <div id={playerElementId} className="w-full h-full" />
      </div>

      {/* Bottom Dish TV Offset & Jump-to-Time Bar */}
      <div className="px-4 py-2.5 bg-white dark:bg-[#111827] border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-500 dark:text-slate-400 font-medium">
            📺 Dish TV / Stream Offset:
          </span>
          <button
            type="button"
            onClick={() => adjustDishOffset(-2)}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700 font-mono transition-colors cursor-pointer"
          >
            -2s
          </button>
          <span className="px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-800 font-mono font-semibold text-emerald-700 dark:text-emerald-400 min-w-[54px] text-center">
            {manualOffset >= 0 ? `+${manualOffset}s` : `${manualOffset}s`}
          </span>
          <button
            type="button"
            onClick={() => adjustDishOffset(2)}
            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 dark:border-slate-700 font-mono transition-colors cursor-pointer"
          >
            +2s
          </button>
          {manualOffset !== 0 && (
            <button
              type="button"
              onClick={() => setManualOffset(0)}
              className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 underline ml-1 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>

        <form onSubmit={handleManualJump} className="flex items-center gap-2">
          <label
            htmlFor="jump-to-time-input"
            className="text-slate-500 dark:text-slate-400 font-medium"
          >
            Jump to time:
          </label>
          <input
            id="jump-to-time-input"
            type="text"
            value={jumpInput}
            onChange={(e) => setJumpInput(e.target.value)}
            placeholder="MM:SS (e.g. 02:15)"
            className="w-36 bg-slate-50 dark:bg-[#090D16] border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-mono focus:outline-none focus:border-emerald-600 dark:focus:border-emerald-500 transition-colors"
          />
          <button
            type="submit"
            className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-white dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-100 font-semibold transition-colors cursor-pointer"
          >
            Go
          </button>
        </form>
      </div>
    </div>
  );
}
