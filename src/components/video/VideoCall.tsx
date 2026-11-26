"use client";

// src/components/video/VideoCall.tsx — in-app video meeting (CLAUDE.md §2, STRETCH P1).
// Native WebRTC between two tabs of the same browser; see src/lib/webrtc/useVideoCall.ts.

import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Mic, MicOff, PhoneOff, UserRound, Video, VideoOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDuration } from "@/lib/format";
import { useVideoCall, type CallRole, type VideoCallStatus } from "@/lib/webrtc/useVideoCall";

export interface VideoCallProps {
  /** Shared by both tabs — use the contract id, e.g. "ct-1". */
  roomId: string;
  role: CallRole;
  /** Fires each time the call becomes connected, with both streams (e.g. to start recording). */
  onStreamsReady?(streams: { local: MediaStream; remote: MediaStream }): void;
  /**
   * Fires on hang-up (and on unmount after a connected call) with the total connected
   * time in seconds — feed it into usage. Can be 0 if the other side never joined.
   */
  onEnded?(durationSeconds: number): void;
}

const ROLE_LABEL: Record<CallRole, string> = { provider: "הלקוח", client: "היועצת" };

function statusText(status: VideoCallStatus, isStarting: boolean): string {
  if (isStarting) return "מבקש גישה למצלמה ולמיקרופון…";
  switch (status) {
    case "idle":
      return "השיחה טרם התחילה";
    case "waiting":
      return "ממתין לצד השני…";
    case "connecting":
      return "מתחבר…";
    case "connected":
      return "מחובר";
    case "ended":
      return "השיחה הסתיימה";
    case "error":
      return "שגיאה בשיחה";
  }
}

/** Accumulated connected ms plus the running segment, if any. */
function totalMs(accMs: number, connectedSince: number | null): number {
  return accMs + (connectedSince !== null ? Date.now() - connectedSince : 0);
}

const STATUS_DOT: Record<VideoCallStatus, string> = {
  idle: "bg-slate-400",
  waiting: "bg-amber-400 animate-pulse",
  connecting: "bg-amber-400 animate-pulse",
  connected: "bg-emerald-500",
  ended: "bg-slate-400",
  error: "bg-destructive",
};

/**
 * DECISION: the inner component is keyed by room + role, so changing either prop
 * tears the old call down and starts fresh instead of mixing two rooms.
 */
export function VideoCall(props: VideoCallProps) {
  return <VideoCallInner key={`${props.roomId}:${props.role}`} {...props} />;
}

