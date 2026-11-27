"use client";

// src/lib/webrtc/useVideoCall.ts — native browser WebRTC between two tabs of the same browser.
//
// Negotiation protocol (signaling over BroadcastChannel, see ./signaling.ts):
// - Both sides send 'join' when they start(). Whoever starts first just waits.
// - DECISION: the provider is always the offerer (no glare handling needed).
//   * provider receives client 'join'  → new RTCPeerConnection + offer
//   * client receives provider 'join'  → replies 'join' (so a provider that starts
//     second still learns the client is there) → provider offers
// - Every provider negotiation gets a fresh `session` id. A client receiving an offer
//   with a new session drops its old peer connection and builds a new one, so either
//   tab can refresh / hang up and start again.
// - All incoming messages are handled one at a time on a promise chain, so
//   setRemoteDescription always finishes before the next message is looked at. ICE
//   candidates that still arrive before a remote description are queued and flushed.

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  isSignalingSupported,
  randomId,
  SignalingChannel,
  type CallRole,
  type SignalMessage,
} from './signaling';

export type { CallRole } from './signaling';

export type VideoCallStatus = 'idle' | 'waiting' | 'connecting' | 'connected' | 'ended' | 'error';

export interface UseVideoCallOptions {
  /** Room id shared by both tabs, e.g. the contract id "ct-1". */
  roomId: string;
  role: CallRole;
}

export interface UseVideoCallResult {
  status: VideoCallStatus;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  /** Call from a click handler: getUserMedia needs a user gesture. */
  start: () => Promise<void>;
  hangUp: () => void;
  toggleMic: () => void;
  toggleCam: () => void;
  micOn: boolean;
  camOn: boolean;
  /** Hebrew, user-facing. Set when status is 'error'. */
  error: string | null;
  /** True while waiting for the getUserMedia permission prompt. */
  isStarting: boolean;
  /** Camera was unavailable/denied, so the call runs with audio only. */
  audioOnly: boolean;
}

// DECISION: host candidates are enough on one machine; the public STUN server is a
// harmless extra (if the corporate network blocks it, gathering just skips it).
const RTC_CONFIG: RTCConfiguration = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

// DECISION: give up after 3 failed re-negotiations in a row.
const MAX_RENEGOTIATIONS = 3;

const ERR_NO_MEDIA_API = 'הדפדפן לא מאפשר גישה למצלמה ולמיקרופון. יש לפתוח את האתר ב-https או ב-localhost.';
const ERR_NO_DEVICES = 'אין גישה למצלמה ולמיקרופון. אשרו את ההרשאות בדפדפן ונסו שוב.';
const ERR_NO_WEBRTC = 'הדפדפן הזה לא תומך בשיחות וידאו.';
const ERR_CONNECTION = 'החיבור לצד השני נכשל. סיימו את השיחה ונסו שוב.';

class UserFacingError extends Error {}

async function acquireMedia(): Promise<{ stream: MediaStream; audioOnly: boolean }> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new UserFacingError(ERR_NO_MEDIA_API);
  }
  const audio: MediaTrackConstraints = { echoCancellation: true, noiseSuppression: true };
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 } },
      audio,
    });
    return { stream, audioOnly: false };
  } catch (videoErr) {
    // DECISION: any camera failure (denied, missing, busy) falls back to audio only.
    console.warn('[webrtc] camera unavailable, falling back to audio only', videoErr);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio });
      return { stream, audioOnly: true };
    } catch (audioErr) {
      console.warn('[webrtc] microphone unavailable', audioErr);
      throw new UserFacingError(ERR_NO_DEVICES);
    }
  }
}

interface EnginePatch {
  status?: VideoCallStatus;
  remoteStream?: MediaStream | null;
  error?: string | null;
}

