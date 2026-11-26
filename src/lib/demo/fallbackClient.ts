"use client";
// src/lib/demo/fallbackClient.ts — the runtime DEMO_FALLBACK switch (CLAUDE.md rule 4, demo panel).
// The demo panel toggles a localStorage flag; every API call made with `apiFetch` sends it as a
// header, and the route handler serves the cached fixture instantly (see fallbackServer.ts).

import { DEMO_FALLBACK_HEADER, DEMO_FALLBACK_KEY } from "./constants";
export { DEMO_FALLBACK_HEADER, DEMO_FALLBACK_KEY };

export function isDemoFallbackOn(): boolean {
  try {
    return localStorage.getItem(DEMO_FALLBACK_KEY) === "1";
  } catch {
    return false;
  }
}

export function setDemoFallback(on: boolean): void {
  try {
    localStorage.setItem(DEMO_FALLBACK_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
}

/** fetch() that forwards the demo-fallback flag. Use for every /api/* call. */
export function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (isDemoFallbackOn()) headers.set(DEMO_FALLBACK_HEADER, "1");
  // DECISION: 15s client timeout; every caller catches and falls back to its fixture, so a stalled
  // request never leaves the screen spinning on stage.
  return fetch(input, { ...init, headers, signal: init.signal ?? AbortSignal.timeout(15_000) });
}
