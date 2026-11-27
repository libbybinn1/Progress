"use client";
// Demo step 1 — the service template: 3 quota types + default stages. Edits are local until "שמירה".
// The editor is hidden behind "עריכת התבנית" (TemplateEditorToggle); its logic is unchanged.

import { useState } from "react";
import { ArrowDown, ArrowUp, Pencil, Plus, RotateCcw, Save, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { newId, useAppStore } from "@/store/useAppStore";
import type { ServiceTemplate } from "@/types";

const UNIT_HE: Record<"meeting" | "hour", string> = { meeting: "פגישות", hour: "שעות" };

export function TemplateEditor({ onClose }: { onClose?: () => void } = {}) {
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
    <section className="rounded-2xl border border-slate-200 bg-white" aria-labelledby="tpl-edit-title">
      <div className="flex items-start gap-3 border-b border-slate-100 px-5 py-4">
        <div className="min-w-0 flex-1">
          <h2 id="tpl-edit-title" className="text-base font-bold text-slate-900">
            עריכת התבנית
          </h2>
          <p className="text-xs text-slate-500">שינויים חלים על לקוחות חדשים בלבד. לקוחות קיימים לא משתנים.</p>
        </div>
        {onClose && (
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X aria-hidden />
            סגירה
          </Button>
        )}
      </div>

      <div className="space-y-6 px-5 py-5">
        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-800">מכסות</h3>
          <ul className="divide-y divide-slate-100">
            {current.quotaTypes.map((q) => (
              <li key={q.key} className="flex items-center gap-3 py-2">
                <Label htmlFor={`quota-${q.key}`} className="sr-only">
                  שם המכסה
                </Label>
                <Input
                  id={`quota-${q.key}`}
                  value={q.labelHe}
                  onChange={(e) => renameQuota(q.key, e.target.value)}
                  aria-invalid={!q.labelHe.trim() || undefined}
                  className="min-w-0 flex-1"
                />
                <span className="w-14 shrink-0 text-xs text-slate-500">{UNIT_HE[q.unit]}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold text-slate-800">שלבים, לפי הסדר</h3>
          <ol className="divide-y divide-slate-100">
            {stages.map((s, i) => (
              <li key={s.id} className="flex items-center gap-2 py-2">
                <span className="w-5 shrink-0 text-center text-sm font-semibold tabular-nums text-slate-400">{i + 1}</span>
                <Input
                  value={s.title}
                  onChange={(e) => renameStage(s.id, e.target.value)}
                  aria-label={`שם שלב ${i + 1}`}
                  aria-invalid={!s.title.trim() || undefined}
                  className="min-w-0 flex-1"
                />
                <div className="flex shrink-0 items-center text-slate-400">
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
                    className="hover:text-rose-600"
                  >
                    <Trash2 />
                  </Button>
                </div>
              </li>
            ))}
          </ol>

          <form
            className="mt-2 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              addStage();
            }}
          >
            <Input
              value={newStageTitle}
              onChange={(e) => setNewStageTitle(e.target.value)}
              placeholder="שלב חדש, למשל: גיוס אשראי"
              aria-label="שם שלב חדש"
              className="min-w-0 flex-1"
            />
            <Button type="submit" variant="outline" disabled={!newStageTitle.trim()}>
              <Plus />
              הוספה
            </Button>
          </form>
        </div>
      </div>

      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 px-5 py-4 sm:flex-row sm:justify-end">
        <Button variant="ghost" onClick={() => setDraft(null)} disabled={!dirty}>
          <RotateCcw />
          ביטול השינויים
        </Button>
        <Button onClick={save} disabled={!dirty || hasEmpty}>
          <Save />
          שמירת התבנית
        </Button>
      </div>
    </section>
  );
}

/** "עריכת התבנית" button that reveals the editor in place. */
export function TemplateEditorToggle() {
  const [open, setOpen] = useState(false);
  if (open) return <TemplateEditor onClose={() => setOpen(false)} />;
  return (
    <div className="flex justify-center">
      <Button size="lg" onClick={() => setOpen(true)}>
        <Pencil />
        עריכת התבנית
      </Button>
    </div>
  );
}