/** Owns one RTCPeerConnection at a time for one started call. Framework-free. */
class CallEngine {
  private pc: RTCPeerConnection | null = null;
  private session: string | null = null;
  private remotePeerId: string | null = null;
  private pendingIce: { session: string; candidate: RTCIceCandidateInit }[] = [];
  private chain: Promise<void> = Promise.resolve();
  private failures = 0;
  private disposed = false;
  private readonly unsubscribe: () => void;
  private presenceTimer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly signaling: SignalingChannel,
    private readonly localStream: MediaStream,
    private readonly emit: (patch: EnginePatch) => void,
  ) {
    this.unsubscribe = signaling.onMessage((msg) => this.enqueue(() => this.handle(msg)));
    this.emit({ status: 'waiting' });
    signaling.send({ type: 'join' });
    // DECISION (integrator): while the provider waits with no live connection, re-announce 'join' every
    // 2s so a portal opened (or reloaded) after the call started still sees "היועצת מחכה לך" and can join.
    // The client side answers a join only when it has started its own call, so this is harmless.
    if (signaling.role === 'provider') {
      this.presenceTimer = setInterval(() => {
        if (!this.disposed && (!this.pc || isDead(this.pc))) signaling.send({ type: 'join' });
      }, 2000);
    }
  }

  private get role(): CallRole {
    return this.signaling.role;
  }

  private enqueue(task: () => Promise<void> | void): void {
    this.chain = this.chain
      .then(() => (this.disposed ? undefined : task()))
      .catch((err) => console.error('[webrtc]', err));
  }

  private async handle(msg: SignalMessage): Promise<void> {
    switch (msg.type) {
      case 'join':
        if (this.role === 'client') {
          this.signaling.send({ type: 'join' });
          return;
        }
        // Provider: ignore a duplicate join from the peer we are already negotiating with.
        if (this.pc && this.remotePeerId === msg.from && !isDead(this.pc)) return;
        this.failures = 0;
        await this.negotiate(msg.from);
        return;

      case 'offer': {
        if (this.role !== 'client') return;
        if (msg.session !== this.session || !this.pc) {
          this.resetPc();
          this.session = msg.session;
          this.remotePeerId = msg.from;
          this.pc = this.createPc(msg.session, msg.from);
          this.emit({ status: 'connecting' });
        } else if (this.pc.remoteDescription) {
          return; // duplicate offer for a session we already answered
        }
        const pc = this.pc;
        const session = msg.session;
        await pc.setRemoteDescription({ type: 'offer', sdp: msg.sdp });
        if (this.isStale(pc, session)) return;
        // Add tracks after setRemoteDescription so they reuse the offered transceivers
        // (including the provider's recvonly ones when the provider is audio-only).
        this.addLocalTracks(pc);
        await this.flushIce(pc, session);
        const answer = await pc.createAnswer();
        if (this.isStale(pc, session)) return;
        await pc.setLocalDescription(answer);
        if (this.isStale(pc, session)) return;
        this.signaling.send({ type: 'answer', to: msg.from, session, sdp: pc.localDescription?.sdp ?? answer.sdp ?? '' });
        return;
      }

      case 'answer': {
        if (this.role !== 'provider') return;
        const pc = this.pc;
        if (!pc || msg.session !== this.session || msg.from !== this.remotePeerId) return;
        if (pc.signalingState !== 'have-local-offer') return;
        await pc.setRemoteDescription({ type: 'answer', sdp: msg.sdp });
        if (this.isStale(pc, msg.session)) return;
        await this.flushIce(pc, msg.session);
        return;
      }

      case 'ice': {
        const pc = this.pc;
        if (!pc || msg.session !== this.session) return; // stale negotiation
        if (!pc.remoteDescription) {
          this.pendingIce.push({ session: msg.session, candidate: msg.candidate });
          return;
        }
        await addIce(pc, msg.candidate);
        return;
      }

      case 'leave':
        if (msg.from !== this.remotePeerId) return;
        this.resetPc();
        // DECISION (integrator): when the provider ends the meeting, the client's call ends too
        // (camera/mic released, "השיחה הסתיימה") instead of hanging in "ממתין לצד השני…".
        // When the client leaves, the provider keeps waiting so the client can rejoin.
        this.emit({ status: this.role === 'client' ? 'ended' : 'waiting' });
        return;
    }
  }

  /** Provider only: start a fresh negotiation with `peer`. */
  private async negotiate(peer: string): Promise<void> {
    this.resetPc();
    const session = randomId('s-');
    this.session = session;
    this.remotePeerId = peer;
    const pc = this.createPc(session, peer);
    this.pc = pc;
    this.addLocalTracks(pc);
    // Always offer to receive both kinds, even when our own camera is off/denied.
    const kinds = new Set(this.localStream.getTracks().map((t) => t.kind));
    if (!kinds.has('audio')) pc.addTransceiver('audio', { direction: 'recvonly' });
    if (!kinds.has('video')) pc.addTransceiver('video', { direction: 'recvonly' });
    this.emit({ status: 'connecting' });
    const offer = await pc.createOffer();
    if (this.isStale(pc, session)) return;
    await pc.setLocalDescription(offer);
    if (this.isStale(pc, session)) return;
    this.signaling.send({ type: 'offer', to: peer, session, sdp: pc.localDescription?.sdp ?? offer.sdp ?? '' });
  }

  private createPc(session: string, peer: string): RTCPeerConnection {
    const pc = new RTCPeerConnection(RTC_CONFIG);

    pc.onicecandidate = (e) => {
      if (!e.candidate || this.pc !== pc) return;
      this.signaling.send({ type: 'ice', to: peer, session, candidate: e.candidate.toJSON() });
    };

    pc.ontrack = (e) => {
      if (this.pc !== pc) return;
      let stream = e.streams[0];
      if (!stream) {
        stream = new MediaStream([e.track]);
      }
      this.emit({ remoteStream: stream });
    };

    pc.onconnectionstatechange = () => {
      if (this.pc !== pc) return;
      switch (pc.connectionState) {
        case 'connected':
          this.failures = 0;
          this.emit({ status: 'connected' });
          break;
        case 'disconnected':
          // Often recovers by itself (ICE restart not needed on one machine).
          this.emit({ status: 'connecting' });
          break;
        case 'failed':
          this.enqueue(() => this.onFailed(pc));
          break;
      }
    };

    return pc;
  }

  private addLocalTracks(pc: RTCPeerConnection): void {
    for (const track of this.localStream.getTracks()) pc.addTrack(track, this.localStream);
  }

  private async onFailed(pc: RTCPeerConnection): Promise<void> {
    if (this.pc !== pc) return;
    if (this.role === 'client' || !this.remotePeerId) {
      // The provider re-offers if it is still there; otherwise its next start() re-joins.
      this.resetPc();
      this.emit({ status: 'waiting' });
      return;
    }
    this.failures += 1;
    if (this.failures > MAX_RENEGOTIATIONS) {
      this.resetPc();
      this.emit({ status: 'error', error: ERR_CONNECTION });
      return;
    }
    await this.negotiate(this.remotePeerId);
  }

  private async flushIce(pc: RTCPeerConnection, session: string): Promise<void> {
    const queued = this.pendingIce.filter((p) => p.session === session);
    this.pendingIce = [];
    for (const { candidate } of queued) {
      if (this.isStale(pc, session)) return;
      await addIce(pc, candidate);
    }
  }

  private isStale(pc: RTCPeerConnection, session: string): boolean {
    return this.disposed || this.pc !== pc || this.session !== session;
  }

  private resetPc(): void {
    const pc = this.pc;
    this.pc = null;
    this.session = null;
    this.remotePeerId = null;
    this.pendingIce = [];
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.onconnectionstatechange = null;
      pc.close();
      this.emit({ remoteStream: null });
    }
  }

  /** Sends 'leave', closes the peer connection and the channel. Does NOT stop local tracks. */
  dispose(): void {
    if (this.disposed) return;
    if (this.presenceTimer) clearInterval(this.presenceTimer);
    this.signaling.send({ type: 'leave' });
    this.resetPc();
    this.disposed = true;
    this.unsubscribe();
    this.signaling.close();
  }
}

