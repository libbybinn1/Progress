"use client";

// Tab 3 — usage & reminders: meters first, then reminder rules (spec p.10),
// then two collapsed rows: usage history and a quota-swap request.
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/store/useAppStore";
import { formatDateHe } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { QuotaKey } from "@/types";
import { QuotaMeters } from "@/components/meters/QuotaMeters";
import { SwapApprovals } from "@/components/swap/SwapApprovals";
import { SwapRequestForm } from "@/components/swap/SwapRequestForm";
import { formatAmount, QUOTA_LABEL_FALLBACK } from "./labels";
import { ReminderRulesEditor } from "./ReminderRulesEditor";

function useQuotaMeta() {
  const quotaTypes = useAppStore((s) => s.serviceTemplate.quotaTypes);
  return (key: QuotaKey) => {
    const qt = quotaTypes.find((q) => q.key === key);
    return { label: qt?.labelHe ?? QUOTA_LABEL_FALLBACK[key], unit: qt?.unit ?? (key === "consult_hours" ? "hour" : "meeting") } as const;
  };
}

function UsageLog({ contractId }: { contractId: string }) {
  const events = useAppStore(
    useShallow((s) =>
      s.usageEvents.filter((e) => e.contractId === contractId).sort((a, b) => b.at.localeCompare(a.at)),
    ),
  );
  const meetings = useAppStore((s) => s.meetings);
  const plannedMeetings = useAppStore((s) => s.plannedMeetings);
  const quotaMeta = useQuotaMeta();

  const meetingLabel = (meetingId?: string) => {
    if (!meetingId) return "עבודה מחוץ לפגישה";
    const m = meetings.find((x) => x.id === meetingId);
    if (!m) return "פגישה";
    const pm = m.plannedMeetingId ? plannedMeetings.find((p) => p.id === m.plannedMeetingId) : undefined;
    return pm?.title ?? "פגישה";
  };

  if (events.length === 0) return <p className="py-2 text-sm text-muted-foreground">עדיין לא נרשם ניצול.</p>;

  return (
    <ul className="divide-y divide-slate-100">
      {events.map((e) => {
        const q = quotaMeta(e.quota);
        return (
          <li key={e.id} className="flex items-baseline gap-3 py-2 text-sm">
            <span className="w-20 shrink-0 text-xs text-muted-foreground tabular-nums">{formatDateHe(e.at)}</span>
            <span className="min-w-0 flex-1 truncate text-slate-700">{meetingLabel(e.meetingId)}</span>
            <span className="shrink-0 text-slate-900">
              <span className="font-medium">{formatAmount(e.amount, q.unit)}</span>
              <span className="text-xs text-muted-foreground"> · {q.label}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** A collapsed row that expands in place. */
function Disclosure({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-start hover:bg-slate-50/80 focus-visible:bg-slate-50 focus-visible:outline-none sm:px-5"
      >
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-slate-900">{title}</span>
          {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
        </span>
        <ChevronDown className={cn("size-4 shrink-0 text-slate-400 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && <div className="px-4 pb-4 sm:px-5">{children}</div>}
    </div>
  );
}

export function UsageTab({ contractId }: { contractId: string }) {
  return (
    <div className="space-y-6">
      <QuotaMeters contractId={contractId} audience="provider" />

      <SwapApprovals contractId={contractId} side="provider" />

      <ReminderRulesEditor />

      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <Disclosure title="היסטוריית ניצול" hint="כל פגישה ושעת עבודה שנספרו בחבילה">
          <UsageLog contractId={contractId} />
        </Disclosure>
        <Disclosure title="בקשת החלפה בין מכסות" hint="נכנסת לתוקף רק אחרי אישור של שני הצדדים">
          <SwapRequestForm contractId={contractId} requestedBy="provider" bare />
        </Disclosure>
      </div>
    </div>
  );
}
