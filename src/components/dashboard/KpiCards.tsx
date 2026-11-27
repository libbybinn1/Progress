"use client";
// src/components/dashboard/KpiCards.tsx — one quiet row of inline stats on /provider (no cards).
// Provider-only: shows the real hourly rate. Never render this under /portal.

import type { ReactNode } from "react";
import { Lock } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { selectRealHourlyRate, selectUsed } from "@/store/selectors";
import { formatILS } from "@/lib/format";
import { isContractActive } from "./dashboardHelpers";

function Stat({ value, label, title }: { value: ReactNode; label: ReactNode; title?: string }) {
  return (
    // Label first in the DOM (dt → dd) but shown under the number.
    <div className="flex min-w-0 flex-col-reverse" title={title}>
      <dt className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">{label}</dt>
      <dd className="text-2xl font-bold leading-tight tracking-tight text-slate-900 tabular-nums">{value}</dd>
    </div>
  );
}

export function KpiCards() {
  const activeClients = useAppStore(
    (s) => new Set(s.contracts.filter((c) => isContractActive(s, c.id)).map((c) => c.clientId)).size,
  );
  const totalValue = useAppStore((s) => s.contracts.reduce((sum, c) => sum + c.price, 0));
  // DECISION: average = mean of per-contract real hourly rates (contracts with no hours logged are skipped).
  const avgRate = useAppStore((s) => {
    const rates = s.contracts
      .map((c) => selectRealHourlyRate(s, c.id))
      .filter((r): r is number => r !== null);
    return rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : null;
  });
  const totalHours = useAppStore((s) =>
    s.contracts.reduce((sum, c) => sum + selectUsed(s, c.id, "consult_hours"), 0),
  );

  return (
    <dl className="mb-8 flex flex-wrap gap-x-12 gap-y-4">
      <Stat value={activeClients} label="לקוחות פעילים" />
      <Stat value={formatILS(totalValue)} label="שווי חוזים כולל" />
      <Stat
        value={
          avgRate === null ? (
            "—"
          ) : (
            <>
              {formatILS(avgRate)} <span className="text-sm font-medium tracking-normal text-slate-400">/ שעה</span>
            </>
          )
        }
        title={
          avgRate === null ? "טרם נרשמו שעות ייעוץ" : `מחושב לפי ${Math.round(totalHours * 10) / 10} שעות בפועל`
        }
        label={
          <>
            שכר שעתי אמיתי
            <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-400">
              <Lock className="size-3" aria-hidden />
              פרטי
            </span>
          </>
        }
      />
    </dl>
  );
}
