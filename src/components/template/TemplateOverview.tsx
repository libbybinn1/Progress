"use client";
// Explains the template concept: the fixed structure (blanks) next to one client's filled contract (seed ct-1).

import { ArrowLeft, FileCheck2, LayoutTemplate } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { useAppStore } from "@/store/useAppStore";

const UNIT_HE = { meeting: "פגישות", hour: "שעות" } as const;

function Chain({ items }: { items: { id: string; text: string; custom?: boolean }[] }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
      {items.map((it, i) => (
        <li key={it.id} className="flex items-center gap-1.5">
          <span
            className={
              it.custom
                ? "flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-xs text-amber-900"
                : "flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800"
            }
          >
            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-bold text-indigo-700">
              {i + 1}
            </span>
            {it.text}
            {it.custom && <span className="font-bold">· שלב מותאם</span>}
          </span>
          {i < items.length - 1 && <ArrowLeft className="size-3.5 shrink-0 text-slate-400" aria-hidden />}
        </li>
      ))}
    </ol>
  );
}

export function TemplateOverview() {
  const template = useAppStore((s) => s.serviceTemplate);
  const contract = useAppStore((s) => s.contracts.find((c) => c.id === "ct-1"));
  const client = useAppStore((s) => s.clients.find((c) => c.id === contract?.clientId));
  const allStages = useAppStore((s) => s.stages);

  const tStages = [...template.stages].sort((a, b) => a.order - b.order);
  const cStages = allStages.filter((s) => s.contractId === "ct-1").sort((a, b) => a.order - b.order);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
        <p className="font-bold">איך זה עובד?</p>
        <p className="mt-0.5">
          מגדירים פעם אחת את מבנה השירות. כל חוזה של לקוח חדש ימלא את המספרים — המבנה נשאר.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="rounded-xl border-indigo-200">
          <CardContent className="space-y-4">
            <div className="flex items-center gap-2">
              <LayoutTemplate className="size-5 text-indigo-600" aria-hidden />
              <h2 className="text-sm font-bold text-slate-900">התבנית שלך (קבועה)</h2>
            </div>
            <ul className="space-y-1.5">
              {template.quotaTypes.map((q) => (
                <li key={q.key} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
                  <span className="inline-block w-10 shrink-0 border-b-2 border-dashed border-slate-400 text-center text-slate-400">
                    __
                  </span>
                  <span>{q.labelHe}</span>
                  <Badge variant="secondary" className="ms-auto">
                    {UNIT_HE[q.unit]}
                  </Badge>
                </li>
              ))}
            </ul>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-slate-600">שלבי ברירת מחדל</p>
              <Chain items={tStages.map((s) => ({ id: s.id, text: s.title }))} />
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-xl border-emerald-200">
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <FileCheck2 className="size-5 text-emerald-600" aria-hidden />
              <h2 className="text-sm font-bold text-slate-900">החוזה ממלא — לקוח לדוגמה</h2>
              {client && <Badge variant="outline">{client.name}</Badge>}
            </div>
            {contract ? (
              <>
                <ul className="space-y-1.5">
                  {template.quotaTypes.map((q) => (
                    <li key={q.key} className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm">
                      <span className="inline-block w-10 shrink-0 text-center text-base font-bold text-emerald-700">
                        {contract.quotas[q.key] ?? "—"}
                      </span>
                      <span>{q.labelHe}</span>
                    </li>
                  ))}
                </ul>
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-slate-600">השלבים של הלקוח</p>
                  <Chain items={cStages.map((s) => ({ id: s.id, text: s.title, custom: s.isCustom }))} />
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-500">אין עדיין לקוח לדוגמה.</p>
            )}
          </CardContent>
        </Card>
      </div>
      <p className="text-center text-sm text-slate-600">אותו מבנה לכל הלקוחות — רק המספרים משתנים.</p>
    </div>
  );
}
