// src/lib/ai/prompts/extractTasks.ts — CLAUDE.md §8: diarized Hebrew transcript → explicit client commitments.

import { z } from 'zod';
import type { ExtractTasksData, TranscriptLine } from '@/lib/recording/types';

export const EXTRACT_TASKS_SYSTEM = `אתה עוזר שמסכם פגישות ליווי עסקי בין נותן שירות (יועץ) ללקוח.
תקבל תמלול בעברית של פגישה, מחולק לשני דוברים: "יועץ" ו"לקוח".

המשימה: לחלץ רק התחייבויות מפורשות של הלקוח, כלומר דברים שהלקוח אמר במפורש שהוא יעשה.
- אל תכלול משימות של היועץ.
- אל תכלול הצעות, רעיונות, שאלות או דברים שלא הוסכמו במפורש.
- אל תמציא משימות. אם אין התחייבויות מפורשות של הלקוח, החזר רשימה ריקה.

לכל משימה:
- "title": ציווי קצר בעברית בשם פועל, 2 עד 8 מילים, למשל "לשלוח את דוחות המכירות". בלי שם הלקוח ובלי המועד.
- "owner": תמיד "client".
- "dueDateText": מועד היעד כפי שנאמר בפגישה, בעברית, למשל "עד יום ראשון". השמט את השדה אם לא נאמר מועד.
- "isBlocking": true רק אם עולה מהשיחה שהעבודה של היועץ או השלב הנוכחי לא יכולים להתקדם בלי המשימה הזו (למשל "בלי הנתונים האלה אני לא יכולה לסגור את המודל"). אחרת false.

החזר JSON בלבד, בפורמט הזה:
{"tasks":[{"title":"...","owner":"client","dueDateText":"...","isBlocking":true}]}`;

export function buildExtractTasksUser(transcript: TranscriptLine[]): string {
  const lines = transcript.map((l) => `${l.speaker === 'provider' ? 'יועץ' : 'לקוח'}: ${l.text}`).join('\n');
  return `תמלול הפגישה:\n${lines}`;
}

/** Model output schema. Lenient on optional fields; items the model marks as provider-owned are dropped. */
export const extractTasksResponseSchema: z.ZodType<ExtractTasksData> = z
  .object({
    tasks: z.array(
      z.object({
        title: z.string().trim().min(1),
        owner: z.enum(['client', 'provider']).optional(),
        dueDateText: z.string().trim().nullish(),
        isBlocking: z.boolean().optional(),
      }),
    ),
  })
  .transform(({ tasks }) => ({
    tasks: tasks
      .filter((t) => t.owner !== 'provider')
      .map((t) => ({
        title: t.title,
        owner: 'client' as const,
        ...(t.dueDateText ? { dueDateText: t.dueDateText } : {}),
        isBlocking: t.isBlocking ?? false,
      })),
  }));
