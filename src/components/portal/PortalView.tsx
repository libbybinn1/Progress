"use client";

// src/components/portal/PortalView.tsx — client portal (CLAUDE.md §6 steps 6–9).
// Renders purely from the store; the other tab's writes arrive via the storage-event rehydrate.
// NEVER shows price, hourly rate or per-hour price breakdown.

import type { ReactNode } from "react";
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

function SectionTitle({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <div className="mb-3">
      <h2 className="text-lg font-bold text-slate-900">{children}</h2>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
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
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Greeting */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <span className="text-xs font-bold text-indigo-600">פורטל ליווי עסקי אישי</span>
        <h1 className="mt-0.5 text-2xl font-extrabold text-slate-900">
          שלום {client.contactName}, {client.name} 👋
        </h1>
        <p className="mt-1 text-xs text-slate-500">ליווי עסקי מאת {provider.name} · שקיפות מלאה על פגישות, שעות ומשימות</p>

        {blockers.length > 0 && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2 rounded-lg border border-warning-border bg-warning px-3 py-2 text-sm text-warning-foreground"
          >
            <span aria-hidden>⏸️</span>
            <span>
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
            <SectionTitle hint="מתעדכן אוטומטית אחרי כל פגישה">היתרה שלי</SectionTitle>
            <QuotaMeters contractId={contract.id} audience="client" />
          </section>

          {/* Stages → meetings → tasks */}
          <section>
            <SectionTitle hint="לכל פגישה — המשימות שסוכמו בה. משימה חוסמת עוצרת את השלב עד שתסומן.">
              שלבי הליווי
            </SectionTitle>
            <PortalStages contractId={contract.id} newIds={newIds} />
          </section>

          {/* Swaps */}
          {/* Swap components render their own cards — no wrapper card here. */}
          <section>
            <SectionTitle hint="למשל: פגישת וידאו במקום פגישה פרונטלית. ההחלפה נכנסת לתוקף אחרי אישור שני הצדדים.">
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
