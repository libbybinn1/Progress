// src/lib/ai/azureOpenAI.ts — minimal Azure OpenAI chat client (server-only; keys never reach the browser).
// Structured JSON output validated with Zod; retries once on invalid output (CLAUDE.md §8).
// Wrap calls in `withFallback` (src/lib/demo/fallbackServer.ts) so failures serve the fixture.

import type { z } from "zod";

export const AZURE_OPENAI_ENV = ["AZURE_OPENAI_ENDPOINT", "AZURE_OPENAI_API_KEY"];

// DECISION: GA api-version that supports response_format json_object on gpt-4o.
const API_VERSION = "2024-10-21";

export async function chatJSON<T>(opts: {
  system: string;
  user: string;
  schema: z.ZodType<T>;
  temperature?: number;
}): Promise<T> {
  const endpoint = process.env.AZURE_OPENAI_ENDPOINT?.replace(/\/+$/, "");
  const key = process.env.AZURE_OPENAI_API_KEY;
  const deployment = process.env.AZURE_OPENAI_DEPLOYMENT || "gpt-4o";
  if (!endpoint || !key) throw new Error("Azure OpenAI is not configured");

  const url = `${endpoint}/openai/deployments/${deployment}/chat/completions?api-version=${API_VERSION}`;
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "api-key": key },
        body: JSON.stringify({
          messages: [
            { role: "system", content: opts.system },
            { role: "user", content: opts.user },
          ],
          temperature: opts.temperature ?? 0,
          response_format: { type: "json_object" },
        }),
      });
      if (!res.ok) throw new Error(`Azure OpenAI ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const content = body.choices?.[0]?.message?.content ?? "";
      return opts.schema.parse(JSON.parse(content));
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError));
}