function VideoCallInner({ roomId, role, onStreamsReady, onEnded }: VideoCallProps) {
  const call = useVideoCall({ roomId, role });
  const { status, localStream, remoteStream, isStarting, audioOnly } = call;

  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localVideoRef = useRef<HTMLVideoElement>(null);

  // Latest-callback refs, so parents don't need to memoize their handlers.
  const onStreamsReadyRef = useRef(onStreamsReady);
  const onEndedRef = useRef(onEnded);
  useEffect(() => {
    onStreamsReadyRef.current = onStreamsReady;
    onEndedRef.current = onEnded;
  });

  // Connected-time accounting (ms). A call can drop back to 'waiting' and reconnect;
  // DECISION: only time spent in 'connected' counts toward usage.
  const accMsRef = useRef(0);
  const connectedSinceRef = useRef<number | null>(null);
  const reportedPairRef = useRef<{ local: MediaStream; remote: MediaStream } | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [finalSeconds, setFinalSeconds] = useState<number | null>(null);

  useEffect(() => {
    if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;
  }, [remoteStream]);

  useEffect(() => {
    if (localVideoRef.current) localVideoRef.current.srcObject = localStream;
  }, [localStream]);

  useEffect(() => {
    if (status === "connected") {
      if (connectedSinceRef.current === null) connectedSinceRef.current = Date.now();
      const prev = reportedPairRef.current;
      if (localStream && remoteStream && (prev?.local !== localStream || prev?.remote !== remoteStream)) {
        reportedPairRef.current = { local: localStream, remote: remoteStream };
        onStreamsReadyRef.current?.({ local: localStream, remote: remoteStream });
      }
    } else if (connectedSinceRef.current !== null) {
      accMsRef.current += Date.now() - connectedSinceRef.current;
      connectedSinceRef.current = null;
    }
  }, [status, localStream, remoteStream]);

  useEffect(() => {
    if (status !== "connected") return;
    const id = window.setInterval(() => setElapsed(Math.floor(totalMs(accMsRef.current, connectedSinceRef.current) / 1000)), 1000);
    return () => window.clearInterval(id);
  }, [status]);

  // Leaving the page mid-call still reports the connected time.
  useEffect(
    () => () => {
      const ms = totalMs(accMsRef.current, connectedSinceRef.current);
      if (ms > 0) onEndedRef.current?.(Math.round(ms / 1000));
    },
    [],
  );

  const resetDuration = () => {
    accMsRef.current = 0;
    connectedSinceRef.current = null;
    reportedPairRef.current = null;
  };

  const handleStart = () => {
    resetDuration();
    setElapsed(0);
    setFinalSeconds(null);
    void call.start();
  };

  const handleHangUp = () => {
    const seconds = Math.round(totalMs(accMsRef.current, connectedSinceRef.current) / 1000);
    resetDuration();
    call.hangUp();
    setFinalSeconds(seconds);
    onEndedRef.current?.(seconds);
  };

  const active = status === "waiting" || status === "connecting" || status === "connected";
  const hasRemoteVideo = status === "connected" && !!remoteStream && remoteStream.getVideoTracks().length > 0;
  const other = ROLE_LABEL[role];

  return (
    <section className="w-full space-y-3" aria-label="שיחת וידאו">
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-slate-900 shadow-sm">
        {/* Remote video stays mounted so its srcObject (and audio) survive re-renders. */}
        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className={`absolute inset-0 size-full object-cover ${hasRemoteVideo ? "" : "invisible"}`}
        />

        {!hasRemoteVideo && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-4 text-center text-slate-200">
            {status === "connecting" || isStarting ? (
              <LoaderCircle className="size-10 animate-spin opacity-80" aria-hidden />
            ) : (
              <UserRound className="size-12 opacity-60" aria-hidden />
            )}
            <p className="text-sm sm:text-base">
              {status === "connected" ? `${other} בשיחה בשמע בלבד` : statusText(status, isStarting)}
            </p>
          </div>
        )}

        {/* Local preview, small, in the bottom end corner. */}
        <div
          className={`absolute bottom-3 end-3 aspect-video w-28 overflow-hidden rounded-lg border-2 border-white/80 bg-slate-800 shadow-lg sm:w-44 ${
            localStream ? "" : "hidden"
          }`}
        >
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className={`size-full -scale-x-100 object-cover ${audioOnly || !call.camOn ? "invisible" : ""}`}
          />
          {(audioOnly || !call.camOn) && (
            <div className="absolute inset-0 flex items-center justify-center text-slate-300">
              <VideoOff className="size-6" aria-hidden />
            </div>
          )}
          <span className="absolute bottom-1 start-1 rounded bg-black/50 px-1.5 text-[10px] text-white">אני</span>
        </div>

        {/* Status pill, top start corner. */}
        <div className="absolute top-3 start-3 flex items-center gap-2 rounded-full bg-black/50 px-3 py-1 text-xs text-white">
          <span className={`size-2 rounded-full ${STATUS_DOT[status]}`} aria-hidden />
          <span role="status" aria-live="polite">
            {statusText(status, isStarting)}
          </span>
          {status === "connected" && (
            <bdi className="tabular-nums" dir="ltr">
              {formatDuration(elapsed)}
            </bdi>
          )}
        </div>
      </div>

      {audioOnly && active && (
        <p className="rounded-lg border border-warning-border bg-warning px-3 py-2 text-sm text-warning-foreground">
          אין גישה למצלמה — השיחה מתבצעת בשמע בלבד.
        </p>
      )}
      {status === "error" && call.error && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">
          {call.error}
        </p>
      )}
      {status === "ended" && finalSeconds !== null && (
        <p className="text-sm text-muted-foreground">
          משך השיחה:{" "}
          <bdi className="tabular-nums" dir="ltr">
            {formatDuration(finalSeconds)}
          </bdi>
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {!active ? (
          <Button size="lg" onClick={handleStart} disabled={isStarting}>
            {isStarting ? <LoaderCircle className="animate-spin" aria-hidden /> : <Video aria-hidden />}
            התחל שיחת וידאו
          </Button>
        ) : (
          <>
            <Button size="lg" variant="outline" onClick={call.toggleMic} aria-pressed={!call.micOn}>
              {call.micOn ? <Mic aria-hidden /> : <MicOff aria-hidden />}
              {call.micOn ? "השתק" : "בטל השתקה"}
            </Button>
            <Button
              size="lg"
              variant="outline"
              onClick={call.toggleCam}
              disabled={audioOnly}
              aria-pressed={!call.camOn}
            >
              {call.camOn ? <VideoOff aria-hidden /> : <Video aria-hidden />}
              {call.camOn ? "כבה מצלמה" : "הפעל מצלמה"}
            </Button>
            <Button size="lg" variant="destructive" onClick={handleHangUp} className="ms-auto">
              <PhoneOff aria-hidden />
              סיים שיחה
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
