"use client";
// src/components/dashboard/KpiCards.tsx — the four KPI cards on /provider.
// Provider-only: shows the real hourly rate. Never render this under /portal.

import type { ReactNode } from "react";
import { Lock, TriangleAlert, Users, Wallet } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { selectOpenBlockingTasks, selectRealHourlyRate, selectUsed } from "@/store/selectors";
import { formatILS } from "@/lib/format";
import { cn } from "@/lib/utils";
import { isContractActive } from "./dashboardHelpers";

function KpiCard({
  label,
  icon,
  value,
  hint,
  tone = "default",
}: {
  label: ReactNode;
  icon: ReactNode;
  value: ReactNode;
  hint?: ReactNode;
  tone?: "default" | "warning";
}) {
  return (
    <div
      className={cn(
        "rounded-xl border bg-card p-5 shadow-sm",
        tone === "warning" ? "border-warning-border bg-warning/40" : "border-slate-200",
      )}
    >
      <div
        className={cn(
          "mb-2 flex items-center justify-between gap-2 text-xs font-semibold",
          tone === "warning" ? "text-warning-foreground" : "text-slate-500",
        )}
      >
        <span className="flex items-center gap-1">{label}</span>
        {icon}
      </div>
      <div
        className={cn(
          "text-2xl font-extrabold",
          tone === "warning" ? "text-warning-foreground" : "text-slate-900",
        )}
      >
        {value}
      </div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

export function KpiCards() {
  const activeClients = useAppStore(
    (s) => new Set(s.contracts.filter((c) => isContractActive(s, c.id)).map((c) => c.clientId)).size,
  );
  const contractCount = useAppStore((s) => s.contracts.length);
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
  const openBlockers = useAppStore((s) => selectOpenBlockingTasks(s).length);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <KpiCard
        label="לקוחות פעילים"
        icon={<Users className="size-4 text-primary" aria-hidden />}
        value={activeClients}
        hint={`${contractCount} חוזים במערכת`}
      />
      <KpiCard
        label="שווי חוזים כולל"
        icon={<Wallet className="size-4 text-primary" aria-hidden />}
        value={formatILS(totalValue)}
        hint="סך מחירי החבילות"
      />
      <KpiCard
        label={
          <>
            שכר שעתי אמיתי ממוצע
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
              🔒 פרטי
            </span>
          </>
        }
        icon={<Lock className="size-4 text-emerald-600" aria-hidden />}
        value={
          avgRate === null ? (
            "—"
          ) : (
            <>
              {formatILS(avgRate)} <span className="text-sm font-normal text-slate-500">/ שעה</span>
            </>
          )
        }
        hint={
          avgRate === null
            ? "טרם נרשמו שעות ייעוץ"
            : `מחושב לפי ${Math.round(totalHours * 10) / 10} שעות בפועל`
        }
      />
      <KpiCard
        label="משימות חוסמות פתוחות"
        icon={<TriangleAlert className="size-4" aria-hidden />}
        value={openBlockers}
        hint={openBlockers ? "ממתינות לפעולת הלקוח" : "אין עיכובים מצד לקוחות"}
        tone={openBlockers ? "warning" : "default"}
      />
    </div>
  );
}
