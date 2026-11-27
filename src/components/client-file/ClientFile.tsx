"use client";

// Client file (/provider/clients/[id]) — light header (name · meta · mini usage bars) + 3 tabs.
// Provider-only screen (shows the real hourly rate).
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Lock } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import {
  selectClient,
  selectContractForClient,
  selectQuotaSummary,
  selectRealHourlyRate,
  type QuotaSummary,
} from "@/store/selectors";
import { formatILS } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { StagesTab } from "./StagesTab";
import { ContractTab } from "./ContractTab";
import { UsageTab } from "./UsageTab";

const subscribeHydration = (cb: () => void) => useAppStore.persist.onFinishHydration(cb);
const getHydrated = () => useAppStore.persist.hasHydrated();
const getServerHydrated = () => false;

function NotFound({ title, text }: { title: string; text: string }) {
  return (
    <Card className="mx-auto max-w-md text-center">
      <CardContent className="space-y-3 py-6">
        <h1 className="text-xl font-bold text-slate-900">{title}</h1>
        <p className="text-sm text-muted-foreground">{text}</p>
        <Button variant="outline" nativeButton={false} render={<Link href="/provider" />}>
          חזרה ללוח הבקרה
        </Button>
      </CardContent>
    </Card>
  );
}

const TABS = [
  { value: "stages", label: "שלבים ופגישות" },
  { value: "contract", label: "חוזה" },
  { value: "usage", label: "ניצול ותזכורות" },
] as const;

const fmtAmount = (n: number, unit: QuotaSummary["unit"]) =>
  unit === "hour" ? (Number.isInteger(n) ? String(n) : n.toFixed(1)) : String(Math.round(n * 10) / 10);

/** Three thin usage bars under the header; clicking opens the usage tab. */
function UsageSummary({ contractId, onOpen }: { contractId: string; onOpen: () => void }) {
  // selectQuotaSummary builds new objects → JSON.stringify + useMemo (never useShallow).
  const json = useAppStore((s) => JSON.stringify(selectQuotaSummary(s, contractId)));
  const rows = useMemo(() => JSON.parse(json) as QuotaSummary[], [json]);

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label="ניצול החבילה — פירוט בלשונית ניצול ותזכורות"
      className="grid w-full grid-cols-3 gap-3 rounded-lg text-start focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none sm:max-w-xl sm:gap-6"
    >
      {rows.map((q) => {
        const pct = q.total === null ? null : q.total > 0 ? (q.percent ?? 0) : q.used > 0 ? 100 : 0;
        const bar =
          pct === null ? "bg-slate-300" : pct >= 100 ? "bg-rose-600" : pct >= 90 ? "bg-rose-500" : pct >= 70 ? "bg-amber-500" : "bg-indigo-600";
        return (
          <span key={q.key} className="min-w-0 space-y-1">
            <span className="flex items-baseline justify-between gap-1 text-xs">
              <span className="truncate text-muted-foreground">{q.labelHe}</span>
              <span className={cn("shrink-0 font-semibold tabular-nums", pct !== null && pct >= 100 ? "text-rose-700" : "text-slate-700")}>
                {q.total === null ? "—" : `${fmtAmount(q.used, q.unit)}/${fmtAmount(q.total, q.unit)}`}
              </span>
            </span>
            <span className="block h-1.5 overflow-hidden rounded-full bg-slate-100">
              <span className={cn("block h-full rounded-full transition-[width] duration-500", bar)} style={{ width: `${Math.min(100, pct ?? 0)}%` }} />
            </span>
          </span>
        );
      })}
    </button>
  );
}

export function ClientFile({ clientId, initialTab }: { clientId: string; initialTab?: string }) {
  // `?tab=usage` / `?tab=contract` opens that tab directly (deep links from other screens).
  const [tab, setTab] = useState<string>(TABS.some((t) => t.value === initialTab) ? (initialTab as string) : "stages");
  const hydrated = useSyncExternalStore(subscribeHydration, getHydrated, getServerHydrated);
  const client = useAppStore((s) => selectClient(s, clientId));
  const contract = useAppStore((s) => selectContractForClient(s, clientId));
  const hourlyRate = useAppStore((s) => (contract ? selectRealHourlyRate(s, contract.id) : null));

  if (!client) {
    // DECISION: a client created at runtime only exists after localStorage hydration — wait for it
    // before declaring "not found", so there is no flash of the not-found state.
    if (!hydrated) return <p className="py-10 text-center text-sm text-muted-foreground">טוען את תיק הלקוח…</p>;
    return <NotFound title="הלקוח לא נמצא" text="ייתכן שהקישור שגוי או שהלקוח הוסר מהמערכת." />;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="space-y-4">
        <div className="space-y-1.5">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{client.name}</h1>
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <span>{client.contactName}</span>
            {contract && (
              <>
                <span aria-hidden>·</span>
                <span>
                  חוזה <span className="font-semibold text-slate-800">{formatILS(contract.price)}</span>
                </span>
                <span aria-hidden>·</span>
                <span className="inline-flex items-center gap-1">
                  תעריף שעתי אמיתי{" "}
                  <span className="font-semibold text-indigo-800">
                    {hourlyRate === null ? "טרם נרשמו שעות" : `${formatILS(hourlyRate)} לשעה`}
                  </span>
                  <span
                    className="inline-flex items-center gap-0.5 text-xs text-indigo-600"
                    title="פרטי — מוצג רק לך, לא בפורטל הלקוח"
                  >
                    <Lock className="size-3" aria-hidden />
                    פרטי
                  </span>
                </span>
              </>
            )}
          </p>
        </div>
        {contract && tab !== "usage" && <UsageSummary contractId={contract.id} onOpen={() => setTab("usage")} />}
      </header>

      {!contract ? (
        <NotFound title="אין חוזה ללקוח זה" text="יש להעלות חוזה כדי להציג שלבים, מכסות וניצול." />
      ) : (
        <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
          <TabsList
            variant="line"
            className="w-full justify-start gap-5 rounded-none border-b border-slate-200 p-0 group-data-horizontal/tabs:h-11 sm:gap-7"
          >
            {TABS.map((t) => (
              <TabsTrigger key={t.value} value={t.value} className="flex-none rounded-none px-0 text-sm font-semibold after:bg-indigo-600 group-data-horizontal/tabs:after:bottom-[-1px] data-active:text-indigo-700 sm:text-base">
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent value="stages" className="pt-5">
            <StagesTab contractId={contract.id} />
          </TabsContent>
          <TabsContent value="contract" className="pt-5">
            <ContractTab contractId={contract.id} />
          </TabsContent>
          <TabsContent value="usage" className="pt-5">
            <UsageTab contractId={contract.id} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
