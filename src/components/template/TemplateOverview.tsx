"use client";
// Explains the template concept: the fixed structure (blanks) next to one client's filled contract (seed ct-1).
// Two clean lists side by side in one card — no nested boxes.

import type { ReactNode } from "react";
import { useAppStore } from "@/store/useAppStore";
import { cn } from "@/lib/utils";

const UNIT_HE = { meeting: "פגישות", hour: "שעות" } as const;

function StageList({ items }: { items: { id: string; text: string; custom?: boolean }[] }) {
  return (
    <ol className="space-y-1.5">
      {items.map((it, i) => (
        <li key={it.id} className="flex items-baseline gap-2 text-sm text-slate-700">
          <span className="w-4 shrink-0 text-xs font-semibold tabular-nums text-slate-400">{i + 1}.</span>
          <span className="min-w-0">{it.text}</span>
          {it.custom && <span className="shrink-0 text-xs font-semibold text-amber-700">· ללקוח הזה בלבד</span>}
        </li>
      ))}
    </ol>
  );
}

function Column({ title, sub, children, className }: { title: string; sub?: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-4 p-5", className)}>
      <div>
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
        {sub && <p className="text-xs text-slate-500">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

function ListLabel({ children }: { children: ReactNode }) {
  return <p className="mb-1.5 text-xs font-semibold text-slate-500">{children}</p>;
}

export function TemplateOverview() {
  const template = useAppStore((s) => s.serviceTemplate);
  const contract = useAppStore((s) => s.contracts.find((c) => c.id === "ct-1"));
  const client = useAppStore((s) => s.clients.find((c) => c.id === contract?.clientId));
  const allStages = useAppStore((s) => s.stages);

  const tStages = [...template.stages].sort((a, b) => a.order - b.order);
  const cStages = allStages.filter((s) => s.contractId === "ct-1").sort((a, b) => a.order - b.order);

  return (
    <div className="grid overflow-hidden rounded-2xl border border-slate-200 bg-white md:grid-cols-2">
      <Column title="התבנית" sub="קבועה לכל הלקוחות">
        <div>
          <ListLabel>מכסות</ListLabel>
          <ul className="divide-y divide-slate-100">
            {template.quotaTypes.map((q) => (
              <li key={q.key} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span className="text-slate-800">{q.labelHe}</span>
                <span className="text-slate-400">
                  <span className="me-1 inline-block h-3 w-8 border-b border-dashed border-slate-300 align-baseline" aria-label="ריק">
                    &nbsp;
                  </span>{" "}
                  {UNIT_HE[q.unit]}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <ListLabel>שלבים</ListLabel>
          <StageList items={tStages.map((s) => ({ id: s.id, text: s.title }))} />
        </div>
      </Column>

      <Column
        title={client ? `החוזה של ${client.name}` : "חוזה של לקוח"}
        sub="דוגמה: החוזה ממלא את המספרים"
        className="border-t border-slate-100 bg-slate-50/50 md:border-s md:border-t-0"
      >
        {contract ? (
          <>
            <div>
              <ListLabel>מכסות</ListLabel>
              <ul className="divide-y divide-slate-100">
                {template.quotaTypes.map((q) => (
                  <li key={q.key} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="text-slate-800">{q.labelHe}</span>
                    <span className="text-slate-500">
                      <span className="font-bold tabular-nums text-emerald-700">{contract.quotas[q.key] ?? "—"}</span>{" "}
                      {UNIT_HE[q.unit]}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <ListLabel>שלבים</ListLabel>
              <StageList items={cStages.map((s) => ({ id: s.id, text: s.title, custom: s.isCustom }))} />
            </div>
          </>
        ) : (
          <p className="text-sm text-slate-500">אין עדיין לקוח לדוגמה.</p>
        )}
      </Column>
    </div>
  );
}
