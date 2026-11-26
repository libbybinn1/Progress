"use client";

// Client file (/provider/clients/[id]) — header + 3 tabs. Provider-only screen (shows the real hourly rate).
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Lock } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { selectClient, selectContractForClient, selectRealHourlyRate } from "@/store/selectors";
import { formatILS } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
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

export function ClientFile({ clientId }: { clientId: string }) {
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
    <div className="space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{client.name}</h1>
          <p className="text-sm text-muted-foreground">איש/אשת קשר: {client.contactName}</p>
        </div>
        {contract && (
          <dl className="grid grid-cols-2 gap-3 sm:flex sm:gap-6">
            <div className="rounded-xl bg-slate-50 px-4 py-2.5 ring-1 ring-slate-100">
              <dt className="text-xs text-muted-foreground">מחיר החוזה</dt>
              <dd className="text-lg font-bold text-slate-900">{formatILS(contract.price)}</dd>
            </div>
            <div className="rounded-xl bg-indigo-50 px-4 py-2.5 ring-1 ring-indigo-100">
              <dt className="flex items-center gap-1.5 text-xs text-indigo-700">
                תעריף שעתי אמיתי
                <Badge variant="outline" className="border-indigo-200 bg-white text-indigo-700">
                  <Lock aria-hidden /> פרטי
                </Badge>
              </dt>
              <dd className="text-lg font-bold text-indigo-900">
                {hourlyRate === null ? (
                  <span className="text-sm font-medium text-muted-foreground">טרם נרשמו שעות</span>
                ) : (
                  <>
                    {formatILS(hourlyRate)} <span className="text-xs font-medium">לשעה</span>
                  </>
                )}
              </dd>
            </div>
          </dl>
        )}
      </header>

      {!contract ? (
        <NotFound title="אין חוזה ללקוח זה" text="יש להעלות חוזה כדי להציג שלבים, מכסות וניצול." />
      ) : (
        <Tabs defaultValue="stages">
          <TabsList className="w-full sm:w-fit">
            <TabsTrigger value="stages" className="sm:px-4">
              שלבים ופגישות
            </TabsTrigger>
            <TabsTrigger value="contract" className="sm:px-4">
              חוזה
            </TabsTrigger>
            <TabsTrigger value="usage" className="sm:px-4">
              ניצול ותזכורות
            </TabsTrigger>
          </TabsList>
          <TabsContent value="stages" className="pt-4">
            <StagesTab contractId={contract.id} />
          </TabsContent>
          <TabsContent value="contract" className="pt-4">
            <ContractTab contractId={contract.id} />
          </TabsContent>
          <TabsContent value="usage" className="pt-4">
            <UsageTab contractId={contract.id} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
