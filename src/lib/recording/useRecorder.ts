"use client";

// src/lib/recording/useRecorder.ts — MediaRecorder wrapper for the live meeting screen (CLAUDE.md §2: REAL).
// Records either the mic (audio only) or a given stream (the mixed WebRTC call audio), with a live
// timer. The duration that goes into usage is this timer's value, not anything from the wall clock
// of the planned meeting.

import { useCallback, useEffect, useRef, useState } from 'react';

export type RecorderStatus = 'idle' | 'requesting' | 'recording' | 'stopped' | 'error';
export type RecordingSource = 'mic' | 'call' | 'simulated';

export interface RecordingResult {
  /** Empty for a simulated recording (no mic); the transcribe route then serves its fixture. */
  blob: Blob;
  mimeType: string;
  /** Recording timer value, in whole seconds. */
  durationSeconds: number;
  /** ISO timestamp of when recording started. */
  startedAt: string;
  source: RecordingSource;
}

export interface UseRecorderResult {
  status: RecorderStatus;
  source: RecordingSource | null;
  /** Live timer, whole seconds. */
  elapsedSeconds: number;
  /** Hebrew, user-facing. Set when status is 'error'. */
  error: string | null;
  /** Ask for the mic and start recording. Call from a click handler. */
  startMic: () => Promise<void>;
  /** Record an existing stream (e.g. getMixedAudioStream). `release` runs once when recording ends. */
  startStream: (stream: MediaStream, release?: () => void) => void;
  /** No-mic fallback: the timer runs, the blob is empty. */
  startSimulated: () => void;
  /** Stop and deliver the result to `onComplete`. Safe to call more than once. */
  stop: () => void;
}

// DECISION: prefer webm/opus (Chrome/Edge/Firefox), then mp4 (Safari). Azure fast transcription takes both.
const MIME_CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/mp4'];

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return undefined;
  return MIME_CANDIDATES.find((t) => MediaRecorder.isTypeSupported(t));
}

function micErrorHe(err: unknown): string {
  const name = err instanceof DOMException ? err.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'אין הרשאה למיקרופון. אפשר לאשר גישה בהגדרות הדפדפן ולנסות שוב.';
  }
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'לא נמצא מיקרופון במכשיר.';
  if (name === 'NotReadableError') return 'המיקרופון תפוס על ידי יישום אחר.';
  return 'לא ניתן להתחיל הקלטה במכשיר הזה.';
}

export function useRecorder(onComplete: (result: RecordingResult) => void): UseRecorderResult {
  const [status, setStatus] = useState<RecorderStatus>('idle');
  const [source, setSource] = useState<RecordingSource | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  });

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const releaseRef = useRef<(() => void) | null>(null);
  const startMsRef = useRef(0);
  const startedAtRef = useRef('');
  const sourceRef = useRef<RecordingSource | null>(null);
  const activeRef = useRef(false);
  const intervalRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (intervalRef.current !== null) window.clearInterval(intervalRef.current);
    intervalRef.current = null;
  };

  const release = () => {
    const fn = releaseRef.current;
    releaseRef.current = null;
    try {
      fn?.();
    } catch {
      /* ignore */
    }
  };

  const beginTimer = (src: RecordingSource) => {
    activeRef.current = true;
    sourceRef.current = src;
    startMsRef.current = performance.now();
    startedAtRef.current = new Date().toISOString();
    setSource(src);
    setElapsedSeconds(0);
    setError(null);
    setStatus('recording');
    clearTimer();
    intervalRef.current = window.setInterval(() => {
      setElapsedSeconds(Math.floor((performance.now() - startMsRef.current) / 1000));
    }, 250);
  };

  const fail = (message: string) => {
    release();
    activeRef.current = false;
    setStatus('error');
    setError(message);
  };

  const beginRecorder = useCallback((stream: MediaStream, releaseFn: (() => void) | undefined, src: RecordingSource) => {
    if (activeRef.current) {
      releaseFn?.();
      return;
    }
    releaseRef.current = releaseFn ?? null;
    if (typeof MediaRecorder === 'undefined') {
      fail('הדפדפן הזה אינו תומך בהקלטה.');
      return;
    }
    let recorder: MediaRecorder;
    try {
      const mimeType = pickMimeType();
      recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    } catch {
      try {
        recorder = new MediaRecorder(stream);
      } catch {
        fail('לא ניתן להתחיל הקלטה במכשיר הזה.');
        return;
      }
    }
    chunksRef.current = [];
    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorderRef.current = recorder;
    try {
      // Timeslice so a crash mid-meeting still leaves most of the audio in `chunksRef`.
      recorder.start(1000);
    } catch {
      recorderRef.current = null;
      fail('לא ניתן להתחיל הקלטה במכשיר הזה.');
      return;
    }
    beginTimer(src);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- helpers only touch refs and setters
  }, []);

  const startMic = useCallback(async () => {
    if (activeRef.current) return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      fail('הדפדפן הזה אינו תומך בהקלטה.');
      return;
    }
    setStatus('requesting');
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
        video: false,
      });
      beginRecorder(stream, () => stream.getTracks().forEach((t) => t.stop()), 'mic');
    } catch (err) {
      fail(micErrorHe(err));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- helpers only touch refs and setters
  }, [beginRecorder]);

  const startStream = useCallback(
    (stream: MediaStream, releaseFn?: () => void) => beginRecorder(stream, releaseFn, 'call'),
    [beginRecorder],
  );

  const startSimulated = useCallback(() => {
    if (activeRef.current) return;
    beginTimer('simulated');
    // eslint-disable-next-line react-hooks/exhaustive-deps -- helpers only touch refs and setters
  }, []);

  const stop = useCallback(() => {
    if (!activeRef.current) return;
    activeRef.current = false;
    clearTimer();
    const durationSeconds = Math.max(0, Math.round((performance.now() - startMsRef.current) / 1000));
    setElapsedSeconds(durationSeconds);
    setStatus('stopped');

    const src = sourceRef.current ?? 'mic';
    const startedAt = startedAtRef.current;
    const recorder = recorderRef.current;
    recorderRef.current = null;

    const deliver = (mimeType: string) => {
      const blob = new Blob(chunksRef.current, mimeType ? { type: mimeType } : undefined);
      chunksRef.current = [];
      release();
      onCompleteRef.current({ blob, mimeType, durationSeconds, startedAt, source: src });
    };

    if (!recorder || recorder.state === 'inactive') {
      deliver(recorder?.mimeType ?? '');
      return;
    }
    let delivered = false;
    const once = () => {
      if (delivered) return;
      delivered = true;
      deliver(recorder.mimeType || 'audio/webm');
    };
    recorder.onstop = once;
    recorder.onerror = once;
    try {
      recorder.stop();
    } catch {
      once();
    }
  }, []);

  // Leaving the page mid-recording releases the mic without writing anything.
  useEffect(
    () => () => {
      clearTimer();
      activeRef.current = false;
      const recorder = recorderRef.current;
      recorderRef.current = null;
      if (recorder) {
        recorder.onstop = null;
        recorder.ondataavailable = null;
        try {
          if (recorder.state !== 'inactive') recorder.stop();
        } catch {
          /* ignore */
        }
      }
      release();
    },
    [],
  );

  return { status, source, elapsedSeconds, error, startMic, startStream, startSimulated, stop };
}
