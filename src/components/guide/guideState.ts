// src/components/guide/guideState.ts — tiny localStorage-backed UI state for the demo guide.
// Per-viewer conveniences only (open/closed, "template visited"); the demo data lives in the Zustand store.

import { useSyncExternalStore } from "react";

const OPEN_KEY = "scopeguard-guide-open"; // "1" | "0"; absent = never chosen
const VISITED_KEY = "scopeguard-guide-visited"; // JSON string[] of step ids
const EVENT = "scopeguard-guide";

const listeners = new Set<() => void>();
function emit() {
  for (const l of listeners) l();
}
function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === OPEN_KEY || e.key === VISITED_KEY) cb();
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

/** "1" / "0" / null (never chosen). Server snapshot: null. */
export function useGuideOpenPref(): string | null {
  return useSyncExternalStore(subscribe, () => read(OPEN_KEY), () => null);
}
export function setGuideOpen(open: boolean) {
  write(OPEN_KEY, open ? "1" : "0");
}
/** Ask the guide (wherever it is mounted) to open and scroll into view. */
export function openGuide() {
  setGuideOpen(true);
  window.dispatchEvent(new Event("scopeguard-guide-focus"));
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