function isDead(pc: RTCPeerConnection): boolean {
  return pc.connectionState === 'failed' || pc.connectionState === 'closed';
}

async function addIce(pc: RTCPeerConnection, candidate: RTCIceCandidateInit): Promise<void> {
  try {
    await pc.addIceCandidate(candidate);
  } catch (err) {
    console.warn('[webrtc] addIceCandidate failed', err);
  }
}

export function useVideoCall({ roomId, role }: UseVideoCallOptions): UseVideoCallResult {
  // Filled after hangUp is defined; lets engine events end the call from inside start().
  const hangUpRef = useRef<() => void>(() => {});
  const [status, setStatus] = useState<VideoCallStatus>('idle');
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [audioOnly, setAudioOnly] = useState(false);

  const engineRef = useRef<CallEngine | null>(null);
  const localRef = useRef<MediaStream | null>(null);
  const startingRef = useRef(false);
  const mountedRef = useRef(false);

  /** Stops everything without touching React state (safe during unmount). */
  const teardown = useCallback(() => {
    engineRef.current?.dispose();
    engineRef.current = null;
    localRef.current?.getTracks().forEach((t) => t.stop());
    localRef.current = null;
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    // Tell the other tab we left when this tab closes or reloads.
    window.addEventListener('pagehide', teardown);
    return () => {
      mountedRef.current = false;
      window.removeEventListener('pagehide', teardown);
      teardown();
    };
  }, [teardown]);

  const start = useCallback(async () => {
    if (startingRef.current || engineRef.current) return;
    startingRef.current = true;
    setIsStarting(true);
    setError(null);
    try {
      if (!isSignalingSupported() || typeof RTCPeerConnection === 'undefined') {
        throw new UserFacingError(ERR_NO_WEBRTC);
      }
      const media = await acquireMedia();
      if (!mountedRef.current) {
        media.stream.getTracks().forEach((t) => t.stop());
        return;
      }
      localRef.current = media.stream;
      setLocalStream(media.stream);
      setRemoteStream(null);
      setAudioOnly(media.audioOnly);
      setMicOn(true);
      setCamOn(!media.audioOnly);

      let engine: CallEngine | null = null;
      const emit = (patch: EnginePatch) => {
        // Ignore late events from an engine that was hung up / replaced.
        if (engine !== null && engineRef.current !== engine) return;
        if (patch.status === 'ended') {
          // The other side ended the meeting: release camera/mic like a local hang-up.
          queueMicrotask(() => hangUpRef.current());
          return;
        }
        if (patch.status !== undefined) setStatus(patch.status);
        if (patch.remoteStream !== undefined) setRemoteStream(patch.remoteStream);
        if (patch.error !== undefined) setError(patch.error);
      };
      engine = new CallEngine(new SignalingChannel(roomId, role), media.stream, emit);
      engineRef.current = engine;
    } catch (err) {
      console.error('[webrtc] start failed', err);
      if (!mountedRef.current) return;
      setStatus('error');
      setError(err instanceof UserFacingError ? err.message : ERR_NO_DEVICES);
    } finally {
      startingRef.current = false;
      if (mountedRef.current) setIsStarting(false);
    }
  }, [roomId, role]);

  const hangUp = useCallback(() => {
    teardown();
    setStatus('ended');
    setLocalStream(null);
    setRemoteStream(null);
  }, [teardown]);
  useEffect(() => {
    hangUpRef.current = hangUp;
  }, [hangUp]);

  const toggleMic = useCallback(() => {
    const tracks = localRef.current?.getAudioTracks() ?? [];
    if (tracks.length === 0) return;
    const next = !tracks[0].enabled;
    tracks.forEach((t) => (t.enabled = next));
    setMicOn(next);
  }, []);

  const toggleCam = useCallback(() => {
    const tracks = localRef.current?.getVideoTracks() ?? [];
    if (tracks.length === 0) return;
    const next = !tracks[0].enabled;
    tracks.forEach((t) => (t.enabled = next));
    setCamOn(next);
  }, []);

  return {
    status,
    localStream,
    remoteStream,
    start,
    hangUp,
    toggleMic,
    toggleCam,
    micOn,
    camOn,
    error,
    isStarting,
    audioOnly,
  };
}

