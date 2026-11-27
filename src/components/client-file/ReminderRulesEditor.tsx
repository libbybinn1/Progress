"use client";

// Reminder rules editor (spec p.10): the provider decides when her client gets a reminder,
// per quota type, by count ("כשנשארו X") or by percent ("כשניצל X%").
// Semantics (STATUS DECISIONs): count → fires when remaining ≤ X; percent → fires when used % ≥ X.
import { useId, useState } from "react";
import { Bell, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { newId, useAppStore } from "@/store/useAppStore";
import type { QuotaKey, ReminderRule } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ConfirmDialog } from "./ConfirmDialog";
import { describeReminderRule, formatAmount, QUOTA_LABEL_FALLBACK } from "./labels";

type Draft = Omit<ReminderRule, "id" | "threshold"> & { threshold: string };

function useQuotaMeta() {
  const quotaTypes = useAppStore((s) => s.serviceTemplate.quotaTypes);
  const meta = (key: QuotaKey) => {
    const qt = quotaTypes.find((q) => q.key === key);
    return {
      label: qt?.labelHe ?? QUOTA_LABEL_FALLBACK[key],
      unit: qt?.unit ?? (key === "consult_hours" ? "hour" : "meeting"),
    } as const;
  };
  return { quotaTypes, meta };
}

/** Suggested client message for a rule (used when the provider leaves the message empty). */
function suggestMessage(kind: ReminderRule["kind"], threshold: number, label: string, unit: "meeting" | "hour") {
  if (kind === "percent") return `ניצלת ${threshold}% מ${label}`;
  if (threshold <= 0) return `ה${label} בחבילה נגמרו`;
  return `${threshold === 1 ? "נשארה" : "נשארו"} לך עוד ${formatAmount(threshold, unit)} בחבילה`;
}

function RuleForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: Draft;
  submitLabel: string;
  onSubmit: (r: Omit<ReminderRule, "id">) => void;
  onCancel: () => void;
}) {
  const fid = useId();
  const { quotaTypes, meta } = useQuotaMeta();
  const [d, setD] = useState<Draft>(initial);
  const q = meta(d.quota);
  const n = Number(d.threshold);
  const valid =
    d.threshold.trim() !== "" && Number.isFinite(n) && (d.kind === "percent" ? n > 0 && n <= 100 : n >= 0);
  const suggested = valid ? suggestMessage(d.kind, n, q.label, q.unit) : "";
  const quotaItems = Object.fromEntries(quotaTypes.map((qt) => [qt.key, qt.labelHe]));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onSubmit({ quota: d.quota, kind: d.kind, threshold: n, messageHe: d.messageHe.trim() || suggested });
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3">
      <div className="space-y-1.5">
        <Label>על איזה סוג שירות?</Label>
        <Select items={quotaItems} value={d.quota} onValueChange={(v) => v && setD({ ...d, quota: v as QuotaKey })}>
          <SelectTrigger className="w-full bg-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {quotaTypes.map((qt) => (
              <SelectItem key={qt.key} value={qt.key}>
                {qt.labelHe}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <fieldset className="space-y-1.5">
        <legend className="mb-1.5 text-sm font-medium">מתי לשלוח?</legend>
        <div className="grid grid-cols-2 gap-2" role="radiogroup">
          {(
            [
              { kind: "count", title: "לפי מספר", hint: "כשנשארו X" },
              { kind: "percent", title: "לפי אחוז", hint: "כשניצל X%" },
            ] as const
          ).map((o) => (
            <button
              key={o.kind}
              type="button"
              role="radio"
              aria-checked={d.kind === o.kind}
              onClick={() => setD({ ...d, kind: o.kind })}
              className={cn(
                "rounded-lg border px-3 py-2 text-start transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
                d.kind === o.kind ? "border-indigo-500 bg-white ring-2 ring-indigo-200" : "border-slate-200 bg-white/60 hover:border-slate-300",
              )}
            >
              <span className="block text-sm font-bold text-slate-900">{o.title}</span>
              <span className="block text-xs text-muted-foreground">{o.hint}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 pt-1 text-sm">
          <Label htmlFor={`${fid}-th`} className="shrink-0 font-normal">
            {d.kind === "percent" ? "כשהלקוח ניצל" : "כשנשארו"}
          </Label>
          <Input
            id={`${fid}-th`}
            type="number"
            inputMode="decimal"
            min={0}
            max={d.kind === "percent" ? 100 : undefined}
            step={d.kind === "percent" ? 1 : q.unit === "hour" ? 0.5 : 1}
            value={d.threshold}
            onChange={(e) => setD({ ...d, threshold: e.target.value })}
            className="w-20 bg-white"
          />
          <span className="text-slate-700">
            {d.kind === "percent" ? `% מ${q.label}` : `${q.unit === "hour" ? "שעות" : "פגישות"} או פחות`}
          </span>
        </div>
      </fieldset>

      <div className="space-y-1.5">
        <Label htmlFor={`${fid}-msg`}>ההודעה שהלקוח יקבל</Label>
        <Input
          id={`${fid}-msg`}
          value={d.messageHe}
          onChange={(e) => setD({ ...d, messageHe: e.target.value })}
          placeholder={suggested || "לדוגמה: נשארו לך עוד 2 פגישות בחבילה"}
          className="bg-white"
        />
        {!d.messageHe.trim() && suggested && <p className="text-xs text-muted-foreground">אם תשאירי ריק, תישלח ההודעה המוצעת.</p>}
      </div>

      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={!valid}>
          {submitLabel}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          ביטול
        </Button>
      </div>
    </form>
  );
}

function RuleRow({ rule, index, onSave, onDelete }: { rule: ReminderRule; index: number; onSave: (r: ReminderRule) => void; onDelete: () => void }) {
  const { meta } = useQuotaMeta();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const q = meta(rule.quota);

  if (editing) {
    return (
      <li>
        <RuleForm
          initial={{ quota: rule.quota, kind: rule.kind, threshold: String(rule.threshold), messageHe: rule.messageHe }}
          submitLabel="שמירה"
          onCancel={() => setEditing(false)}
          onSubmit={(r) => {
            onSave({ ...r, id: rule.id });
            setEditing(false);
          }}
        />
      </li>
    );
  }

  return (
    <li className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5">
      <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-indigo-600" aria-hidden>
        <Bell className="size-4" />
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <span>
            כלל {index} · {rule.kind === "percent" ? "לפי אחוז" : "לפי מספר"}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700 ring-1 ring-emerald-200">
            <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden /> פעיל
          </span>
        </div>
        <p className="font-medium text-slate-900">{describeReminderRule(rule, q.label, q.unit)}</p>
        <p className="text-xs text-slate-600">נשלחת ללקוח תזכורת: ״{rule.messageHe}״</p>
      </div>
      <div className="flex shrink-0 gap-0.5">
        <Button size="icon-sm" variant="ghost" aria-label="עריכת הכלל" title="עריכה" onClick={() => setEditing(true)}>
          <Pencil aria-hidden />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
          aria-label="מחיקת הכלל"
          title="מחיקה"
          onClick={() => setConfirming(true)}
        >
          <Trash2 aria-hidden />
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="למחוק את הכלל?"
        description="הלקוח לא יקבל יותר את התזכורת הזו."
        confirmLabel="מחיקה"
        onConfirm={onDelete}
      />
    </li>
  );
}

export function ReminderRulesEditor() {
  const rules = useAppStore((s) => s.reminderRules);
  const setReminderRules = useAppStore((s) => s.setReminderRules);
  const quotaTypes = useAppStore((s) => s.serviceTemplate.quotaTypes);
  const [adding, setAdding] = useState(false);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-bold">תזכורות ללקוח — את קובעת מתי</CardTitle>
        <CardDescription>לכל סוג שירות, לפי מספר או לפי אחוז. הכללים חלים על כל הלקוחות שלך.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {rules.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-200 px-3 py-3 text-sm text-muted-foreground">
            אין כללים. הלקוח לא יקבל תזכורות עד שתוסיפי כלל.
          </p>
        ) : (
          <ul className="space-y-2">
            {rules.map((r, i) => (
              <RuleRow
                key={r.id}
                rule={r}
                index={i + 1}
                onSave={(next) => {
                  setReminderRules(rules.map((x) => (x.id === r.id ? next : x)));
                  toast.success("הכלל עודכן");
                }}
                onDelete={() => {
                  setReminderRules(rules.filter((x) => x.id !== r.id));
                  toast.success("הכלל נמחק");
                }}
              />
            ))}
          </ul>
        )}

        {adding ? (
          <RuleForm
            initial={{ quota: quotaTypes[0]?.key ?? "consult_hours", kind: "count", threshold: "", messageHe: "" }}
            submitLabel="הוספת הכלל"
            onCancel={() => setAdding(false)}
            onSubmit={(r) => {
              setReminderRules([...rules, { ...r, id: newId("r") }]);
              toast.success("הכלל נוסף");
              setAdding(false);
            }}
          />
        ) : (
          <Button variant="outline" onClick={() => setAdding(true)}>
            <Plus aria-hidden /> הוספת כלל
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
