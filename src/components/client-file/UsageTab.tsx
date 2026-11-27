"use client";

// Tab 3 — usage & reminders: meters, reminder rules editor (spec p.10), usage log, swaps.
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/store/useAppStore";
import { formatDateHe } from "@/lib/format";
import type { QuotaKey } from "@/types";
import { QuotaMeters } from "@/components/meters/QuotaMeters";
import { SwapApprovals } from "@/components/swap/SwapApprovals";
import { SwapRequestForm } from "@/components/swap/SwapRequestForm";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
    return `${pm?.title ?? "פגישה"} (${formatDateHe(m.startedAt)})`;
  };

  if (events.length === 0) return <p className="text-sm text-muted-foreground">עדיין לא נרשם ניצול.</p>;

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs text-muted-foreground">
            <th className="py-2 pe-3 text-start font-medium">תאריך</th>
            <th className="py-2 pe-3 text-start font-medium">מכסה</th>
            <th className="py-2 pe-3 text-start font-medium">כמות</th>
            <th className="py-2 text-start font-medium">פגישה מקושרת</th>
          </tr>
        </thead>
        <tbody>
          {events.map((e) => {
            const q = quotaMeta(e.quota);
            return (
              <tr key={e.id} className="border-b border-slate-100 last:border-0">
                <td className="py-2 pe-3 whitespace-nowrap text-slate-700">{formatDateHe(e.at)}</td>
                <td className="py-2 pe-3 text-slate-700">{q.label}</td>
                <td className="py-2 pe-3 whitespace-nowrap font-medium text-slate-900">{formatAmount(e.amount, q.unit)}</td>
                <td className="py-2 text-slate-600">{meetingLabel(e.meetingId)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function UsageTab({ contractId }: { contractId: string }) {
  return (
    <div className="space-y-4">
      <QuotaMeters contractId={contractId} audience="provider" />

      <SwapApprovals contractId={contractId} side="provider" />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ReminderRulesEditor />

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="font-bold">יומן ניצול</CardTitle>
              <CardDescription>כל פגישה ושעת עבודה שנספרו בחבילה</CardDescription>
            </CardHeader>
            <CardContent>
              <UsageLog contractId={contractId} />
            </CardContent>
          </Card>
          <SwapRequestForm contractId={contractId} requestedBy="provider" />
        </div>
      </div>
    </div>
  );
}
