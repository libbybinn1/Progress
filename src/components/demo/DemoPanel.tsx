"use client";
// src/components/demo/DemoPanel.tsx — hidden demo control panel (CLAUDE.md §6). Demo mode only (`?demo=1`,
// sticky); opened from the demo guide line under the header.

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ExternalLink, FlaskConical, Gauge, Mic, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { resetFiredReminders } from "@/lib/reminders/state";
import { isDemoFallbackOn, setDemoFallback } from "@/lib/demo/fallbackClient";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import type { QuotaKey } from "@/types";
import { selectNextPlannedMeetingId } from "@/components/dashboard/dashboardHelpers";
import { usageEventsToPercent } from "./usageTargets";
import { subscribeDemoMode } from "./demoMode";

// DECISION (integrator): the "89%" button puts consult_hours just under 90% (89.9% = 8.99 of 10 h) and
// leaves the meeting quotas alone. The ~60s live recording (min 1 min = +0.017 h) then crosses 90% on the
// hours meter → reminder r-1 (demo step 8) without hitting 100%. Pushing video to 89% instead would make
// the +1 video meeting jump straight past 100% (max reached).
const QUOTAS_89: QuotaKey[] = ["consult_hours"];
const PERCENT_89 = 89.9;
// DECISION (integrator): 100% applies to consult_hours only. Exhausting in_person would block the
// in_person → video swap in demo step 9 (the swap form needs remaining ≥ 1).
const QUOTAS_100: QuotaKey[] = ["consult_hours"];

/**
 * The demo control panel body, shown as a dropdown under the demo guide line (the one place for demo
 * controls). Closed by default on every page; the guide's "בקרת דמו" button opens it.
 */
export function DemoControls({ onClose }: { onClose: () => void }) {
  // Server snapshot false → no hydration mismatch.
  const storedFallback = useSyncExternalStore(subscribeDemoMode, isDemoFallbackOn, () => false);
  const [fallbackOverride, setFallbackOn] = useState<boolean | null>(null);
  const fallbackOn = fallbackOverride ?? storedFallback;

  // Objects built in a selector are new every time → useShallow would loop; compare by value via JSON.
  const contractsJson = useAppStore((s) =>
    JSON.stringify(
      s.contracts.map((c) => ({ id: c.id, name: s.clients.find((cl) => cl.id === c.clientId)?.name ?? c.id })),
    ),
  );
  const contracts = useMemo(() => JSON.parse(contractsJson) as { id: string; name: string }[], [contractsJson]);
  const [pickedId, setPickedId] = useState<string | null>(null);
  // Default to the first contract; fall back to it if the picked one disappears (e.g. after reset).
  const contractId = contracts.some((c) => c.id === pickedId) ? pickedId! : contracts[0]?.id;

  const portalToken = useAppStore((s) => {
    const c = s.contracts.find((ct) => ct.id === contractId);
    return s.clients.find((cl) => cl.id === c?.clientId)?.portalToken;
  });
  const nextPmId = useAppStore((s) => (contractId ? selectNextPlannedMeetingId(s, contractId) : undefined));

  const reset = () => {
    useAppStore.getState().resetStore();
    resetFiredReminders();
    setPickedId(null);
    toast.success("נתוני הדמו אופסו");
  };

  const jumpTo = (percent: number, quotas: QuotaKey[]) => {
    if (!contractId) return;
    const state = useAppStore.getState();
    const events = usageEventsToPercent(state, contractId, quotas, percent);
    if (events.length === 0) {
      toast.info(`הניצול כבר ב-${percent}% או מעל`);
      return;
    }
    state.addUsageEvents(events);
    toast.success(`הניצול הוקפץ ל-${percent}%`);
  };

  const toggleFallback = (on: boolean) => {
    setDemoFallback(on);
    setFallbackOn(on);
    toast(on ? "מצב גיבוי הופעל — תשובות שמורות" : "מצב גיבוי כובה — קריאות חיות");
  };

  const targetName = contracts.find((c) => c.id === contractId)?.name ?? "";

  return (
    <aside
      id="demo-controls"
      aria-label="לוח בקרת דמו"
      className="w-[calc(100vw-2rem)] max-w-xs overflow-hidden rounded-xl border border-slate-300 bg-white shadow-xl"
    >
      <div className="flex items-center justify-between gap-2 bg-slate-900 px-4 py-2 text-sm font-bold text-white">
        <span className="flex items-center gap-2">
          <FlaskConical className="size-4" aria-hidden />
          לוח בקרת דמו
        </span>
        <button type="button" onClick={onClose} className="grid size-7 place-items-center rounded-md hover:bg-white/15">
          <X className="size-4" aria-hidden />
          <span className="sr-only">סגירה</span>
        </button>
      </div>

      <div className="space-y-3 p-4 text-sm">
          {contracts.length > 1 && (
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-500">לקוח יעד לקפיצות הניצול</span>
              <select
                value={contractId ?? ""}
                onChange={(e) => setPickedId(e.target.value)}
                className="h-8 w-full rounded-lg border border-input bg-background px-2 text-sm"
              >
                {contracts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          )}

          <Button variant="outline" className="w-full justify-start" onClick={reset}>
            <RotateCcw aria-hidden />
            איפוס נתוני הדמו
          </Button>

          <div className="flex flex-col gap-1.5">
            {(
              [
                [PERCENT_89, QUOTAS_89, "89%"],
                // DECISION (integrator): 90% fires reminder r-1 directly, for when the recording already happened
                // (§6 order: record in step 4, reminder in step 8). 89% is for "press before recording".
                [90, QUOTAS_89, "90%"],
                [100, QUOTAS_100, "100%"],
              ] as const
            ).map(([pct, quotas, label]) => (
              <Button
                key={label}
                variant="outline"
                className="h-auto w-full justify-between py-1.5"
                disabled={!contractId}
                onClick={() => jumpTo(pct, [...quotas])}
              >
                <span className="flex items-center gap-1.5 font-semibold">
                  <Gauge aria-hidden />
                  ניצול ל-{label}
                </span>
                <span className="truncate text-xs font-normal text-slate-500">יעד: {targetName}</span>
              </Button>
            ))}
          </div>
          <p className="text-xs text-slate-500">שעות ייעוץ בלבד · 89% לפני ההקלטה, 90% אחריה</p>

          <Separator />

          <label className="flex items-center justify-between gap-2">
            <span className="font-medium text-slate-700">
              מצב גיבוי (<bdi>DEMO_FALLBACK</bdi>)
            </span>
            <Switch checked={fallbackOn} onCheckedChange={toggleFallback} />
          </label>

          <Separator />

          <div className="flex flex-col gap-2">
            {portalToken && (
              <a
                href={`/portal/${portalToken}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 font-semibold text-primary hover:text-indigo-800"
              >
                <ExternalLink className="size-4" aria-hidden />
                פתיחת פורטל הלקוח (לשונית חדשה)
              </a>
            )}
            {nextPmId ? (
              <Link
                href={`/provider/meeting/${nextPmId}`}
                className="flex items-center gap-2 font-semibold text-primary hover:text-indigo-800"
              >
                <Mic className="size-4" aria-hidden />
                להקלטת הפגישה הבאה
              </Link>
            ) : (
              <span className="text-xs text-slate-500">אין פגישה מתוכננת פתוחה בשלב הנוכחי</span>
            )}
          </div>
      </div>
    </aside>
  );
}