// ---------------------------------------------------------------------------
// Recording helper (CLAUDE.md §2: the video call runs "the same recording flow").

const mixContexts = new WeakMap<MediaStream, AudioContext>();

/**
 * Mixes the audio of both sides into one audio-only MediaStream for MediaRecorder.
 * A muted local mic (track.enabled = false) records as silence.
 * Call `stopMixedAudioStream(stream)` when recording ends to release the AudioContext.
 *
 * Note (Chrome): a remote WebRTC stream only feeds Web Audio while it is also attached
 * to a media element — <VideoCall> keeps it on the remote <video>, so this works.
 */
export function getMixedAudioStream(local: MediaStream | null, remote: MediaStream | null): MediaStream {
  const ctx = new AudioContext();
  const destination = ctx.createMediaStreamDestination();
  for (const source of [local, remote]) {
    const tracks = source?.getAudioTracks() ?? [];
    if (tracks.length === 0) continue;
    ctx.createMediaStreamSource(new MediaStream(tracks)).connect(destination);
  }
  // Created outside a gesture the context may start suspended; resume is best-effort.
  void ctx.resume().catch(() => undefined);
  mixContexts.set(destination.stream, ctx);
  return destination.stream;
}

/** Stops the mixed stream's tracks and closes its AudioContext. Safe to call twice. */
export function stopMixedAudioStream(stream: MediaStream): void {
  stream.getTracks().forEach((t) => t.stop());
  const ctx = mixContexts.get(stream);
  mixContexts.delete(stream);
  if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => undefined);
}
