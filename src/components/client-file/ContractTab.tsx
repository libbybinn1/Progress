"use client";

// Tab 2 — contract as one definition list: price, quotas (missing ones in amber + inline edit), availability, scope.
import { useState } from "react";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useAppStore } from "@/store/useAppStore";
import { selectContract } from "@/store/selectors";
import { formatILS } from "@/lib/format";
import type { QuotaKey, QuotaType } from "@/types";
import { Button } from "@/components/ui/button";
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

function Row({ term, children, tone }: { term: React.ReactNode; children: React.ReactNode; tone?: "warn" }) {
  return (
    <div className="grid grid-cols-1 gap-1 px-5 py-3.5 sm:grid-cols-[11rem_1fr] sm:gap-4">
      <dt className={tone === "warn" ? "flex items-center gap-1.5 font-medium text-amber-800" : "text-muted-foreground"}>
        {term}
      </dt>
      <dd className="min-w-0 text-slate-900">{children}</dd>
    </div>
  );
}

function ScopeList({ items, kind }: { items: string[]; kind: "in" | "out" }) {
  if (items.length === 0) return <span className="text-muted-foreground">לא צוין</span>;
  const Icon = kind === "in" ? CheckCircle2 : XCircle;
  return (
    <ul className="space-y-1.5">
      {items.map((item) => (
        <li key={item} className="flex items-start gap-2">
          <Icon className={kind === "in" ? "mt-0.5 size-4 shrink-0 text-emerald-600" : "mt-0.5 size-4 shrink-0 text-slate-400"} aria-hidden />
          <span className={kind === "in" ? "text-slate-800" : "text-slate-600"}>{item}</span>
        </li>
      ))}
    </ul>
  );
}

export function ContractTab({ contractId }: { contractId: string }) {
  const contract = useAppStore((s) => selectContract(s, contractId));
  const quotaTypes = useAppStore((s) => s.serviceTemplate.quotaTypes);
  if (!contract) return null;

  return (
    <dl className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white text-sm shadow-sm">
      <Row term="מחיר החבילה">
        <span className="text-base font-bold">{formatILS(contract.price)}</span>
      </Row>
      {quotaTypes.map((qt) => {
        const value = contract.quotas[qt.key as QuotaKey];
        const missing = value === null || value === undefined;
        return missing ? (
          <Row
            key={qt.key}
            tone="warn"
            term={
              <>
                <AlertTriangle className="size-4" aria-hidden />
                {qt.labelHe}
              </>
            }
          >
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-amber-800">חסר בחוזה</span>
              <MissingQuotaEditor contractId={contractId} quota={qt} />
            </div>
          </Row>
        ) : (
          <Row key={qt.key} term={qt.labelHe}>
            <span className="font-semibold">{formatAmount(value, qt.unit)}</span>
          </Row>
        );
      })}
      <Row term="זמינות">{contract.availability || <span className="text-muted-foreground">לא צוינה</span>}</Row>
      <Row term="כלול בחוזה">
        <ScopeList items={contract.scopeIncluded} kind="in" />
      </Row>
      <Row term="לא כלול בחוזה">
        <ScopeList items={contract.scopeExcluded} kind="out" />
      </Row>
    </dl>
  );
}
