// src/lib/reminders/state.ts — which reminders have already fired (C2).
// Stored in localStorage so a reload (or the other tab rehydrating) does not re-toast.
// Keyed per audience + contract + rule, so the provider tab and the client tab fire independently.
//
// DECISION: a rule re-arms as soon as it is no longer triggered (e.g. after Renew or the demo
// reset), via `rearmInactive`. Rule ids for synthetic triggers use the prefix `max:` (max reached).

export type Audience = 'provider' | 'client';

export const FIRED_KEY = 'scopeguard-reminders-fired';

const key = (audience: Audience, contractId: string, ruleId: string) => `${audience}|${contractId}|${ruleId}`;

function read(): Set<string> {
  try {
    if (typeof window === 'undefined') return new Set();
    const raw = window.localStorage.getItem(FIRED_KEY);
    const arr: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

function write(set: Set<string>): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(FIRED_KEY, JSON.stringify([...set]));
  } catch {
    // storage blocked / full — reminders may repeat, never crash
  }
}

export function hasFired(audience: Audience, contractId: string, ruleId: string): boolean {
  return read().has(key(audience, contractId, ruleId));
}

export function markFired(audience: Audience, contractId: string, ruleId: string): void {
  const set = read();
  set.add(key(audience, contractId, ruleId));
  write(set);
}

/** Forget fired reminders of this audience + contract whose rule id is not in `activeRuleIds`. */
export function rearmInactive(audience: Audience, contractId: string, activeRuleIds: Iterable<string>): void {
  const active = new Set([...activeRuleIds].map((id) => key(audience, contractId, id)));
  const prefix = `${audience}|${contractId}|`;
  const set = read();
  let changed = false;
  for (const k of set) {
    if (k.startsWith(prefix) && !active.has(k)) {
      set.delete(k);
      changed = true;
    }
  }
  if (changed) write(set);
}

/** Clear every fired reminder (demo control panel reset). */
export function resetFiredReminders(): void {
  try {
    if (typeof window !== 'undefined') window.localStorage.removeItem(FIRED_KEY);
  } catch {
    // ignore
  }
}
