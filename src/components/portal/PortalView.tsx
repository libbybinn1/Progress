"use client";

// src/components/portal/PortalView.tsx — client portal (CLAUDE.md §6 steps 6–9, spec p.9 + p.11).
// Order, top to bottom: hello + where the project stands → video call (banner / live call) →
// what's waiting for me → my tasks (stage → meeting → tasks) → my balance → quiet extras
// (manual video join, change of service mode).
// Renders purely from the store; the other tab's writes arrive via the storage-event rehydrate.
// NEVER shows price, hourly rate or per-hour price breakdown.

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { QuotaMeters } from "@/components/meters/QuotaMeters";
import { SwapApprovals } from "@/components/swap/SwapApprovals";
import { SwapRequestForm } from "@/components/swap/SwapRequestForm";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import {
  selectClientByToken,
  selectContractForClient,
  selectPendingSwaps,
  selectStagesForContract,
} from "@/store/selectors";
import { useNewTaskIds, useProviderInCall, useStoreHydrated } from "./hooks";
import { PortalStages } from "./PortalStages";
import { PortalCallBanner, PortalVideoFallback, PortalVideoPanel } from "./PortalVideoCard";
import { PortalWaiting } from "./PortalWaiting";

function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="mb-3 text-lg font-bold text-slate-900">{children}</h2>;
}

function NotFound() {
  return (
    <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center shadow-xs">
      <div className="text-4xl" aria-hidden>
        🔗
      </div>
      <h1 className="mt-3 text-xl font-bold text-slate-900">הקישור אינו תקף</h1>
      <p className="mt-2 text-sm text-slate-600">לא מצאנו אזור אישי עבור הקישור הזה. כדאי לבקש מהיועצת קישור חדש.</p>
    </div>
  );
}

function Loading() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="טוען">
      <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
      <div className="h-32 animate-pulse rounded-xl bg-slate-100" />
      <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
    </div>
  );
}

/** "שלב 2 מתוך 4: בניית מודל תמחור" with a thin segmented progress bar. */
function WhereWeAre({ contractId }: { contractId: string }) {
  const stages = useAppStore(useShallow((s) => selectStagesForContract(s, contractId)));
  if (stages.length === 0) return null;
  const current =
    stages.find((s) => s.status === "blocked_by_client" || s.status === "active") ??
    stages.find((s) => s.status === "upcoming");
  return (
    <div className="mt-2">
      <p className="text-base text-slate-600">
        {!current ? "כל השלבים הושלמו" : `שלב ${current.order} מתוך ${stages.length}: ${current.title}`}
      </p>
      <div className="mt-3 flex max-w-sm gap-1" aria-hidden>
        {stages.map((s) => (
          <span
            key={s.id}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors duration-500",
              s.status === "completed"
                ? "bg-emerald-500"
                : s.status === "blocked_by_client"
                  ? "bg-amber-500"
                  : s.status === "active"
                    ? "bg-indigo-600"
                    : "bg-slate-200",
            )}
          />
        ))}
      </div>
    </div>
  );
}

/** Quiet bottom area: manual video join + change of service mode (form opens on "בקשת שינוי"). */
function MoreOptions({ contractId, showVideo, onOpenVideo }: { contractId: string; showVideo: boolean; onOpenVideo: () => void }) {
  const [swapOpen, setSwapOpen] = useState(false);
  const myPending = useAppStore((s) => selectPendingSwaps(s, contractId).filter((sw) => sw.requestedBy === "client").length);

  return (
    <section aria-label="אפשרויות נוספות" className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
      {showVideo && <PortalVideoFallback onOpen={onOpenVideo} />}

      <div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5 sm:px-5">
          <div className="min-w-0 flex-1 basis-48">
            <h2 className="text-sm font-semibold text-slate-800">שינוי אופן השירות</h2>
            <p className="text-xs text-slate-500">
              {myPending > 0
                ? myPending === 1
                  ? "בקשה אחת ממתינה לאישור היועצת"
                  : `${myPending} בקשות ממתינות לאישור היועצת`
                : "למשל פגישת וידאו במקום פגישה פרונטלית"}
            </p>
          </div>
          <Button variant="ghost" size="sm" aria-expanded={swapOpen} onClick={() => setSwapOpen((o) => !o)}>
            בקשת שינוי
            <ChevronDown className={cn("transition-transform", swapOpen && "rotate-180")} aria-hidden />
          </Button>
        </div>
        {/* Requests from the provider that need my approval are always visible. */}
        <div className="px-4 pb-4 empty:hidden sm:px-5">
          <SwapApprovals contractId={contractId} side="client" bare />
        </div>
        {swapOpen && (
          <div className="border-t border-slate-100 px-4 py-4 sm:px-5">
            <p className="mb-3 text-xs text-slate-500">השינוי נכנס לתוקף רק אחרי ששני הצדדים מאשרים.</p>
            <SwapRequestForm contractId={contractId} requestedBy="client" bare />
          </div>
        )}
      </div>
    </section>
  );
}

export function PortalView({ token }: { token: string }) {
  const hydrated = useStoreHydrated();
  const client = useAppStore((s) => selectClientByToken(s, token));
  const contract = useAppStore((s) => (client ? selectContractForClient(s, client.id) : undefined));
  const newIds = useNewTaskIds(contract?.id);
  const providerInCall = useProviderInCall(contract?.id);
  const [videoOpen, setVideoOpen] = useState(false);

  if (!client) return hydrated ? <NotFound /> : <Loading />;

  return (
    <div className="mx-auto max-w-2xl space-y-8 sm:space-y-10">
      {/* Hello + where the project stands */}
      <header className="pt-2">
        <h1 className="text-3xl font-extrabold leading-tight text-slate-900">שלום {client.contactName}</h1>
        {contract && <WhereWeAre contractId={contract.id} />}
      </header>

      {!contract ? (
        <p className="text-sm text-slate-500">עדיין לא הוגדרה חבילת ליווי עבורך.</p>
      ) : (
        <>
          {/* Video: the banner while she's waiting, or the live call once the client joins. */}
          {videoOpen ? (
            <PortalVideoPanel contractId={contract.id} providerInCall={providerInCall} onClose={() => setVideoOpen(false)} />
          ) : (
            providerInCall && <PortalCallBanner onJoin={() => setVideoOpen(true)} />
          )}

          {/* What's waiting for me now */}
          <PortalWaiting contractId={contract.id} />

          {/* Stages → meetings → tasks */}
          <section>
            <SectionTitle>המשימות שלי</SectionTitle>
            <PortalStages contractId={contract.id} newIds={newIds} />
          </section>

          {/* Balance — thin bars only; no price, no hourly rate. */}
          <section>
            <SectionTitle>היתרה שלי</SectionTitle>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <QuotaMeters contractId={contract.id} audience="client" variant="bars" />
            </div>
          </section>

          <MoreOptions contractId={contract.id} showVideo={!videoOpen} onOpenVideo={() => setVideoOpen(true)} />
        </>
      )}
    </div>
  );
}
