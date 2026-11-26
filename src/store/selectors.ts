// src/store/selectors.ts
// All derived values. Pure functions of (state, args) — never stored.
//
// Usage in components (Zustand v5 needs stable references for arrays/objects):
//   const stages = useAppStore(useShallow((s) => selectStagesForContract(s, contractId)));
//   const remaining = useAppStore((s) => selectRemaining(s, contractId, 'video'));   // primitives: no useShallow
// ⚠️ useShallow compares array ITEMS by identity: fine for filter()/sort() results (same entity objects),
// but a selector that builds NEW objects (e.g. selectQuotaSummary, .map(x => ({...}))) loops forever.
// For those: `const json = useAppStore(s => JSON.stringify(selectQuotaSummary(s, id)))` + `useMemo(() => JSON.parse(json), [json])`.

import type { AppData } from './useAppStore';
import type { QuotaKey, Stage, Task } from '@/types';

type S = AppData;

const QUOTA_KEYS: QuotaKey[] = ['in_person', 'video', 'consult_hours'];

// ---------- lookups ----------

export const selectClient = (s: S, clientId: string) => s.clients.find((c) => c.id === clientId);

export const selectClientByToken = (s: S, portalToken: string) =>
  s.clients.find((c) => c.portalToken === portalToken);

export const selectContractForClient = (s: S, clientId: string) =>
  s.contracts.find((c) => c.clientId === clientId);

export const selectContract = (s: S, contractId: string) => s.contracts.find((c) => c.id === contractId);

/** Stages of a contract, ordered. */
export const selectStagesForContract = (s: S, contractId: string): Stage[] =>
  s.stages.filter((st) => st.contractId === contractId).sort((a, b) => a.order - b.order);

export const selectPlannedMeetingsForStage = (s: S, stageId: string) =>
  s.plannedMeetings.filter((pm) => pm.stageId === stageId);

export const selectMeetingsForStage = (s: S, stageId: string) =>
  s.meetings.filter((m) => m.stageId === stageId).sort((a, b) => a.startedAt.localeCompare(b.startedAt));

/** The recorded meeting for a planned meeting (latest one if several). */
export const selectMeetingForPlanned = (s: S, plannedMeetingId: string) =>
  s.meetings.filter((m) => m.plannedMeetingId === plannedMeetingId).at(-1);

export const selectTasksForMeeting = (s: S, meetingId: string) =>
  s.tasks.filter((t) => t.meetingId === meetingId);

export const selectTasksForStage = (s: S, stageId: string, owner?: Task['owner']) =>
  s.tasks.filter((t) => t.stageId === stageId && (!owner || t.owner === owner));

/** Open blocking client tasks — dashboard "open blockers". Optionally for one contract. */
export const selectOpenBlockingTasks = (s: S, contractId?: string) =>
  s.tasks.filter(
    (t) =>
      t.owner === 'client' && t.isBlocking && t.status === 'todo' && (!contractId || t.contractId === contractId),
  );

export const selectPendingSwaps = (s: S, contractId: string) =>
  s.swapRequests.filter((sw) => sw.contractId === contractId && sw.status === 'pending');

// ---------- usage & quotas ----------

/** Sum of usage events for a quota. */
export const selectUsed = (s: S, contractId: string, quota: QuotaKey): number =>
  s.usageEvents
    .filter((e) => e.contractId === contractId && e.quota === quota)
    .reduce((sum, e) => sum + e.amount, 0);

/**
 * Net change to a quota from approved swaps: `to` gains `amount`, `from` loses `amount`.
 * DECISION: swaps are 1:1 in units (one in-person meeting → one video meeting).
 */
export const selectSwapDelta = (s: S, contractId: string, quota: QuotaKey): number =>
  s.swapRequests
    .filter((sw) => sw.contractId === contractId && sw.status === 'approved')
    .reduce((d, sw) => d + (sw.to === quota ? sw.amount : 0) - (sw.from === quota ? sw.amount : 0), 0);

/** Contract quota + approved swaps. `null` when the contract quota is missing. */
export const selectTotal = (s: S, contractId: string, quota: QuotaKey): number | null => {
  const base = selectContract(s, contractId)?.quotas[quota];
  if (base === null || base === undefined) return null;
  return base + selectSwapDelta(s, contractId, quota);
};

/** Remaining = contract quota − used + approved swaps. `null` when the quota is missing. */
export const selectRemaining = (s: S, contractId: string, quota: QuotaKey): number | null => {
  const total = selectTotal(s, contractId, quota);
  return total === null ? null : total - selectUsed(s, contractId, quota);
};

/** Used % (0–100+, may exceed 100). `null` when the quota is missing or zero. */
export const selectUsedPercent = (s: S, contractId: string, quota: QuotaKey): number | null => {
  const total = selectTotal(s, contractId, quota);
  if (!total) return null;
  return (selectUsed(s, contractId, quota) / total) * 100;
};

export interface QuotaSummary {
  key: QuotaKey;
  labelHe: string;
  unit: 'meeting' | 'hour';
  total: number | null;
  used: number;
  remaining: number | null;
  percent: number | null;
}

/** One row per template quota type — for meters. Builds NEW objects: do NOT wrap in useShallow (see top). */
export const selectQuotaSummary = (s: S, contractId: string): QuotaSummary[] =>
  s.serviceTemplate.quotaTypes.map((qt) => ({
    key: qt.key,
    labelHe: qt.labelHe,
    unit: qt.unit,
    total: selectTotal(s, contractId, qt.key),
    used: selectUsed(s, contractId, qt.key),
    remaining: selectRemaining(s, contractId, qt.key),
    percent: selectUsedPercent(s, contractId, qt.key),
  }));

/** Contract quota keys that are `null` (missing → highlight for the provider). */
export const selectMissingQuotaKeys = (s: S, contractId: string): QuotaKey[] => {
  const c = selectContract(s, contractId);
  return c ? QUOTA_KEYS.filter((k) => c.quotas[k] === null) : [];
};

// ---------- provider-only ----------

/**
 * Real hourly rate = price / total hours actually spent. **Provider screens only — never in /portal.**
 * DECISION: "total hours" = sum of consult_hours usage events (meetings + off-meeting work).
 * Returns `null` until any hours are logged.
 */
export const selectRealHourlyRate = (s: S, contractId: string): number | null => {
  const c = selectContract(s, contractId);
  const hours = selectUsed(s, contractId, 'consult_hours');
  if (!c || hours <= 0) return null;
  return c.price / hours;
};
