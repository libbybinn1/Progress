// POST /api/transcribe — multipart `audio` (webm/opus blob) + `durationSeconds` → { transcript }.
// Azure AI Speech fast transcription, he-IL, 2-speaker diarization. Fixture: fixtures/meeting.transcript.json.
// Always answers 200 with { data, source, error? }: any failure serves the fixture (CLAUDE.md rule 4).

import { withFallback } from '@/lib/demo/fallbackServer';
import { AZURE_SPEECH_ENV, transcribeFast } from '@/lib/speech/azureFastTranscribe';
import type { TranscribeData } from '@/lib/recording/types';
import fixtureJson from '../../../../fixtures/meeting.transcript.json';

const fixture = fixtureJson as TranscribeData;

export async function POST(req: Request) {
  const result = await withFallback<TranscribeData>(
    req,
    async () => {
      const form = await req.formData();
      const audio = form.get('audio');
      if (!(audio instanceof Blob)) throw new Error('missing audio');
      // DECISION: durationSeconds is informational only. Usage is written client-side from the recording timer.
      const name = audio instanceof File && audio.name ? audio.name : 'meeting.webm';
      return { transcript: await transcribeFast(audio, name) };
    },
    fixture,
    { requiredEnv: AZURE_SPEECH_ENV },
  );
  return Response.json(result);
}
