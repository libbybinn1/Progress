"use client";
// src/components/demo/DemoPanel.tsx — hidden demo control panel, shown only at /provider?demo=1 (CLAUDE.md §6).

import { Suspense, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { ChevronDown, ChevronUp, ExternalLink, FlaskConical, Gauge, Mic, RotateCcw } from "lucide-react";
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

// DECISION (integrator): the "89%" button puts consult_hours just under 90% (89.9% = 8.99 of 10 h) and
// leaves the meeting quotas alone. The ~60s live recording (min 1 min = +0.017 h) then crosses 90% on the
// hours meter → reminder r-1 (demo step 8) without hitting 100%. Pushing video to 89% instead would make
// the +1 video meeting jump straight past 100% (max reached).
const QUOTAS_89: QuotaKey[] = ["consult_hours"];
const PERCENT_89 = 89.9;
// DECISION (integrator): 100% applies to consult_hours only. Exhausting in_person would block the
// in_person → video swap in demo step 9 (the swap form needs remaining ≥ 1).
const QUOTAS_100: QuotaKey[] = ["consult_hours"];

function DemoPanelInner() {
  // DECISION: open on the dashboard, collapsed elsewhere (it covered the meters on the meeting page).
  const pathname = usePathname();
  const [open, setOpen] = useState(() => pathname === "/provider");
  // Rendered only on the client (useSearchParams bails out of prerendering to the Suspense boundary).
  // Server snapshot false → no hydration mismatch in `next dev` (where this renders on the server).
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

  return (
    <aside
      aria-label="לוח בקרת דמו"
      className="fixed bottom-4 end-4 z-50 w-[calc(100vw-2rem)] max-w-xs overflow-hidden rounded-xl border border-slate-300 bg-white shadow-xl"
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 bg-slate-900 px-4 py-2.5 text-sm font-bold text-white"
      >
        <span className="flex items-center gap-2">
          <FlaskConical className="size-4" aria-hidden />
          לוח בקרת דמו
        </span>
        {open ? <ChevronDown className="size-4" aria-hidden /> : <ChevronUp className="size-4" aria-hidden />}
      </button>

      {open && (
        <div className="space-y-3 p-4 text-sm">
          {contracts.length > 1 && (
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-500">לקוח</span>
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

          <div className="grid grid-cols-3 gap-2">
            <Button variant="outline" disabled={!contractId} onClick={() => jumpTo(PERCENT_89, QUOTAS_89)}>
              <Gauge aria-hidden />
              ניצול ל-89%
            </Button>
            {/* DECISION (integrator): 90% fires reminder r-1 directly, for when the recording already happened
                (§6 order: record in step 4, reminder in step 8). 89% is for "press before recording". */}
            <Button variant="outline" disabled={!contractId} onClick={() => jumpTo(90, QUOTAS_89)}>
              <Gauge aria-hidden />
              ניצול ל-90%
            </Button>
            <Button variant="outline" disabled={!contractId} onClick={() => jumpTo(100, QUOTAS_100)}>
              <Gauge aria-hidden />
              ניצול ל-100%
            </Button>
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
      )}
    </aside>
  );
}

// DECISION (integrator): demo mode is sticky. `?demo=1` turns it on and `?demo=0` turns it off, and it
// stays on while the presenter navigates between provider screens (the nav links drop the query).
const DEMO_MODE_KEY = "scopeguard-demo-mode";
const subscribeDemoMode = (cb: () => void) => {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
};
const readDemoMode = () => {
  try {
    return localStorage.getItem(DEMO_MODE_KEY) === "1";
  } catch {
    return false;
  }
};

function DemoPanelGate() {
  const q = useSearchParams().get("demo");
  const stored = useSyncExternalStore(subscribeDemoMode, readDemoMode, () => false);

  useEffect(() => {
    if (q !== "1" && q !== "0") return;
    try {
      if (q === "1") localStorage.setItem(DEMO_MODE_KEY, "1");
      else localStorage.removeItem(DEMO_MODE_KEY);
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event("storage"));
  }, [q]);

  if (q === "0" || (q !== "1" && !stored)) return null;
  return <DemoPanelInner />;
}

/** Mounted in the provider layout; renders nothing unless demo mode is on (`?demo=1`, sticky). */
export function DemoPanel() {
  return (
    <Suspense fallback={null}>
      <DemoPanelGate />
    </Suspense>
  );
}
