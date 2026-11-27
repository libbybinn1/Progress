"use client";
// src/components/dashboard/WelcomeStrip.tsx — the dashboard's heading: greeting, what this screen is, primary actions.

import Link from "next/link";
import { Mic, Plus } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { provider } from "@/data/mockData";
import { isContractActive, selectNextPlannedMeetingId } from "./dashboardHelpers";

const firstName = provider.name.split(" ")[0];

export function WelcomeStrip() {
  // First active contract (seed order) that has an open planned meeting in its current stage.
  const nextJson = useAppStore((s) => {
    for (const c of s.contracts) {
      if (!isContractActive(s, c.id)) continue;
      const pmId = selectNextPlannedMeetingId(s, c.id);
      if (!pmId) continue;
      return JSON.stringify({
        pmId,
        title: s.plannedMeetings.find((p) => p.id === pmId)?.title ?? "",
        client: s.clients.find((cl) => cl.id === c.clientId)?.name ?? "",
      });
    }
    return "";
  });
  const next = nextJson ? (JSON.parse(nextJson) as { pmId: string; title: string; client: string }) : null;

  return (
    <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0">
        <div className="text-xs font-semibold text-primary">לוח בקרה</div>
        <h1 className="mt-0.5 text-2xl font-bold text-slate-900">שלום {firstName} 👋</h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
          כאן רואים את כל הלקוחות במסך אחד: כמה נוצל מכל חבילה, באיזה שלב כל לקוח, ואצל מי הכדור.
        </p>
      </div>
      <div className="flex flex-wrap items-stretch gap-2 sm:flex-nowrap">
        <Link
          href="/provider/clients/new"
          className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-sm hover:bg-primary/85 sm:flex-none"
        >
          <Plus className="size-4" aria-hidden />
          לקוח חדש
        </Link>
        {next && (
          <Link
            href={`/provider/meeting/${next.pmId}`}
            className="flex flex-1 flex-col items-center rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-1.5 text-primary hover:bg-indigo-100 sm:flex-none"
          >
            <span className="flex items-center gap-1.5 whitespace-nowrap text-sm font-bold">
              <Mic className="size-4" aria-hidden />
              התחל פגישה
            </span>
            <span className="max-w-56 truncate text-[11px] text-indigo-700/80">
              {next.client} · {next.title}
            </span>
          </Link>
        )}
      </div>
    </div>
  );
}
