"use client";
// src/components/layout/ProviderBreadcrumbs.tsx — "you are here" trail above every provider page
// except the dashboard. Derived from the pathname + store names, so pages don't need to pass anything.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeft, LayoutDashboard } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";

interface Crumb {
  label: string;
  href?: string;
}

function useCrumbs(pathname: string): Crumb[] | null {
  const parts = pathname.split("/").filter(Boolean); // ["provider", ...]
  const [, section, id] = parts;
  const clientId = section === "clients" && id && id !== "new" ? decodeURIComponent(id) : undefined;
  const pmId = section === "meeting" && id ? decodeURIComponent(id) : undefined;

  const clientName = useAppStore((s) => (clientId ? s.clients.find((c) => c.id === clientId)?.name : undefined));
  // Meeting page: planned meeting → stage → contract → client.
  const meetingJson = useAppStore((s) => {
    if (!pmId) return "";
    const pm = s.plannedMeetings.find((p) => p.id === pmId);
    const stage = pm ? s.stages.find((st) => st.id === pm.stageId) : undefined;
    const contract = stage ? s.contracts.find((c) => c.id === stage.contractId) : undefined;
    const client = contract ? s.clients.find((c) => c.id === contract.clientId) : undefined;
    return JSON.stringify({ title: pm?.title, clientId: client?.id, clientName: client?.name });
  });

  if (parts[0] !== "provider" || !section) return null;
  const root: Crumb = { label: "לוח בקרה", href: "/provider" };

  if (section === "template") return [root, { label: "תבנית שירות" }];
  if (section === "clients" && id === "new") return [root, { label: "לקוח חדש" }];
  if (clientId) return [root, { label: clientName ? `תיק לקוח: ${clientName}` : "תיק לקוח" }];
  if (pmId) {
    const m = (meetingJson ? JSON.parse(meetingJson) : {}) as { title?: string; clientId?: string; clientName?: string };
    return [
      root,
      ...(m.clientId ? [{ label: `תיק לקוח: ${m.clientName}`, href: `/provider/clients/${m.clientId}` }] : []),
      { label: m.title ? `פגישה: ${m.title}` : "פגישה" },
    ];
  }
  return null;
}

export function ProviderBreadcrumbs() {
  const pathname = usePathname();
  const crumbs = useCrumbs(pathname);
  if (!crumbs) return null;

  return (
    <nav aria-label="מיקום באתר" className="mb-3">
      <ol className="flex flex-wrap items-center gap-1 text-sm text-slate-500">
        {crumbs.map((c, i) => (
          <li key={i} className="flex min-w-0 items-center gap-1">
            {i > 0 && <ChevronLeft className="size-3.5 shrink-0 text-slate-400" aria-hidden />}
            {c.href ? (
              <Link href={c.href} className="flex items-center gap-1 font-medium text-primary hover:text-indigo-800 hover:underline">
                {i === 0 && <LayoutDashboard className="size-3.5" aria-hidden />}
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className="truncate font-semibold text-slate-800">
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
