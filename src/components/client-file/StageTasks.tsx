"use client";

// "משימות שנגזרו ללקוח" column of a stage (spec p.7–8): every task shows the meeting it came from.
// The provider can edit, delete or add a task in each stage. Stage blocking is recomputed by the store.
import { useId, useState } from "react";
import { Check, Lock, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { cn } from "@/lib/utils";
import { formatDateHe } from "@/lib/format";
import { useAppStore } from "@/store/useAppStore";
import { selectMeetingsForStage, selectTasksForStage } from "@/store/selectors";
import type { Meeting, PlannedMeeting, Task } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog } from "./ConfirmDialog";
import { MODE_META } from "./labels";

const NO_MEETING = "none";

/** "<meeting title> · <mode>" for a meeting, using its planned meeting's title. */
function meetingLabel(m: Meeting, planned: PlannedMeeting[]): string {
  const pm = m.plannedMeetingId ? planned.find((p) => p.id === m.plannedMeetingId) : undefined;
  return `${pm?.title ?? "פגישה"} · ${MODE_META[m.mode].label}`;
}

function useMeetingLookup() {
  const meetings = useAppStore((s) => s.meetings);
  const planned = useAppStore((s) => s.plannedMeetings);
  return (meetingId?: string) => {
    if (!meetingId) return undefined;
    const m = meetings.find((x) => x.id === meetingId);
    return m ? meetingLabel(m, planned) : undefined;
  };
}

// ---------- form (add + edit) ----------

interface TaskDraft {
  title: string;
  dueDate: string; // YYYY-MM-DD or ""
  isBlocking: boolean;
  owner: Task["owner"];
  meetingId: string; // NO_MEETING or id
}

