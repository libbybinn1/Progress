// src/lib/demo/fallbackServer.ts — server side of the DEMO_FALLBACK switch. Import only from route handlers.
//
// Contract for every /api/* route (CLAUDE.md rule 4 — on stage, a failure must never show an error):
//   const r = await withFallback(req, () => liveCall(), fixtureData);
//   return Response.json(r);            // { data, source: 'live' | 'fallback' }
// Never return a 5xx to the UI for an AI/Speech failure — return the fixture with source 'fallback'.

import { DEMO_FALLBACK_HEADER } from "./constants";

/** True when the env switch, the per-request header, or missing keys force the fixture. */
export function shouldUseFallback(req: Request, requiredEnv: string[] = []): boolean {
  if (process.env.DEMO_FALLBACK === "1") return true;
  if (req.headers.get(DEMO_FALLBACK_HEADER) === "1") return true;
  return requiredEnv.some((k) => !process.env[k]);
}

export interface FallbackResult<T> {
  data: T;
  source: "live" | "fallback";
  /** Set when the live call failed and the fixture was served instead (for logs / the demo panel). */
  error?: string;
}

/**
 * Run `live` unless fallback is forced; on any error (or timeout) serve `fixture`.
 * DECISION: 12s timeout (under the 15s client timeout in apiFetch) — Azure usually answers in < 10s.
 */
export async function withFallback<T>(
  req: Request,
  live: () => Promise<T>,
  fixture: T,
  opts: { requiredEnv?: string[]; timeoutMs?: number } = {},
): Promise<FallbackResult<T>> {
  if (shouldUseFallback(req, opts.requiredEnv)) {
    // Drain the unread upload (e.g. a multi-MB audio blob) — otherwise Node resets the socket and the
    // browser fetch fails instead of receiving the fixture.
    if (!req.bodyUsed) await req.arrayBuffer().catch(() => undefined);
    return { data: fixture, source: "fallback" };
  }
  try {
    const data = await Promise.race([
      live(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("timeout")), opts.timeoutMs ?? 12_000),
      ),
    ]);
    return { data, source: "live" };
  } catch (err) {
    console.error("[fallback] live call failed, serving fixture:", err);
    return { data: fixture, source: "fallback", error: err instanceof Error ? err.message : String(err) };
  }
}
