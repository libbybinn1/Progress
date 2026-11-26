// src/lib/reminders/engine.ts — pure reminder evaluation (C2).
// Rules (STATUS.md DECISION):
//   kind 'percent' → fires when used % >= threshold
//   kind 'count'   → fires when remaining units <= threshold
// Quotas that are null (missing in the contract) never fire.

import type { AppData } from '@/store/useAppStore';
import { selectRemaining, selectTotal, selectUsedPercent } from '@/store/selectors';
import type { QuotaKey, ReminderRule } from '@/types';

export interface TriggeredReminder {
  rule: ReminderRule;
  quota: QuotaKey;
  /** Used %, or null when the total is 0. */
  percent: number | null;
  remaining: number;
}

// Usage hours are fractional (durationMinutes / 60) — tolerate float noise at the threshold.
const EPS = 1e-9;

/** All reminder rules currently triggered for a contract. */
export function evaluateReminders(state: AppData, contractId: string): TriggeredReminder[] {
  const out: TriggeredReminder[] = [];
  for (const rule of state.reminderRules) {
    const total = selectTotal(state, contractId, rule.quota);
    const remaining = selectRemaining(state, contractId, rule.quota);
    if (total === null || remaining === null) continue;
    const percent = selectUsedPercent(state, contractId, rule.quota);
    const fires =
      rule.kind === 'percent'
        ? percent !== null && percent >= rule.threshold - EPS
        : remaining <= rule.threshold + EPS;
    if (fires) out.push({ rule, quota: rule.quota, percent, remaining });
  }
  return out;
}

/** Quotas at or above 100% (the "max reached" email). Skips null / zero quotas. */
export function selectMaxedQuotas(state: AppData, contractId: string): QuotaKey[] {
  return state.serviceTemplate.quotaTypes
    .map((qt) => qt.key)
    .filter((k) => {
      const p = selectUsedPercent(state, contractId, k);
      return p !== null && p >= 100 - EPS;
    });
}
