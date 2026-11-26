// src/lib/speech/azureFastTranscribe.ts — Azure AI Speech "fast transcription" REST API (server-only).
// Keys are read from process.env and never reach the browser. Wrap calls in `withFallback`.
//
// API (Speech to text REST, api-version 2024-11-15, GA):
//   POST https://{region}.api.cognitive.microsoft.com/speechtotext/transcriptions:transcribe?api-version=2024-11-15
//   Header: Ocp-Apim-Subscription-Key
//   multipart/form-data: `audio` (the file) + `definition` (JSON string)
//   Response: { durationMilliseconds, combinedPhrases: [{ text }], phrases: [{ offsetMilliseconds,
//     durationMilliseconds, text, words?, locale, confidence, speaker? }] }
//
// DECISION (unverified against a live key): `speaker` is a number per phrase when diarization is on.
//   Ids are compared by value only, so 0- or 1-based numbering does not matter.
// DECISION (unverified): he-IL is accepted by fast transcription and diarization works for it. If the
//   service rejects either, the call throws and the route serves the fixture.
// DECISION (unverified): browser MediaRecorder output (audio/webm;codecs=opus, or audio/mp4 on Safari) is
//   accepted as-is. WebM/Opus is in the documented input formats. No server-side transcoding.

import type { TranscriptLine } from '@/lib/recording/types';

export const AZURE_SPEECH_ENV = ['AZURE_SPEECH_KEY', 'AZURE_SPEECH_REGION'];

const API_VERSION = '2024-11-15';

interface FastTranscriptionPhrase {
  text?: string;
  speaker?: number | string | null;
  offsetMilliseconds?: number;
}

export interface FastTranscriptionResponse {
  phrases?: FastTranscriptionPhrase[];
  combinedPhrases?: { text?: string }[];
}

export async function transcribeFast(audio: Blob, filename = 'meeting.webm'): Promise<TranscriptLine[]> {
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION?.trim();
  if (!key || !region) throw new Error('Azure Speech is not configured');
  if (audio.size === 0) throw new Error('empty audio');

  const definition = {
    locales: ['he-IL'],
    diarization: { enabled: true, maxSpeakers: 2 },
  };

  const form = new FormData();
  form.append('audio', audio, filename);
  form.append('definition', JSON.stringify(definition));

  const url = `https://${region}.api.cognitive.microsoft.com/speechtotext/transcriptions:transcribe?api-version=${API_VERSION}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Ocp-Apim-Subscription-Key': key },
    body: form,
  });
  if (!res.ok) throw new Error(`Azure Speech ${res.status}: ${(await res.text()).slice(0, 300)}`);

  return phrasesToTranscript((await res.json()) as FastTranscriptionResponse);
}

/**
 * Phrases → `{ speaker, text }[]`, merging consecutive phrases of the same speaker.
 * DECISION: the first speaker heard is the provider (the consultant opens the meeting, see
 *   docs/demo-dialogue.md). Every other speaker id is the client (maxSpeakers is 2).
 * DECISION: a phrase without a speaker id keeps the previous speaker (provider if it is the first).
 * DECISION: no recognized speech throws, so the route serves the fixture instead of an empty screen.
 */
export function phrasesToTranscript(body: FastTranscriptionResponse): TranscriptLine[] {
  const phrases = [...(body.phrases ?? [])]
    .filter((p) => typeof p.text === 'string' && p.text.trim())
    .sort((a, b) => (a.offsetMilliseconds ?? 0) - (b.offsetMilliseconds ?? 0));

  if (phrases.length === 0) {
    const combined = (body.combinedPhrases ?? [])
      .map((p) => p.text?.trim())
      .filter(Boolean)
      .join(' ');
    if (combined) return [{ speaker: 'provider', text: combined }];
    throw new Error('no speech recognized');
  }

  let providerId: string | null = null;
  let previous: TranscriptLine['speaker'] = 'provider';
  const out: TranscriptLine[] = [];

  for (const p of phrases) {
    let speaker: TranscriptLine['speaker'] = previous;
    if (p.speaker !== undefined && p.speaker !== null) {
      const id = String(p.speaker);
      if (providerId === null) providerId = id;
      speaker = id === providerId ? 'provider' : 'client';
    }
    const text = (p.text ?? '').trim();
    const last = out.at(-1);
    if (last && last.speaker === speaker) last.text = `${last.text} ${text}`;
    else out.push({ speaker, text });
    previous = speaker;
  }
  return out;
}
