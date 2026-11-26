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
  const warn = tone === "warning";
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl border bg-card p-4 shadow-sm transition-colors duration-500 sm:p-5",
        warn ? "border-amber-300 bg-amber-50 shadow-amber-100 ring-4 ring-amber-100/70" : "border-slate-200",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div
            className={cn(
              "flex flex-wrap items-center gap-1.5 text-xs font-semibold",
              warn ? "text-amber-800" : "text-slate-500",
            )}
          >
            {label}
          </div>
          <div
            className={cn(
              "mt-2 text-2xl font-extrabold leading-none tracking-tight tabular-nums sm:text-3xl",
              warn ? "text-amber-900" : "text-slate-900",
            )}
          >
            {value}
          </div>
        </div>
        <span
          className={cn(
            "hidden size-10 shrink-0 place-items-center rounded-xl sm:grid",
            warn ? "bg-amber-500 text-white shadow-md shadow-amber-200" : "bg-slate-50 ring-1 ring-slate-100",
          )}
        >
          {icon}
        </span>
      </div>
      {hint && <div className={cn("mt-3 text-xs", warn ? "font-medium text-amber-800" : "text-slate-500")}>{hint}</div>}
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
    <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <KpiCard
        label="לקוחות פעילים"
        icon={<Users className="size-5 text-primary" aria-hidden />}
        value={activeClients}
        hint={`${contractCount} חוזים במערכת`}
      />
      <KpiCard
        label="שווי חוזים כולל"
        icon={<Wallet className="size-5 text-primary" aria-hidden />}
        value={formatILS(totalValue)}
        hint="סך מחירי החבילות"
      />
      <KpiCard
        label={
          <>
            שכר שעתי אמיתי ממוצע
            <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
              🔒 פרטי
            </span>
          </>
        }
        icon={<Lock className="size-5 text-emerald-600" aria-hidden />}
        value={
          avgRate === null ? (
            "—"
          ) : (
            <>
              {formatILS(avgRate)} <span className="text-sm font-medium tracking-normal text-slate-500">/ שעה</span>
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
        icon={<TriangleAlert className={cn("size-5", openBlockers ? "text-white" : "text-slate-400")} aria-hidden />}
        value={openBlockers}
        hint={openBlockers ? "ממתינות לפעולת הלקוח" : "אין עיכובים מצד לקוחות"}
        tone={openBlockers ? "warning" : "default"}
      />
    </div>
  );
}
