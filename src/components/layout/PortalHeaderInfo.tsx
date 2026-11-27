"use client";
// src/components/layout/PortalHeaderInfo.tsx — portal header: who this area belongs to and who the provider is.

import { useParams } from "next/navigation";
import { useAppStore } from "@/store/useAppStore";
import { selectClientByToken } from "@/store/selectors";
import { provider } from "@/data/mockData";

export function PortalHeaderInfo() {
  const { token } = useParams<{ token?: string }>();
  const clientName = useAppStore((s) => (token ? selectClientByToken(s, decodeURIComponent(token))?.name : undefined));
  if (!clientName) return null;

  return (
    <div className="flex min-w-0 items-center gap-2.5 text-end">
      <div className="min-w-0">
        <div className="truncate text-sm font-bold text-slate-900">{clientName}</div>
        <div className="truncate text-xs text-slate-500">בליווי {provider.name}</div>
      </div>
      <span
        className="grid size-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 text-sm font-extrabold text-white"
        aria-hidden
      >
        {clientName.slice(0, 2)}
      </span>
    </div>
  );
}
