// POST /api/transcribe — multipart `audio` (webm/opus blob) + `durationSeconds` → { transcript }.
// Live engines, first one configured wins:
//   1. Azure OpenAI transcription deployment (AZURE_OPENAI_TRANSCRIBE_DEPLOYMENT) + gpt-4o speaker split
//   2. Azure AI Speech fast transcription, he-IL, 2-speaker diarization (AZURE_SPEECH_KEY/REGION)
// Always answers 200 with { data, source, error? }. On failure it serves the SAMPLE transcript
// (fixtures/meeting.transcript.json) with source 'fallback' + error, and the UI must label it as a sample.

import { withFallback } from '@/lib/demo/fallbackServer';
import { AZURE_SPEECH_ENV, transcribeFast } from '@/lib/speech/azureFastTranscribe';
import { isAzureOpenAISttConfigured, transcribeAzureOpenAI } from '@/lib/speech/azureOpenAITranscribe';
import type { TranscribeData } from '@/lib/recording/types';
import fixtureJson from '../../../../fixtures/meeting.transcript.json';

const fixture = fixtureJson as TranscribeData;
const has = (keys: string[]) => keys.every((k) => !!process.env[k]);

export async function POST(req: Request) {
  const result = await withFallback<TranscribeData>(
    req,
    async () => {
      const form = await req.formData();
      const audio = form.get('audio');
      if (!(audio instanceof Blob)) throw new Error('missing audio');
      // DECISION: durationSeconds is informational only. Usage is written client-side from the recording timer.
      const name = audio instanceof File && audio.name ? audio.name : 'meeting.webm';
      if (isAzureOpenAISttConfigured()) return { transcript: await transcribeAzureOpenAI(audio, name) };
      if (has(AZURE_SPEECH_ENV)) return { transcript: await transcribeFast(audio, name) };
      throw new Error('no speech-to-text service configured');
    },
    fixture,
    // DECISION: ~60s of audio + the speaker split takes longer than the 12s default.
    { timeoutMs: 40_000 },
  );
  return Response.json(result);
}
