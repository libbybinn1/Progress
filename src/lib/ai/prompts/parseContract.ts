// src/lib/ai/prompts/parseContract.ts — contract text → template fields (CLAUDE.md §8).
// Pure module (no server-only imports), so the client can share the schema/type.

import { z } from "zod";
import type { QuotaType } from "@/types";

export const parsedContractSchema = z.object({
  price: z.number().nonnegative().nullable(),
  quotas: z.object({
    in_person: z.number().nonnegative().nullable(),
    video: z.number().nonnegative().nullable(),
    consult_hours: z.number().nonnegative().nullable(),
  }),
  availability: z.string().nullable(),
  scopeIncluded: z.array(z.string()).default([]),
  scopeExcluded: z.array(z.string()).default([]),
});

export type ParsedContract = z.infer<typeof parsedContractSchema>;

// Hard cap so a huge PDF can't blow the context window.
// DECISION: 24k chars ≈ a 10-page contract; service contracts are far shorter.
const MAX_CONTRACT_CHARS = 24_000;

export function buildParseContractPrompt(quotaTypes: QuotaType[], contractText: string) {
  const quotaLines = quotaTypes
    .map((q) => `- "${q.key}": ${q.labelHe} (unit: ${q.unit === "hour" ? "hours" : "number of meetings"})`)
    .join("\n");

  const system = `You extract structured data from Hebrew service contracts between a consultant (the provider) and a client.
Return ONLY a JSON object with exactly this shape:
{
  "price": number | null,             // total price in ILS (₪), digits only, no VAT added
  "quotas": {
${quotaTypes.map((q) => `    "${q.key}": number | null`).join(",\n")}
  },
  "availability": string | null,      // provider availability as stated (days/hours/response time), in Hebrew
  "scopeIncluded": string[],          // services explicitly included, short Hebrew phrases
  "scopeExcluded": string[]           // services explicitly excluded, short Hebrew phrases
}

Quota keys of the service template:
${quotaLines}

STRICT RULES:
- Use null for any value that is NOT explicitly stated in the contract text. Never guess, never infer, never compute.
- Do NOT derive hours from meeting counts or meeting durations. If the contract does not state an explicit number of consulting hours, "consult_hours" is null.
- Numbers must be plain JSON numbers (e.g. 9500, not "9,500 ₪").
- Keep Hebrew wording from the contract for availability and scope items; drop clause numbers.
- Use [] when no included / excluded items are stated.
- The text may come from a PDF with right-to-left artifacts (digits or punctuation moved to the line edge); read it as natural Hebrew.`;

  const user = `Contract text:\n"""\n${contractText.slice(0, MAX_CONTRACT_CHARS)}\n"""`;
  return { system, user };
}
