"use client";
// src/components/dashboard/ClientCards.tsx — the client list on /provider: one clean row per contract
// (initial · name · current stage + one status chip · ONE usage indicator · "פתח"). The full meters live in
// the client file. The whole row links to /provider/clients/<id> (stretched link); a blocked row is amber.

import Link from "next/link";
import { ExternalLink, Plus } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/store/useAppStore";
import { selectClient, selectContract, selectQuotaSummary } from "@/store/selectors";
import { StageStatusBadge } from "@/components/stages/StageStatusBadge";
import { cn } from "@/lib/utils";
import { selectCurrentStage } from "./dashboardHelpers";

interface TopUsage {
  label: string;
  percent: number;
}

/** The quota with the highest used % (quotas without a total are skipped). Built objects → JSON + parse. */
function useTopUsage(contractId: string): TopUsage | null {
  const json = useAppStore((s) => {
    let top: TopUsage | null = null;
    for (const q of selectQuotaSummary(s, contractId)) {
      if (q.total === null) continue;
      // Same rule as the meters: a total of 0 with usage counts as 100%; 0/0 as 0%.
      const p = q.total > 0 ? (q.percent ?? 0) : q.used > 0 ? 100 : 0;
      if (!top || p > top.percent) top = { label: q.labelHe, percent: p };
    }
    return top ? JSON.stringify(top) : "";
  });
  return json ? (JSON.parse(json) as TopUsage) : null;
}

function UsageIndicator({ usage }: { usage: TopUsage | null }) {
  if (!usage) return <span className="text-xs text-slate-400">אין מכסות</span>;
  const pct = Math.round(usage.percent);
  const tone = usage.percent >= 90 ? "rose" : usage.percent >= 70 ? "amber" : "ok"; // same thresholds as the meters
  return (
    <div className="w-full max-w-44">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="truncate text-slate-500">{usage.label}</span>
        <span
          className={cn(
            "shrink-0 font-bold tabular-nums",
            tone === "rose" ? "text-rose-600" : tone === "amber" ? "text-amber-700" : "text-slate-700",
          )}
        >
          {pct}%
        </span>
      </div>
      <div className="mt-1 h-1 overflow-hidden rounded-full bg-slate-200/70" aria-hidden>
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-500",
            tone === "rose" ? "bg-rose-500" : tone === "amber" ? "bg-amber-500" : "bg-indigo-500",
          )}
          style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
        />
      </div>
    </div>
  );
}

function ClientRow({ contractId }: { contractId: string }) {
  const contract = useAppStore((s) => selectContract(s, contractId));
  const client = useAppStore((s) => (contract ? selectClient(s, contract.clientId) : undefined));
  const stage = useAppStore((s) => selectCurrentStage(s, contractId));
  const usage = useTopUsage(contractId);

  if (!contract || !client) return null;
  const blocked = stage?.status === "blocked_by_client";
  const href = `/provider/clients/${client.id}`;

  return (
    <li
      className={cn(
        "relative grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-2 px-4 py-3.5 transition-colors duration-500 sm:px-5",
        "md:grid-cols-[minmax(0,1.3fr)_minmax(0,1.4fr)_minmax(0,1fr)_auto] md:gap-x-6",
        blocked ? "bg-amber-50 hover:bg-amber-100/70" : "hover:bg-slate-50",
      )}
    >
      {blocked && <span className="absolute inset-y-0 start-0 w-1 bg-amber-400" aria-hidden />}

      {/* Name: carries the stretched link, so the whole row is clickable. */}
      <div className="col-span-2 flex min-w-0 items-center gap-3 md:col-span-1">
        <span
          className="grid size-9 shrink-0 place-items-center rounded-full bg-indigo-50 text-sm font-bold text-primary"
          aria-hidden
        >
          {client.name.slice(0, 1)}
        </span>
        <div className="min-w-0">
          <Link
            href={href}
            className="block truncate font-semibold text-slate-900 after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
          >
            {client.name}
          </Link>
          <div className="truncate text-xs text-slate-500">{client.contactName}</div>
        </div>
      </div>

      {/* "פתח" + portal: end column (top row on mobile). */}
      <div className="relative z-10 col-start-3 row-start-1 flex items-center gap-1 justify-self-end md:col-start-4">
        <a
          href={`/portal/${client.portalToken}`}
          target="_blank"
          rel="noopener noreferrer"
          title="מה הלקוח רואה (נפתח בלשונית חדשה)"
          className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-white hover:text-primary"
        >
          <ExternalLink className="size-4" aria-hidden />
          <span className="sr-only">מה הלקוח רואה (נפתח בלשונית חדשה)</span>
        </a>
        <Link href={href} className="rounded-lg px-2 py-1 text-sm font-semibold text-primary hover:bg-indigo-50" tabIndex={-1}>
          פתח
        </Link>
      </div>

      <div className="col-span-3 flex min-w-0 flex-wrap items-center gap-2 md:col-span-1 md:col-start-2 md:row-start-1">
        {stage ? (
          <>
            <span className="truncate text-sm text-slate-700">{stage.title}</span>
            <StageStatusBadge status={stage.status} audience="provider" />
          </>
        ) : (
          <span className="text-sm text-slate-400">אין שלבים</span>
        )}
      </div>

      <div className="col-span-3 md:col-span-1 md:col-start-3 md:row-start-1">
        <UsageIndicator usage={usage} />
      </div>
    </li>
  );
}

export function ClientCards() {
  const contractIds = useAppStore(useShallow((s) => s.contracts.map((c) => c.id)));

  return (
    <section aria-labelledby="clients-heading">
      <h2 id="clients-heading" className="mb-3 text-base font-bold text-slate-900">
        לקוחות
        <span className="ms-2 text-sm font-normal text-slate-400 tabular-nums">{contractIds.length}</span>
      </h2>
      {contractIds.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-slate-300 p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">עדיין אין לקוחות</p>
          <p className="max-w-sm text-sm text-slate-500">מעלים חוזה, וה-AI ממלא את החבילה והשלבים.</p>
          <Link
            href="/provider/clients/new"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-primary hover:bg-indigo-50"
          >
            <Plus className="size-4" aria-hidden />
            לקוח חדש
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {contractIds.map((id) => (
            <ClientRow key={id} contractId={id} />
          ))}
        </ul>
      )}
    </section>
  );
}
