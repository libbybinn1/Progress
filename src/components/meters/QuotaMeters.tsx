"use client";

// src/components/meters/QuotaMeters.tsx — one usage meter per template quota type.
// Shared by provider screens and the client portal. NEVER shows price or hourly rate
// (safe for audience="client").

import { useMemo, type ReactNode } from "react";
import { Clock, UserRound, Video } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { selectQuotaSummary, type QuotaSummary } from "@/store/selectors";

export interface QuotaMetersProps {
  contractId: string;
  audience: "provider" | "client";
  compact?: boolean;
  /**
   * "cards" (default): one meter card per quota. "bars": calm rows — label · "נשארו X" · thin bar —
   * meant to sit inside ONE parent card (the client portal). `compact` is ignored for "bars".
   */
  variant?: "cards" | "bars";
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

/** Hours with one decimal, meetings as integers (fractional only if ever needed). */
function fmt(n: number, unit: QuotaSummary["unit"]): string {
  if (unit === "hour") return n.toFixed(1);
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function unitLabel(unit: QuotaSummary["unit"]): string {
  return unit === "hour" ? "שעות" : "פגישות";
}

const ICON: Record<QuotaSummary["key"], typeof Clock> = { in_person: UserRound, video: Video, consult_hours: Clock };

const ICON_TILE: Record<Level, string> = {
  ok: "bg-indigo-50 text-indigo-600",
  warn: "bg-amber-50 text-amber-600",
  high: "bg-rose-50 text-rose-600",
  maxed: "bg-rose-100 text-rose-700",
  unset: "bg-slate-100 text-slate-400",
};

const PCT_PILL: Record<Level, string> = {
  ok: "bg-indigo-50 text-indigo-700",
  warn: "bg-amber-50 text-amber-700",
  high: "bg-rose-50 text-rose-700",
  maxed: "bg-rose-100 text-rose-700",
  unset: "bg-slate-100 text-slate-500",
};

function Meter({ q, audience, compact }: { q: QuotaSummary; audience: QuotaMetersProps["audience"]; compact: boolean }) {
  // DECISION: a total of 0 with usage counts as 100%; 0/0 as 0%.
  const percent = q.total === null ? null : q.total > 0 ? (q.percent ?? 0) : q.used > 0 ? 100 : 0;
  const level = levelOf(percent, q.total);
  const width = percent === null ? 0 : Math.min(100, Math.max(0, percent));
  const unit = unitLabel(q.unit);
  const over = q.remaining !== null && q.remaining < 0 ? -q.remaining : 0;
  const Icon = ICON[q.key] ?? Clock;

  return (
    <div
      className={cn(
        "relative overflow-hidden border bg-white transition-colors duration-500",
        compact ? "rounded-xl p-3.5" : "rounded-2xl p-4 shadow-sm sm:p-5",
        level === "maxed"
          ? "border-rose-300 bg-rose-50/60"
          : level === "high"
            ? "border-rose-200"
            : level === "warn"
              ? "border-amber-200"
              : level === "unset"
                ? "border-dashed border-slate-300"
                : "border-slate-200",
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className={cn("flex min-w-0 items-center gap-2", !compact && "contents")}>
          <span
            className={cn(
              "grid shrink-0 place-items-center",
              compact ? "size-6 rounded-lg" : "size-9 rounded-xl",
              ICON_TILE[level],
            )}
            aria-hidden
          >
            <Icon className={compact ? "size-3.5" : "size-4.5"} />
          </span>
          {compact && <span className="truncate text-xs font-semibold text-slate-700">{q.labelHe}</span>}
        </span>
        {level === "maxed" ? (
          <span className="shrink-0 rounded-full bg-rose-600 px-2 py-0.5 text-[11px] font-bold text-white">מוצה</span>
        ) : percent !== null ? (
          <span
            className={cn(
              "shrink-0 rounded-full font-bold tabular-nums",
              compact ? "px-1.5 py-px text-[11px]" : "px-2.5 py-0.5 text-xs",
              PCT_PILL[level],
            )}
          >
            {Math.floor(percent)}%
          </span>
        ) : null}
      </div>
      {/* Full-size meters: the label gets its own line so it never truncates in a ~640px half-screen. */}
      {!compact && <div className="mt-3 text-sm font-semibold text-slate-700">{q.labelHe}</div>}

      {q.total === null ? (
        <div className={cn("text-slate-500", compact ? "mt-2 text-xs" : "mt-1 text-sm")}>
          לא הוגדר
          {/* DECISION: the "fill it in" nudge is for the provider only. */}
          {audience === "provider" && !compact && <span className="ms-1 text-amber-700">· יש להשלים בחוזה</span>}
        </div>
      ) : (
        <>
          <div className={cn("flex flex-wrap items-baseline gap-x-1.5 text-slate-900", compact ? "mt-2" : "mt-1.5")}>
            <span className={cn("font-extrabold leading-none tracking-tight tabular-nums", compact ? "text-2xl" : "text-4xl")}>
              {fmt(q.used, q.unit)}
            </span>
            <span className={cn("text-slate-500 tabular-nums", compact ? "text-xs" : "text-sm")}>
              / {fmt(q.total, q.unit)} {unit}
            </span>
          </div>
          <div
            className={cn("w-full overflow-hidden rounded-full bg-slate-100", compact ? "mt-2.5 h-2" : "mt-4 h-3")}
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
          <div className={cn("text-slate-600", compact ? "mt-2 text-[11px]" : "mt-3 text-xs")}>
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

/** One calm row: label and "נשארו X" on one line, a thin bar under it. No icons, no chips. */
function BarRow({ q }: { q: QuotaSummary }) {
  const percent = q.total === null ? null : q.total > 0 ? (q.percent ?? 0) : q.used > 0 ? 100 : 0;
  const level = levelOf(percent, q.total);
  // DECISION: the bar shows what is LEFT (like a fuel gauge), matching the "נשארו X" label beside it.
  const width = percent === null ? 0 : 100 - Math.min(100, Math.max(0, percent));
  const unit = unitLabel(q.unit);
  const over = q.remaining !== null && q.remaining < 0 ? -q.remaining : 0;
  // DECISION: calm by default — indigo until 90%, amber at 90%+, rose only when maxed / over.
  const bar = level === "maxed" ? "bg-rose-500" : level === "high" ? "bg-amber-500" : "bg-indigo-500";

  let right: ReactNode;
  if (q.total === null) right = <span className="text-slate-400">לא הוגדר</span>;
  else if (over > 0)
    right = (
      <span className="font-semibold text-rose-700">
        חריגה של {fmt(over, q.unit)} {unit}
      </span>
    );
  else if (level === "maxed") right = <span className="font-semibold text-rose-700">נוצלה במלואה</span>;
  else
    right = (
      <span className="text-slate-600">
        נשארו <span className="font-bold tabular-nums text-slate-900">{fmt(q.remaining ?? 0, q.unit)}</span>
        <span className="text-slate-400"> מתוך {fmt(q.total, q.unit)}</span>
      </span>
    );

  return (
    <li>
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="font-medium text-slate-800">{q.labelHe}</span>
        <span className="shrink-0 tabular-nums">{right}</span>
      </div>
      <div
        className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-label={`${q.labelHe} — נשאר`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(width)}
      >
        <div
          className={cn("h-full rounded-full transition-[width,background-color] duration-700 ease-out", bar)}
          style={{ width: `${width}%` }}
        />
      </div>
    </li>
  );
}

export function QuotaMeters({ contractId, audience, compact = false, variant = "cards" }: QuotaMetersProps) {
  // DECISION: `useShallow(selectQuotaSummary)` would loop forever — every row is a fresh object, and
  // shallow compares array items by identity. Select a primitive (JSON) snapshot instead and parse it.
  const json = useAppStore((s) => JSON.stringify(selectQuotaSummary(s, contractId)));
  const summary = useMemo(() => JSON.parse(json) as QuotaSummary[], [json]);

  if (summary.length === 0) {
    return <p className="text-sm text-muted-foreground">לא הוגדרו סוגי מכסות.</p>;
  }

  if (variant === "bars") {
    return (
      <ul className="space-y-4">
        {summary.map((q) => (
          <BarRow key={q.key} q={q} />
        ))}
      </ul>
    );
  }

  return (
    // DECISION: container queries, not viewport breakpoints — the portal runs in a ~640px half-screen
    // and the compact variant sits inside narrow dashboard cards.
    <div className="@container">
      <div className={cn("grid grid-cols-1", compact ? "gap-2 @sm:grid-cols-3" : "gap-3 @lg:grid-cols-3 sm:gap-4")}>
        {summary.map((q) => (
          <Meter key={q.key} q={q} audience={audience} compact={compact} />
        ))}
      </div>
    </div>
  );
}
