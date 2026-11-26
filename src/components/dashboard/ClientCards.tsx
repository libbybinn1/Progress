"use client";
// src/components/dashboard/ClientCards.tsx — one card per client contract on /provider.

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/store/useAppStore";
import { selectClient, selectContract, selectStagesForContract } from "@/store/selectors";
import { formatILS } from "@/lib/format";
import { QuotaMeters } from "@/components/meters/QuotaMeters";
import { StageStatusBadge } from "@/components/stages/StageStatusBadge";
import { selectCurrentStage } from "./dashboardHelpers";

function ClientCard({ contractId }: { contractId: string }) {
  const contract = useAppStore((s) => selectContract(s, contractId));
  const client = useAppStore((s) => (contract ? selectClient(s, contract.clientId) : undefined));
  const stage = useAppStore((s) => selectCurrentStage(s, contractId));
  const stageCount = useAppStore((s) => selectStagesForContract(s, contractId).length);
  const stageIndex = useAppStore((s) =>
    stage ? selectStagesForContract(s, contractId).findIndex((st) => st.id === stage.id) + 1 : 0,
  );

  if (!contract || !client) return null;

  return (
    <li className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-base font-extrabold text-indigo-700">
            {client.name.slice(0, 2)}
          </div>
          <div className="min-w-0">
            <div className="truncate font-bold text-slate-900">{client.name}</div>
            <div className="text-xs text-slate-500">
              {client.contactName} • {formatILS(contract.price)}
            </div>
          </div>
        </div>
        <Link
          href={`/provider/clients/${client.id}`}
          className="flex shrink-0 items-center gap-1 text-sm font-bold text-primary hover:text-indigo-800"
        >
          לתיק הלקוח
          <ChevronLeft className="size-4" aria-hidden />
        </Link>
      </div>

      {stage && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
          <span className="text-slate-500">
            שלב {stageIndex} מתוך {stageCount}:
          </span>
          <span className="font-semibold text-slate-900">{stage.title}</span>
          <StageStatusBadge status={stage.status} audience="provider" />
        </div>
      )}

      <QuotaMeters contractId={contractId} audience="provider" compact />
    </li>
  );
}

export function ClientCards() {
  const contractIds = useAppStore(useShallow((s) => s.contracts.map((c) => c.id)));

  return (
    <section aria-labelledby="clients-heading" className="space-y-3">
      <div>
        <h2 id="clients-heading" className="text-lg font-bold text-slate-900">
          לקוחות וחוזים פעילים
        </h2>
        <p className="text-xs text-slate-500">מחיר החבילה, השלב הנוכחי ומדי הניצול של כל לקוח</p>
      </div>
      {contractIds.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">
          עדיין אין לקוחות. אפשר להוסיף לקוח חדש מהתפריט.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
          {contractIds.map((id) => (
            <ClientCard key={id} contractId={id} />
          ))}
        </ul>
      )}
    </section>
  );
}
