"use client";

// src/components/meters/QuotaMeters.tsx — one usage meter per template quota type.
// Shared by provider screens and the client portal. NEVER shows price or hourly rate
// (safe for audience="client").

import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { selectQuotaSummary, type QuotaSummary } from "@/store/selectors";

export interface QuotaMetersProps {
  contractId: string;
  audience: "provider" | "client";
  compact?: boolean;
}

type Level = "ok" | "warn" | "high" | "maxed" | "unset";

function levelOf(percent: number | null, total: number | null): Level {
  if (total === null) return "unset";
  if (percent === null) return "ok";
  if (percent >= 100) return "maxed";
  if (percent >= 90) return "high";
  if (percent >= 70) return "warn";
  return "ok";
}

const BAR: Record<Level, string> = {
  ok: "bg-indigo-600",
  warn: "bg-amber-500",
  high: "bg-rose-500",
  maxed: "bg-rose-600",
  unset: "bg-slate-300",
};

const PCT_TEXT: Record<Level, string> = {
  ok: "text-indigo-700",
  warn: "text-amber-700",
  high: "text-rose-700",
  maxed: "text-rose-700",
  unset: "text-slate-500",
};

/** Hours with one decimal, meetings as integers (fractional only if ever needed). */
function fmt(n: number, unit: QuotaSummary["unit"]): string {
  if (unit === "hour") return n.toFixed(1);
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function unitLabel(unit: QuotaSummary["unit"]): string {
  return unit === "hour" ? "שעות" : "פגישות";
}

function Meter({ q, audience, compact }: { q: QuotaSummary; audience: QuotaMetersProps["audience"]; compact: boolean }) {
  // DECISION: a total of 0 with usage counts as 100%; 0/0 as 0%.
  const percent = q.total === null ? null : q.total > 0 ? (q.percent ?? 0) : q.used > 0 ? 100 : 0;
  const level = levelOf(percent, q.total);
  const width = percent === null ? 0 : Math.min(100, Math.max(0, percent));
  const unit = unitLabel(q.unit);
  const over = q.remaining !== null && q.remaining < 0 ? -q.remaining : 0;

  return (
    <div
      className={cn(
        "rounded-xl border bg-white",
        compact ? "p-2.5" : "p-4",
        level === "maxed" ? "border-rose-200 bg-rose-50/40" : level === "unset" ? "border-dashed border-slate-300" : "border-slate-200",
      )}
    >
      <div className="flex items-baseline justify-between gap-2">
        <span className={cn("font-semibold text-slate-800", compact ? "text-xs" : "text-sm")}>{q.labelHe}</span>
        {level === "maxed" ? (
          <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700">מוצה</span>
        ) : percent !== null ? (
          <span className={cn("shrink-0 text-xs font-bold tabular-nums", PCT_TEXT[level])}>{Math.floor(percent)}%</span>
        ) : null}
      </div>

      {q.total === null ? (
        <div className={cn("text-slate-500", compact ? "mt-1 text-xs" : "mt-2 text-sm")}>
          לא הוגדר
          {/* DECISION: the "fill it in" nudge is for the provider only. */}
          {audience === "provider" && !compact && <span className="ms-1 text-amber-700">· יש להשלים בחוזה</span>}
        </div>
      ) : (
        <>
          <div className={cn("flex items-baseline gap-1 text-slate-900", compact ? "mt-1" : "mt-2")}>
            <span className={cn("font-extrabold tabular-nums", compact ? "text-base" : "text-2xl")}>{fmt(q.used, q.unit)}</span>
            <span className={cn("text-slate-500 tabular-nums", compact ? "text-xs" : "text-sm")}>
              / {fmt(q.total, q.unit)} {unit}
            </span>
          </div>
          <div
            className={cn("w-full overflow-hidden rounded-full bg-slate-100", compact ? "mt-1.5 h-1.5" : "mt-3 h-2.5")}
            role="progressbar"
            aria-label={q.labelHe}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(width)}
          >
            {/* Block child in RTL starts at the right edge; width animates as usage rises. */}
            <div
              className={cn("h-full rounded-full transition-[width,background-color] duration-700 ease-out", BAR[level])}
              style={{ width: `${width}%` }}
            />
          </div>
          <div className={cn("text-slate-600", compact ? "mt-1 text-[11px]" : "mt-2 text-xs")}>
            {over > 0 ? (
              <span className="font-semibold text-rose-700">
                חריגה של {fmt(over, q.unit)} {unit}
              </span>
            ) : (
              <>
                נותרו <span className="font-bold tabular-nums text-slate-800">{fmt(q.remaining ?? 0, q.unit)}</span> {unit}
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function QuotaMeters({ contractId, audience, compact = false }: QuotaMetersProps) {
  // DECISION: `useShallow(selectQuotaSummary)` would loop forever — every row is a fresh object, and
  // shallow compares array items by identity. Select a primitive (JSON) snapshot instead and parse it.
  const json = useAppStore((s) => JSON.stringify(selectQuotaSummary(s, contractId)));
  const summary = useMemo(() => JSON.parse(json) as QuotaSummary[], [json]);

  if (summary.length === 0) {
    return <p className="text-sm text-muted-foreground">לא הוגדרו סוגי מכסות.</p>;
  }

  return (
    // DECISION: container queries, not viewport breakpoints — the portal runs in a ~640px half-screen
    // and the compact variant sits inside narrow dashboard cards.
    <div className="@container">
      <div className={cn("grid grid-cols-1", compact ? "gap-2 @sm:grid-cols-3" : "gap-3 @md:grid-cols-3")}>
        {summary.map((q) => (
          <Meter key={q.key} q={q} audience={audience} compact={compact} />
        ))}
      </div>
    </div>
  );
}
