"use client";

// src/lib/recording/meetingApi.ts — browser wrappers for /api/transcribe and /api/extract-tasks.
// They never throw: a network failure or a malformed answer falls back to the bundled fixtures, so the
// meeting screen never shows a raw error (CLAUDE.md rule 4).

import { apiFetch } from '@/lib/demo/fallbackClient';
import type { ExtractTasksData, TranscribeData, TranscriptLine } from './types';
import transcriptFixture from '../../../fixtures/meeting.transcript.json';
import tasksFixture from '../../../fixtures/meeting.tasks.json';

export type ResultSource = 'live' | 'fallback';

const TRANSCRIPT_FIXTURE = transcriptFixture as TranscribeData;
const TASKS_FIXTURE = tasksFixture as ExtractTasksData;

function isTranscript(x: unknown): x is TranscriptLine[] {
  return (
    Array.isArray(x) &&
    x.length > 0 &&
    x.every(
      (l) =>
        l &&
        typeof l === 'object' &&
        (l.speaker === 'provider' || l.speaker === 'client') &&
        typeof l.text === 'string',
    )
  );
}

function isTasks(x: unknown): x is ExtractTasksData['tasks'] {
  return (
    Array.isArray(x) &&
    x.every((t) => t && typeof t === 'object' && typeof t.title === 'string' && typeof t.isBlocking === 'boolean')
  );
}

function extensionFor(mimeType: string): string {
  if (mimeType.includes('mp4')) return 'm4a';
  if (mimeType.includes('ogg')) return 'ogg';
  return 'webm';
}

export async function transcribeRecording(
  blob: Blob,
  durationSeconds: number,
): Promise<{ transcript: TranscriptLine[]; source: ResultSource; error?: string }> {
  try {
    const form = new FormData();
    form.append('audio', blob, `meeting.${extensionFor(blob.type)}`);
    form.append('durationSeconds', String(durationSeconds));
    // DECISION: 45s — real transcription of ~1 min audio + speaker split can take 10-25s.
    const res = await apiFetch('/api/transcribe', { method: 'POST', body: form, signal: AbortSignal.timeout(45_000) });
    const body = (await res.json()) as { data?: { transcript?: unknown }; source?: ResultSource; error?: string };
    if (isTranscript(body.data?.transcript)) {
      return {
        transcript: body.data.transcript,
        source: body.source === 'live' ? 'live' : 'fallback',
        error: body.source === 'live' ? undefined : body.error,
      };
    }
  } catch (err) {
    return { transcript: TRANSCRIPT_FIXTURE.transcript, source: 'fallback', error: err instanceof Error ? err.message : 'network error' };
  }
  return { transcript: TRANSCRIPT_FIXTURE.transcript, source: 'fallback', error: 'invalid response' };
}

export async function extractTasks(
  transcript: TranscriptLine[],
): Promise<{ tasks: ExtractTasksData['tasks']; source: ResultSource }> {
  try {
    const res = await apiFetch('/api/extract-tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript }),
    });
    const body = (await res.json()) as { data?: { tasks?: unknown }; source?: ResultSource };
    if (isTasks(body.data?.tasks)) {
      return { tasks: body.data.tasks, source: body.source === 'live' ? 'live' : 'fallback' };
    }
  } catch {
    /* fall through to the bundled fixture */
  }
  return { tasks: TASKS_FIXTURE.tasks, source: 'fallback' };
}
