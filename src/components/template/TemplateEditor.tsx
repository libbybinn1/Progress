"use client";
// Demo step 1 — the service template: 3 quota types + default stages. Edits are local until "שמירה".

import { useState } from "react";
import { ArrowDown, ArrowUp, Info, Plus, RotateCcw, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { newId, useAppStore } from "@/store/useAppStore";
import type { ServiceTemplate } from "@/types";

const UNIT_HE: Record<"meeting" | "hour", string> = { meeting: "פגישות", hour: "שעות" };

export function TemplateEditor() {
  const template = useAppStore((s) => s.serviceTemplate);
  const setTemplate = useAppStore((s) => s.setTemplate);
  // DECISION: the draft is null until the first edit, so the screen follows the (late-hydrated) store
  // and cross-tab updates until the provider starts editing.
  const [draft, setDraft] = useState<ServiceTemplate | null>(null);
  const [newStageTitle, setNewStageTitle] = useState("");

  const current = draft ?? template;
  const stages = [...current.stages].sort((a, b) => a.order - b.order);
  const dirty = draft !== null;

  const edit = (fn: (t: ServiceTemplate) => ServiceTemplate) => setDraft((d) => fn(d ?? template));
  const withStages = (t: ServiceTemplate, list: ServiceTemplate["stages"]) => ({
    ...t,
    stages: list.map((s, i) => ({ ...s, order: i + 1 })),
  });

  const renameQuota = (key: string, labelHe: string) =>
    edit((t) => ({ ...t, quotaTypes: t.quotaTypes.map((q) => (q.key === key ? { ...q, labelHe } : q)) }));

  const renameStage = (id: string, title: string) =>
    edit((t) => withStages(t, stages.map((s) => (s.id === id ? { ...s, title } : s))));

  const moveStage = (index: number, delta: -1 | 1) =>
    edit((t) => {
      const list = [...stages];
      const target = index + delta;
      if (target < 0 || target >= list.length) return t;
      [list[index], list[target]] = [list[target], list[index]];
      return withStages(t, list);
    });

  const removeStage = (id: string) => edit((t) => withStages(t, stages.filter((s) => s.id !== id)));

  const addStage = () => {
    const title = newStageTitle.trim();
    if (!title) return;
    edit((t) => withStages(t, [...stages, { id: newId("tst"), order: stages.length + 1, title }]));
    setNewStageTitle("");
  };

  const hasEmpty =
    current.quotaTypes.some((q) => !q.labelHe.trim()) || stages.some((s) => !s.title.trim()) || stages.length === 0;

  const save = () => {
    if (!draft || hasEmpty) return;
    setTemplate({
      ...draft,
      quotaTypes: draft.quotaTypes.map((q) => ({ ...q, labelHe: q.labelHe.trim() })),
      stages: withStages(draft, stages.map((s) => ({ ...s, title: s.title.trim() }))).stages,
    });
    setDraft(null);
    toast.success("התבנית נשמרה");
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold text-slate-900">עריכת התבנית</h2>
        <p className="text-sm text-slate-600">משנים שמות ושלבים כאן, ואז שומרים. שום דבר לא משתנה עד הלחיצה על שמירה.</p>
      </div>
      <div className="flex items-start gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        <p>שינויים בתבנית חלים על לקוחות חדשים בלבד. לקוחות קיימים שומרים על השלבים והמכסות שלהם.</p>
      </div>

      <Card className="rounded-xl">
        <CardHeader>
          <CardTitle>{current.name}</CardTitle>
          <CardDescription>סוגי מכסות — מה נספר בכל חבילת ליווי</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="grid gap-3 sm:grid-cols-3">
            {current.quotaTypes.map((q) => (
              <li key={q.key} className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor={`quota-${q.key}`} className="text-xs text-slate-600">
                    שם המכסה
                  </Label>
                  <Badge variant="secondary">יחידה: {UNIT_HE[q.unit]}</Badge>
                </div>
                <Input
                  id={`quota-${q.key}`}
                  value={q.labelHe}
                  onChange={(e) => renameQuota(q.key, e.target.value)}
                  aria-invalid={!q.labelHe.trim() || undefined}
                  className="bg-white"
                />
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card className="rounded-xl">
        <CardHeader>
          <CardTitle>שלבי ברירת מחדל</CardTitle>
          <CardDescription>כל לקוח חדש מקבל את השלבים האלה, לפי הסדר</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <ol className="space-y-2">
            {stages.map((s, i) => (
              <li key={s.id} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-700">
                  {i + 1}
                </span>
                <Input
                  value={s.title}
                  onChange={(e) => renameStage(s.id, e.target.value)}
                  aria-label={`שם שלב ${i + 1}`}
                  aria-invalid={!s.title.trim() || undefined}
                  className="min-w-0 flex-1"
                />
                <div className="flex shrink-0 items-center gap-0.5">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => moveStage(i, -1)}
                    disabled={i === 0}
                    aria-label="העבר למעלה"
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => moveStage(i, 1)}
                    disabled={i === stages.length - 1}
                    aria-label="העבר למטה"
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeStage(s.id)}
                    disabled={stages.length <= 1}
                    aria-label="מחק שלב"
                    className="text-rose-600 hover:text-rose-700"
                  >
                    <Trash2 />
                  </Button>
                </div>
              </li>
            ))}
          </ol>

          <form
            className="flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              addStage();
            }}
          >
            <Input
              value={newStageTitle}
              onChange={(e) => setNewStageTitle(e.target.value)}
              placeholder="שם שלב חדש, למשל: גיוס אשראי"
              aria-label="שם שלב חדש"
              className="min-w-0 flex-1"
            />
            <Button type="submit" variant="outline" disabled={!newStageTitle.trim()}>
              <Plus />
              הוספת שלב
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={() => setDraft(null)} disabled={!dirty}>
          <RotateCcw />
          ביטול
        </Button>
        <Button onClick={save} disabled={!dirty || hasEmpty} size="lg">
          <Save />
          שמירת התבנית
        </Button>
      </div>
    </div>
  );
}
