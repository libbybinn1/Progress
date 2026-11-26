"use client";

// src/components/portal/PortalView.tsx — client portal (CLAUDE.md §6 steps 6–9).
// Renders purely from the store; the other tab's writes arrive via the storage-event rehydrate.
// NEVER shows price, hourly rate or per-hour price breakdown.

import type { ReactNode } from "react";
import { ArrowLeftRight, Gauge, ListChecks, Pause, Sparkles } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { QuotaMeters } from "@/components/meters/QuotaMeters";
import { SwapApprovals } from "@/components/swap/SwapApprovals";
import { SwapRequestForm } from "@/components/swap/SwapRequestForm";
import { provider } from "@/data/mockData";
import { useAppStore } from "@/store/useAppStore";
import { selectClientByToken, selectContractForClient, selectOpenBlockingTasks } from "@/store/selectors";
import { useNewTaskIds, useStoreHydrated } from "./hooks";
import { PortalStages } from "./PortalStages";
import { PortalVideoCard } from "./PortalVideoCard";

function SectionTitle({ children, hint, icon }: { children: ReactNode; hint?: string; icon?: ReactNode }) {
  return (
    <div className="mb-3 flex items-start gap-2.5">
      {icon && (
        <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600" aria-hidden>
          {icon}
        </span>
      )}
      <div className="min-w-0">
        <h2 className="text-lg font-bold text-slate-900">{children}</h2>
        {hint && <p className="text-xs leading-relaxed text-slate-500">{hint}</p>}
      </div>
    </div>
  );
}

function NotFound() {
  return (
    <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs">
      <div className="text-4xl" aria-hidden>
        🔗
      </div>
      <h1 className="mt-3 text-xl font-bold text-slate-900">הקישור אינו תקף</h1>
      <p className="mt-2 text-sm text-slate-600">לא מצאנו פורטל לקוח עבור הקישור הזה. כדאי לבקש מהיועצת קישור חדש.</p>
    </div>
  );
}

function Loading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="טוען">
      <div className="h-28 animate-pulse rounded-xl bg-slate-100" />
      <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
      <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
    </div>
  );
}

export function PortalView({ token }: { token: string }) {
  const hydrated = useStoreHydrated();
  const client = useAppStore((s) => selectClientByToken(s, token));
  const contract = useAppStore((s) => (client ? selectContractForClient(s, client.id) : undefined));
  const blockers = useAppStore(useShallow((s) => (contract ? selectOpenBlockingTasks(s, contract.id) : [])));
  const newIds = useNewTaskIds(contract?.id);

  if (!client) return hydrated ? <NotFound /> : <Loading />;

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* Greeting */}
      <section className="relative overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-bl from-indigo-50 via-white to-white p-5 shadow-sm sm:p-7">
        <div
          className="pointer-events-none absolute -end-16 -top-16 size-48 rounded-full bg-indigo-100/60 blur-2xl"
          aria-hidden
        />
        <span className="relative inline-flex items-center gap-1.5 rounded-full bg-indigo-600/10 px-2.5 py-1 text-xs font-bold text-indigo-700">
          <Sparkles className="size-3.5" aria-hidden />
          פורטל ליווי עסקי אישי
        </span>
        <h1 className="relative mt-3 text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">
          שלום {client.contactName}, {client.name} 👋
        </h1>
        <p className="relative mt-1.5 text-sm text-slate-500">ליווי עסקי מאת {provider.name} · שקיפות מלאה על פגישות, שעות ומשימות</p>

        {blockers.length > 0 && (
          <div
            role="status"
            className="relative mt-5 flex items-center gap-3 rounded-xl border-2 border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 shadow-sm shadow-amber-100 animate-in fade-in slide-in-from-top-1 duration-500"
          >
            <span className="relative grid size-9 shrink-0 place-items-center rounded-full bg-amber-500 text-white" aria-hidden>
              <span className="absolute inset-0 animate-ping rounded-full bg-amber-400 opacity-40" />
              <Pause className="relative size-4 fill-current" strokeWidth={0} />
            </span>
            <span className="leading-relaxed">
              <strong>{blockers.length === 1 ? "משימה אחת ממתינה לך" : `${blockers.length} משימות ממתינות לך`}</strong>{" "}
              — השלב לא יתקדם עד שתסומן כבוצעה.
            </span>
          </div>
        )}
      </section>

      {!contract ? (
        <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
          עדיין לא הוגדרה חבילת ליווי עבורך.
        </p>
      ) : (
        <>
          {/* Balance — meters only; no price, no hourly rate. */}
          <section>
            <SectionTitle hint="מתעדכן אוטומטית אחרי כל פגישה" icon={<Gauge className="size-4" />}>
              היתרה שלי
            </SectionTitle>
            <div className="rounded-3xl bg-gradient-to-b from-indigo-50/80 to-slate-50 p-2 ring-1 ring-indigo-100 sm:p-3">
              <QuotaMeters contractId={contract.id} audience="client" />
            </div>
          </section>

          {/* Stages → meetings → tasks */}
          <section>
            <SectionTitle
              hint="לכל פגישה — המשימות שסוכמו בה. משימה חוסמת עוצרת את השלב עד שתסומן."
              icon={<ListChecks className="size-4" />}
            >
              שלבי הליווי
            </SectionTitle>
            <PortalStages contractId={contract.id} newIds={newIds} />
          </section>

          {/* Swaps */}
          {/* Swap components render their own cards — no wrapper card here. */}
          <section>
            <SectionTitle
              hint="למשל: פגישת וידאו במקום פגישה פרונטלית. ההחלפה נכנסת לתוקף אחרי אישור שני הצדדים."
              icon={<ArrowLeftRight className="size-4" />}
            >
              החלפת סוג פגישה
            </SectionTitle>
            <div className="space-y-3">
              <SwapApprovals contractId={contract.id} side="client" />
              <SwapRequestForm contractId={contract.id} requestedBy="client" />
            </div>
          </section>

          {/* Video */}
          <PortalVideoCard contractId={contract.id} />
        </>
      )}
    </div>
  );
}
