// src/lib/reminders/actions.ts — max-reached / add-on store actions (C2).
// Non-React: uses useAppStore.getState(), so it works from toasts and modals alike.

import { contracts as seedContracts } from '@/data/mockData';
import { useAppStore } from '@/store/useAppStore';
import { selectStagesForContract } from '@/store/selectors';
import type { Contract, QuotaKey } from '@/types';

type Quotas = Contract['quotas'];

const BASELINE_KEY = 'scopeguard-package-baseline';

function readBaselines(): Record<string, Quotas> {
  try {
    const raw = typeof window === 'undefined' ? null : window.localStorage.getItem(BASELINE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, Quotas>) : {};
  } catch {
    return {};
  }
}

function writeBaselines(b: Record<string, Quotas>): void {
  try {
    if (typeof window !== 'undefined') window.localStorage.setItem(BASELINE_KEY, JSON.stringify(b));
  } catch {
    // ignore
  }
}

/**
 * Remember a contract's quotas the first time we see it (called by ReminderWatcher after hydration).
 * A null baseline entry is filled in later once the provider completes the missing field.
 */
export function rememberPackageBaseline(contract: Contract): void {
  if (seedContracts.some((c) => c.id === contract.id)) return; // seed is the baseline
  const all = readBaselines();
  const prev = all[contract.id];
  const next: Quotas = { ...contract.quotas };
  if (prev) {
    for (const k of Object.keys(prev) as QuotaKey[]) if (prev[k] !== null) next[k] = prev[k];
  }
  if (!prev || JSON.stringify(prev) !== JSON.stringify(next)) {
    all[contract.id] = next;
    writeBaselines(all);
  }
}

/**
 * The original package size per quota.
 * DECISION: seed contracts → the seed quotas from mockData; any other contract → the quotas
 * first seen after hydration (localStorage `scopeguard-package-baseline`); fallback → current quotas.
 * Approved swaps never change contract.quotas (they live in selectors), so they don't skew this.
 */
export function getPackageSize(contract: Contract): Quotas {
  const seeded = seedContracts.find((c) => c.id === contract.id);
  const base = seeded?.quotas ?? readBaselines()[contract.id];
  const out: Quotas = { ...contract.quotas };
  for (const k of Object.keys(out) as QuotaKey[]) {
    const b = base?.[k];
    out[k] = b === null || b === undefined ? contract.quotas[k] : b;
  }
  return out;
}

/** Renew (INTERFACES DECISION): add the original package size to every non-null quota. */
export function renewPackage(contractId: string): boolean {
  const { contracts, updateContract } = useAppStore.getState();
  const c = contracts.find((x) => x.id === contractId);
  if (!c) return false;
  const size = getPackageSize(c);
  const quotas: Quotas = { ...c.quotas };
  for (const k of Object.keys(quotas) as QuotaKey[]) {
    const cur = quotas[k];
    const add = size[k];
    if (cur !== null && add !== null) quotas[k] = cur + add;
  }
  updateContract(contractId, { quotas });
  return true;
}

/** End the engagement: mark every non-completed stage as completed. */
export function endEngagement(contractId: string): void {
  const state = useAppStore.getState();
  for (const st of selectStagesForContract(state, contractId)) {
    if (st.status !== 'completed') state.setStageStatus(st.id, 'completed');
  }
}

/** Staged add-on (CLAUDE.md §2): fixed proposal. */
export const ADD_ON = { hours: 3, price: 1500, quota: 'consult_hours' as QuotaKey };

/**
 * Approve the add-on: +3 consult_hours (a null quota becomes 3).
 * DECISION: the contract price is left unchanged, as the brief specifies the quota only.
 */
export function approveAddOn(contractId: string): boolean {
  const { contracts, updateContract } = useAppStore.getState();
  const c = contracts.find((x) => x.id === contractId);
  if (!c) return false;
  updateContract(contractId, {
    quotas: { ...c.quotas, [ADD_ON.quota]: (c.quotas[ADD_ON.quota] ?? 0) + ADD_ON.hours },
  });
  return true;
}
