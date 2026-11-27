"use client";
// src/components/dashboard/WelcomeStrip.tsx — the dashboard heading: greeting, one short line, ONE primary action.
// The next recording is a quiet text link in the subtitle (the client file has the full "start meeting" button).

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
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">שלום {firstName}</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          {next ? (
            <>
              הפגישה הבאה:{" "}
              <Link
                href={`/provider/meeting/${next.pmId}`}
                className="inline-flex items-center gap-1 font-medium text-primary hover:text-indigo-800 hover:underline"
              >
                <Mic className="size-3.5" aria-hidden />
                {next.client} · {next.title}
              </Link>
            </>
          ) : (
            "כל הלקוחות שלך, איפה כל אחד עומד ומה מחכה לך."
          )}
        </p>
      </div>
      <Link
        href="/provider/clients/new"
        className="flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground shadow-sm hover:bg-primary/85 max-sm:w-full max-sm:justify-center"
      >
        <Plus className="size-4" aria-hidden />
        לקוח חדש
      </Link>
    </div>
  );
}