function TaskForm({
  stageId,
  initial,
  showOwner,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  stageId: string;
  initial: TaskDraft;
  showOwner: boolean;
  submitLabel: string;
  onSubmit: (d: TaskDraft) => void;
  onCancel: () => void;
}) {
  const [d, setD] = useState<TaskDraft>(initial);
  const stageMeetings = useAppStore(useShallow((s) => selectMeetingsForStage(s, stageId)));
  const planned = useAppStore((s) => s.plannedMeetings);
  const meetingItems: Record<string, string> = { [NO_MEETING]: "ללא — משימה ידנית" };
  for (const m of stageMeetings) meetingItems[m.id] = meetingLabel(m, planned);
  const ownerItems = { client: "הלקוח", provider: "אני (היועצת)" };
  const fid = useId();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!d.title.trim()) return;
    onSubmit({ ...d, title: d.title.trim() });
  };

  return (
    <form onSubmit={submit} className="space-y-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-3">
      <div className="space-y-1.5">
        <Label htmlFor={`task-title-${fid}`}>מה צריך לעשות?</Label>
        <Input
          id={`task-title-${fid}`}
          value={d.title}
          onChange={(e) => setD({ ...d, title: e.target.value })}
          placeholder="לדוגמה: לשלוח מחירון ספקים"
          className="bg-white"
          autoFocus
        />
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {showOwner && (
          <div className="space-y-1.5">
            <Label>באחריות</Label>
            <Select
              items={ownerItems}
              value={d.owner}
              onValueChange={(v) => v && setD({ ...d, owner: v as Task["owner"], isBlocking: v === "client" && d.isBlocking })}
            >
              <SelectTrigger className="w-full bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="client">{ownerItems.client}</SelectItem>
                <SelectItem value="provider">{ownerItems.provider}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor={`task-due-${fid}`}>תאריך יעד (לא חובה)</Label>
          <Input
            id={`task-due-${fid}`}
            type="date"
            value={d.dueDate}
            onChange={(e) => setD({ ...d, dueDate: e.target.value })}
            className="bg-white"
          />
        </div>
        <div className="space-y-1.5">
          <Label>נגזר מפגישה</Label>
          <Select items={meetingItems} value={d.meetingId} onValueChange={(v) => setD({ ...d, meetingId: (v as string | null) ?? NO_MEETING })}>
            <SelectTrigger className="w-full bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_MEETING}>{meetingItems[NO_MEETING]}</SelectItem>
              {stageMeetings.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {meetingItems[m.id]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {d.owner === "client" && (
        <label className="flex cursor-pointer items-center gap-3 rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200">
          <Switch checked={d.isBlocking} onCheckedChange={(v) => setD({ ...d, isBlocking: v })} />
          <span className="text-sm">
            <span className="font-medium text-slate-900">חוסם את השלב</span>
            <span className="block text-xs text-muted-foreground">השלב ימתין עד שהלקוח יסיים את המשימה</span>
          </span>
        </label>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={!d.title.trim()}>
          {submitLabel}
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
          ביטול
        </Button>
      </div>
    </form>
  );
}

// ---------- row ----------

function TaskRow({ task, sourceLabel }: { task: Task; sourceLabel?: string }) {
  const setTaskStatus = useAppStore((s) => s.setTaskStatus);
  const updateTask = useAppStore((s) => s.updateTask);
  const deleteTask = useAppStore((s) => s.deleteTask);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const done = task.status === "done";
  const isProvider = task.owner === "provider";

  if (editing) {
    return (
      <li className="py-2">
        <TaskForm
          stageId={task.stageId}
          initial={{
            title: task.title,
            dueDate: task.dueDate?.slice(0, 10) ?? "",
            isBlocking: task.isBlocking,
            owner: task.owner,
            meetingId: task.meetingId ?? NO_MEETING,
          }}
          showOwner={false}
          submitLabel="שמירה"
          onCancel={() => setEditing(false)}
          onSubmit={(d) => {
            updateTask(task.id, {
              title: d.title,
              dueDate: d.dueDate || undefined,
              isBlocking: task.owner === "client" && d.isBlocking,
              meetingId: d.meetingId === NO_MEETING ? undefined : d.meetingId,
            });
            toast.success("המשימה עודכנה");
            setEditing(false);
          }}
        />
      </li>
    );
  }

  return (
    <li className="group flex items-start gap-2.5 py-2.5">
      {isProvider ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          aria-label={done ? `סימון "${task.title}" כפתוחה` : `סימון "${task.title}" כבוצעה`}
          onClick={() => setTaskStatus(task.id, done ? "todo" : "done")}
          className={cn(
            "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
            done ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-400 bg-white hover:border-indigo-600",
          )}
        >
          {done && <Check className="size-3.5" aria-hidden />}
        </button>
      ) : (
        // DECISION: only the client completes client tasks (in the portal); here it is a status mark.
        <span
          aria-hidden
          className={cn(
            "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2",
            done ? "border-emerald-600 bg-emerald-600 text-white" : task.isBlocking ? "border-amber-500 bg-white" : "border-slate-300 bg-white",
          )}
        >
          {done && <Check className="size-3.5" strokeWidth={3} />}
        </span>
      )}
      <div className="min-w-0 flex-1 space-y-1">
        <p className={cn("text-sm font-medium text-slate-900", done && "font-normal text-muted-foreground line-through")}>
          {task.title}
        </p>
        <p className="text-xs text-muted-foreground">
          {sourceLabel ? <>נגזר מ: {sourceLabel}</> : "נוספה ידנית"}
        </p>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className={done ? "text-emerald-700" : "text-slate-600"}>{done ? "בוצעה" : "פתוחה"}</span>
          {task.dueDate && <span className="text-muted-foreground">· עד {formatDateHe(task.dueDate)}</span>}
          {task.isBlocking && !done && (
            <Badge className="border-amber-300 bg-amber-100 font-bold text-amber-800">
              <Lock aria-hidden /> חוסם את השלב
            </Badge>
          )}
          {task.source === "ai" && (
            <Badge variant="outline" className="border-indigo-200 bg-indigo-50 text-indigo-700">
              <Sparkles aria-hidden />
              זוהה מהתמלול
            </Badge>
          )}
        </div>
      </div>
      <div className="flex shrink-0 gap-0.5">
        <Button size="icon-sm" variant="ghost" aria-label={`עריכת המשימה "${task.title}"`} title="עריכה" onClick={() => setEditing(true)}>
          <Pencil aria-hidden />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
          aria-label={`מחיקת המשימה "${task.title}"`}
          title="מחיקה"
          onClick={() => setConfirming(true)}
        >
          <Trash2 aria-hidden />
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="למחוק את המשימה?"
        description={`"${task.title}" תימחק גם מהפורטל של הלקוח.`}
        confirmLabel="מחיקה"
        onConfirm={() => {
          deleteTask(task.id);
          toast.success("המשימה נמחקה");
        }}
      />
    </li>
  );
}

// ---------- column ----------

export function StageTasks({ stageId, contractId, canAdd }: { stageId: string; contractId: string; canAdd: boolean }) {
  const clientTasks = useAppStore(useShallow((s) => selectTasksForStage(s, stageId, "client")));
  const providerTasks = useAppStore(useShallow((s) => selectTasksForStage(s, stageId, "provider")));
  const addTasks = useAppStore((s) => s.addTasks);
  const lookup = useMeetingLookup();
  const [adding, setAdding] = useState(false);

  return (
    <div className="space-y-3">
      {clientTasks.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-200 px-3 py-3 text-xs text-muted-foreground">
          עדיין אין משימות. הן ייווצרו מתמלול הפגישות, או שאפשר להוסיף ידנית.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {clientTasks.map((t) => (
            <TaskRow key={t.id} task={t} sourceLabel={lookup(t.meetingId)} />
          ))}
        </ul>
      )}

      {providerTasks.length > 0 && (
        <div className="rounded-xl bg-slate-50 px-3 py-1 ring-1 ring-slate-100">
          <h5 className="pt-2 text-xs font-bold text-slate-600">המשימות שלי בשלב</h5>
          <ul className="divide-y divide-slate-200/70">
            {providerTasks.map((t) => (
              <TaskRow key={t.id} task={t} sourceLabel={lookup(t.meetingId)} />
            ))}
          </ul>
        </div>
      )}

      {adding ? (
        <TaskForm
          stageId={stageId}
          initial={{ title: "", dueDate: "", isBlocking: false, owner: "client", meetingId: NO_MEETING }}
          showOwner
          submitLabel="הוספת המשימה"
          onCancel={() => setAdding(false)}
          onSubmit={(d) => {
            addTasks([
              {
                contractId,
                stageId,
                meetingId: d.meetingId === NO_MEETING ? undefined : d.meetingId,
                owner: d.owner,
                title: d.title,
                dueDate: d.dueDate || undefined,
                status: "todo",
                isBlocking: d.owner === "client" && d.isBlocking,
                source: "manual",
              },
            ]);
            toast.success(d.owner === "client" ? "המשימה נוספה לפורטל הלקוח" : "המשימה נוספה");
            setAdding(false);
          }}
        />
      ) : (
        canAdd && (
          <Button size="sm" variant="ghost" className="text-indigo-700" onClick={() => setAdding(true)}>
            <Plus aria-hidden /> הוספת משימה
          </Button>
        )
      )}
    </div>
  );
}
