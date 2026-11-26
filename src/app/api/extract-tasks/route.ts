// POST /api/extract-tasks — JSON { transcript } → { tasks } (explicit client commitments only, CLAUDE.md §8).
// Azure OpenAI via chatJSON (Zod + one retry). Fixture: fixtures/meeting.tasks.json.
// Always answers 200 with { data, source, error? }.

import { z } from 'zod';
import { AZURE_OPENAI_ENV, chatJSON } from '@/lib/ai/azureOpenAI';
import {
  buildExtractTasksUser,
  EXTRACT_TASKS_SYSTEM,
  extractTasksResponseSchema,
} from '@/lib/ai/prompts/extractTasks';
import { withFallback } from '@/lib/demo/fallbackServer';
import type { ExtractTasksData } from '@/lib/recording/types';
import fixtureJson from '../../../../fixtures/meeting.tasks.json';

const fixture = fixtureJson as ExtractTasksData;

const requestSchema = z.object({
  transcript: z
    .array(z.object({ speaker: z.enum(['provider', 'client']), text: z.string() }))
    .min(1),
});

export async function POST(req: Request) {
  const result = await withFallback<ExtractTasksData>(
    req,
    async () => {
      const { transcript } = requestSchema.parse(await req.json());
      // DECISION: an empty live answer (no client commitments) is served as-is. We never invent tasks.
      return chatJSON({
        system: EXTRACT_TASKS_SYSTEM,
        user: buildExtractTasksUser(transcript),
        schema: extractTasksResponseSchema,
      });
    },
    fixture,
    { requiredEnv: AZURE_OPENAI_ENV },
  );
  return Response.json(result);
}
