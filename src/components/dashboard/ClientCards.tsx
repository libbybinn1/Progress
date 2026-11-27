"use client";
// src/components/dashboard/ClientCards.tsx — one card per client contract on /provider.

import Link from "next/link";
import { ChevronLeft, ExternalLink, Plus, Users } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/store/useAppStore";
import { selectClient, selectContract, selectStagesForContract } from "@/store/selectors";
import { formatILS } from "@/lib/format";
import { QuotaMeters } from "@/components/meters/QuotaMeters";
import { StageStatusBadge } from "@/components/stages/StageStatusBadge";
import { cn } from "@/lib/utils";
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
  const blocked = stage?.status === "blocked_by_client";

  return (
    <li
      className={cn(
        "flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm transition-[border-color,box-shadow] duration-500 hover:shadow-md sm:p-6",
        blocked ? "border-amber-300 ring-4 ring-amber-100/70" : "border-slate-200",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-700 text-base font-extrabold text-white shadow-md shadow-indigo-200">
            {client.name.slice(0, 2)}
          </div>
          <div className="min-w-0">
            <div className="truncate text-lg font-bold text-slate-900">{client.name}</div>
            <div className="mt-0.5 text-xs text-slate-500">
              {client.contactName} • <span className="font-semibold tabular-nums text-slate-700">{formatILS(contract.price)}</span>
            </div>
          </div>
        </div>
        <Link
          href={`/provider/clients/${client.id}`}
          className="flex shrink-0 items-center gap-1 rounded-xl bg-primary px-3.5 py-2 text-sm font-bold text-primary-foreground shadow-sm transition-colors hover:bg-primary/85"
        >
          פתח תיק לקוח
          <ChevronLeft className="size-4" aria-hidden />
        </Link>
      </div>

      {stage && (
        <div
          className={cn(
            "rounded-xl border px-3.5 py-3 text-sm transition-colors duration-500",
            blocked ? "border-amber-200 bg-amber-50" : "border-slate-100 bg-slate-50",
          )}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-slate-500">
              שלב {stageIndex} מתוך {stageCount}:
            </span>
            <span className="font-semibold text-slate-900">{stage.title}</span>
            <StageStatusBadge status={stage.status} audience="provider" />
          </div>
          {/* Stage progress dots: one per stage, filled up to the current one. */}
          <div className="mt-2.5 flex gap-1" aria-hidden>
            {Array.from({ length: stageCount }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "h-1.5 flex-1 rounded-full",
                  i + 1 < stageIndex
                    ? "bg-emerald-500"
                    : i + 1 === stageIndex
                      ? blocked
                        ? "bg-amber-500"
                        : "bg-indigo-600"
                      : "bg-slate-200",
                )}
              />
            ))}
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="text-xs font-semibold text-slate-500">ניצול החבילה</div>
          <a
            href={"/portal/" + client.portalToken}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 text-xs font-semibold text-primary hover:text-indigo-800 hover:underline"
          >
            מה הלקוח רואה
            <ExternalLink className="size-3" aria-hidden />
            <span className="sr-only">(נפתח בלשונית חדשה)</span>
          </a>
        </div>
        <QuotaMeters contractId={contractId} audience="provider" compact />
      </div>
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
        <p className="text-xs text-slate-500">לכל לקוח: באיזה שלב הוא נמצא וכמה נוצל מהחבילה. בתיק הלקוח נמצאים השלבים, הפגישות והמשימות.</p>
      </div>
      {contractIds.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white/60 p-10 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Users className="size-6" aria-hidden />
          </span>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-800">עדיין אין לקוחות</p>
            <p className="max-w-sm text-sm text-slate-500">
              מוסיפים לקוח חדש, מעלים את החוזה שלו, וה-AI ממלא את החבילה והשלבים. הלקוח יופיע כאן.
            </p>
          </div>
          <Link
            href="/provider/clients/new"
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-bold text-primary-foreground shadow-sm hover:bg-primary/85"
          >
            <Plus className="size-4" aria-hidden />
            לקוח חדש
          </Link>
        </div>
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
