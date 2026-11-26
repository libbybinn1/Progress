"use client";

// Tab 2 — contract: price, quotas (missing ones highlighted + inline edit), availability, scope.
import { useState } from "react";
import { AlertTriangle, CheckCircle2, Clock, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { selectContract } from "@/store/selectors";
import { formatILS } from "@/lib/format";
import type { QuotaKey, QuotaType } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatAmount } from "./labels";

function MissingQuotaEditor({ contractId, quota }: { contractId: string; quota: QuotaType }) {
  const contract = useAppStore((s) => selectContract(s, contractId));
  const updateContract = useAppStore((s) => s.updateContract);
  const [value, setValue] = useState("");
  const n = Number(value);
  const valid = value.trim() !== "" && Number.isFinite(n) && n > 0;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contract || !valid) return;
    updateContract(contractId, { quotas: { ...contract.quotas, [quota.key]: n } });
    toast.success(`המכסה "${quota.labelHe}" עודכנה`);
  };

  return (
    <form onSubmit={save} className="flex items-center gap-2">
      <Input
        type="number"
        inputMode="decimal"
        min={0}
        step={quota.unit === "hour" ? 0.5 : 1}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        aria-label={`הזנת מכסה: ${quota.labelHe}`}
        placeholder={quota.unit === "hour" ? "שעות" : "פגישות"}
        className="w-24 bg-white"
      />
      <Button type="submit" size="sm" disabled={!valid}>
        שמירה
      </Button>
    </form>
  );
}

export function ContractTab({ contractId }: { contractId: string }) {
  const contract = useAppStore((s) => selectContract(s, contractId));
  const quotaTypes = useAppStore((s) => s.serviceTemplate.quotaTypes);
  if (!contract) return null;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="font-bold">מחיר ומכסות</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
            <span className="text-muted-foreground">מחיר החבילה</span>
            <span className="text-lg font-bold text-slate-900">{formatILS(contract.price)}</span>
          </div>
          <ul className="space-y-2">
            {quotaTypes.map((qt) => {
              const value = contract.quotas[qt.key as QuotaKey];
              const missing = value === null || value === undefined;
              return (
                <li
                  key={qt.key}
                  className={
                    missing
                      ? "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning-border bg-warning px-3 py-2"
                      : "flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2"
                  }
                >
                  <span className={missing ? "flex items-center gap-1.5 font-medium text-warning-foreground" : "text-slate-700"}>
                    {missing && <AlertTriangle className="size-4" aria-hidden />}
                    {qt.labelHe}
                    {missing && <span className="text-xs font-normal">— חסר בחוזה</span>}
                  </span>
                  {missing ? (
                    <MissingQuotaEditor contractId={contractId} quota={qt} />
                  ) : (
                    <span className="font-semibold text-slate-900">{formatAmount(value, qt.unit)}</span>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="flex items-start gap-2 rounded-lg border border-slate-200 px-3 py-2">
            <Clock className="mt-0.5 size-4 shrink-0 text-slate-500" aria-hidden />
            <div>
              <div className="text-xs text-muted-foreground">זמינות</div>
              <div className="text-slate-800">{contract.availability || "לא צוינה"}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="font-bold">היקף השירות</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
            <h4 className="mb-2 text-sm font-bold text-emerald-800">כלול בחוזה</h4>
            {contract.scopeIncluded.length === 0 ? (
              <p className="text-xs text-muted-foreground">לא צוין.</p>
            ) : (
              <ul className="space-y-1.5">
                {contract.scopeIncluded.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-slate-700">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3">
            <h4 className="mb-2 text-sm font-bold text-rose-800">לא כלול בחוזה</h4>
            {contract.scopeExcluded.length === 0 ? (
              <p className="text-xs text-muted-foreground">לא צוין.</p>
            ) : (
              <ul className="space-y-1.5">
                {contract.scopeExcluded.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-slate-700">
                    <XCircle className="mt-0.5 size-4 shrink-0 text-rose-600" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
