// src/components/demo/usageTargets.ts — compute the usage events that push quotas to a target %.
import type { AppData } from "@/store/useAppStore";
import { selectTotal, selectUsed } from "@/store/selectors";
import type { QuotaKey, UsageEvent } from "@/types";

/**
 * Usage events that bring each listed (non-null) quota of `contractId` to exactly `percent` of
 * `selectTotal`. Never goes down: a quota already at or above the target is skipped.
 */
export function usageEventsToPercent(
  s: AppData,
  contractId: string,
  quotas: QuotaKey[],
  percent: number,
): Omit<UsageEvent, "id" | "at">[] {
  const events: Omit<UsageEvent, "id" | "at">[] = [];
  for (const quota of quotas) {
    const total = selectTotal(s, contractId, quota);
    if (total === null || total <= 0) continue;
    const used = selectUsed(s, contractId, quota);
    const target = (total * percent) / 100;
    let amount = target - used;
    if (amount <= 1e-9) continue;
    // Guard against float round-off leaving the sum a hair below the target (e.g. 99.9999%),
    // which would keep a ">= 100%" reminder from firing.
    if ((used + amount) / total < percent / 100) amount += 1e-9;
    events.push({ contractId, quota, amount });
  }
  return events;
}
