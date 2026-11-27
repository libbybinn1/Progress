"use client";

// src/components/portal/PortalView.tsx — client portal (CLAUDE.md §6 steps 6–9, spec p.9 + p.11).
// Order, top to bottom: hello + where the project stands → video call (banner / live call) →
// what's waiting for me → my tasks (stage → meeting → tasks) → my balance → change of service mode.
// Renders purely from the store; the other tab's writes arrive via the storage-event rehydrate.
// NEVER shows price, hourly rate or per-hour price breakdown.

import { useState, type ReactNode } from "react";
import { ArrowLeftRight, Gauge, ListChecks } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { QuotaMeters } from "@/components/meters/QuotaMeters";
import { SwapApprovals } from "@/components/swap/SwapApprovals";
import { SwapRequestForm } from "@/components/swap/SwapRequestForm";
import { provider } from "@/data/mockData";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { selectClientByToken, selectContractForClient, selectStagesForContract } from "@/store/selectors";
import { useNewTaskIds, useProviderInCall, useStoreHydrated } from "./hooks";
import { PortalStages } from "./PortalStages";
import { PortalCallBanner, PortalVideoFallback, PortalVideoPanel } from "./PortalVideoCard";
import { PortalWaiting } from "./PortalWaiting";
import { STAGE_LABEL } from "./shared";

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
      <p className="mt-2 text-sm text-slate-600">לא מצאנו אזור אישי עבור הקישור הזה. כדאי לבקש מהיועצת קישור חדש.</p>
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

/** "שלב 2 מתוך 4 · בניית מודל תמחור" with a segmented progress bar. */
function WhereWeAre({ contractId }: { contractId: string }) {
  const stages = useAppStore(useShallow((s) => selectStagesForContract(s, contractId)));
  if (stages.length === 0) return null;
  const current =
    stages.find((s) => s.status === "blocked_by_client" || s.status === "active") ??
    stages.find((s) => s.status === "upcoming");
  return (
    <div className="relative mt-4">
      <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
        <span className="font-bold text-slate-900">
          {!current ? "כל השלבים הושלמו" : `שלב ${current.order} מתוך ${stages.length}: ${current.title}`}
        </span>
        {current && (
          <span
            className={cn(
              "text-xs font-bold",
              current.status === "blocked_by_client" ? "text-amber-700" : "text-indigo-700",
            )}
          >
            {STAGE_LABEL[current.status]}
          </span>
        )}
      </div>
      <div className="mt-2 flex gap-1" aria-hidden>
        {stages.map((s) => (
          <span
            key={s.id}
            className={cn(
              "h-2 flex-1 rounded-full",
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

export function PortalView({ token }: { token: string }) {
  const hydrated = useStoreHydrated();
  const client = useAppStore((s) => selectClientByToken(s, token));
  const contract = useAppStore((s) => (client ? selectContractForClient(s, client.id) : undefined));
  const newIds = useNewTaskIds(contract?.id);
  const providerInCall = useProviderInCall(contract?.id);
  const [videoOpen, setVideoOpen] = useState(false);

  if (!client) return hydrated ? <NotFound /> : <Loading />;

  return (
    <div className="mx-auto max-w-3xl space-y-6 sm:space-y-8">
      {/* Hello + where the project stands */}
      <section className="relative overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-bl from-indigo-50 via-white to-white p-5 shadow-sm sm:p-6">
        <h1 className="relative text-2xl font-extrabold leading-tight text-slate-900 sm:text-3xl">
          שלום {client.contactName} 👋
        </h1>
        <p className="relative mt-1 text-sm text-slate-500">
          האזור האישי של {client.name} · ליווי עם {provider.name}
        </p>
        {contract && <WhereWeAre contractId={contract.id} />}
      </section>

      {!contract ? (
        <p className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
          עדיין לא הוגדרה חבילת ליווי עבורך.
        </p>
      ) : (
        <>
          {/* Video: the loud banner while she's waiting, or the live call once the client joins. */}
          {videoOpen ? (
            <PortalVideoPanel contractId={contract.id} providerInCall={providerInCall} onClose={() => setVideoOpen(false)} />
          ) : (
            providerInCall && <PortalCallBanner onJoin={() => setVideoOpen(true)} />
          )}

          {/* What's waiting for me now */}
          <PortalWaiting contractId={contract.id} />

          {/* Stages → meetings → tasks */}
          <section>
            <SectionTitle hint="לפי שלבים ופגישות — מה סוכם בכל פגישה ומה כבר בוצע" icon={<ListChecks className="size-4" />}>
              המשימות שלי
            </SectionTitle>
            <PortalStages contractId={contract.id} newIds={newIds} />
          </section>

          {/* Balance — meters only; no price, no hourly rate. */}
          <section>
            <SectionTitle hint="כמה פגישות ושעות נשארו בחבילה" icon={<Gauge className="size-4" />}>
              היתרה שלי
            </SectionTitle>
            <div className="rounded-3xl bg-gradient-to-b from-indigo-50/80 to-slate-50 p-2 ring-1 ring-indigo-100 sm:p-3">
              <QuotaMeters contractId={contract.id} audience="client" />
            </div>
          </section>

          {/* Manual way into a video call (fallback when no banner shows). */}
          {!videoOpen && <PortalVideoFallback onOpen={() => setVideoOpen(true)} />}

          {/* Change of service mode. Swap components render their own cards — no wrapper card here. */}
          <section>
            <SectionTitle
              hint="למשל פגישת וידאו במקום פגישה פרונטלית. השינוי נכנס לתוקף רק אחרי ששני הצדדים מאשרים."
              icon={<ArrowLeftRight className="size-4" />}
            >
              שינוי אופן השירות
            </SectionTitle>
            <div className="space-y-3">
              <SwapApprovals contractId={contract.id} side="client" />
              <SwapRequestForm contractId={contract.id} requestedBy="client" />
            </div>
          </section>
        </>
      )}
    </div>
  );
}
