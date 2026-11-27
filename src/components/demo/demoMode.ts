"use client";
// src/components/demo/demoMode.ts — the sticky demo-mode flag shared by the demo panel and the demo guide.
// DECISION (integrator): demo mode is sticky. `?demo=1` turns it on and `?demo=0` turns it off, and it
// stays on while the presenter navigates between provider screens (the nav links drop the query).

import { useEffect, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";

const DEMO_MODE_KEY = "scopeguard-demo-mode";

export const subscribeDemoMode = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
const readDemoMode = () => {
  try {
    return localStorage.getItem(DEMO_MODE_KEY) === "1";
  } catch {
    return false;
  }
};

/** Turn demo mode on/off from code (e.g. the help dialog's "open the demo route"). */
export function setDemoMode(on: boolean) {
  try {
    if (on) localStorage.setItem(DEMO_MODE_KEY, "1");
    else localStorage.removeItem(DEMO_MODE_KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event("storage"));
}

/**
 * True while demo mode is on. Reads `?demo=` (and persists it) — so callers must sit under a <Suspense>
 * (useSearchParams bails out of prerendering). Server snapshot false → no hydration mismatch.
 */
export function useDemoMode(): boolean {
  const q = useSearchParams().get("demo");
  const stored = useSyncExternalStore(subscribeDemoMode, readDemoMode, () => false);

  useEffect(() => {
    if (q === "1") setDemoMode(true);
    else if (q === "0") setDemoMode(false);
  }, [q]);

  if (q === "0") return false;
  return q === "1" || stored;
}
