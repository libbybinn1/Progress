// src/components/guide/guideState.ts — tiny localStorage-backed UI state for the demo guide.
// Per-viewer conveniences only ("template visited"; the dialog open flag is in memory); the demo data lives in the Zustand store.

import { useSyncExternalStore } from "react";
import { setDemoMode } from "@/components/demo/demoMode";

const VISITED_KEY = "scopeguard-guide-visited"; // JSON string[] of step ids
const EVENT = "scopeguard-guide";

const listeners = new Set<() => void>();
function emit() {
  for (const l of listeners) l();
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === VISITED_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(EVENT, cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(EVENT, cb);
  };
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* storage blocked — the guide still works for this page view */
  }
  emit();
}

// The step-list dialog's open state is in memory only (a reload must not reopen it).
let guideOpen = false;
/** "1" while the step-list dialog is open. Server snapshot: null. */
export function useGuideOpenPref(): string | null {
  return useSyncExternalStore(subscribe, () => (guideOpen ? "1" : null), () => null);
}
export function setGuideOpen(open: boolean) {
  guideOpen = open;
  emit();
}
/** Turn demo mode on and open the guide's full step list (the guide renders only in demo mode). */
export function openGuide() {
  setDemoMode(true);
  setGuideOpen(true);
}

/** Visited step ids, as a JSON string (stable primitive for useSyncExternalStore). */
export function useVisitedJson(): string {
  return useSyncExternalStore(subscribe, () => read(VISITED_KEY) ?? "[]", () => "[]");
}
export function markVisited(stepId: string) {
  let arr: string[] = [];
  try {
    const parsed: unknown = JSON.parse(read(VISITED_KEY) ?? "[]");
    if (Array.isArray(parsed)) arr = parsed.filter((x): x is string => typeof x === "string");
  } catch {
    /* ignore */
  }
  if (arr.includes(stepId)) return;
  write(VISITED_KEY, JSON.stringify([...arr, stepId]));
}
export function clearVisited() {
  write(VISITED_KEY, null);
}
