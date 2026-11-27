"use client";

// One stage row of the client hub (spec p.7). Collapsed: number · title · status chip · short summary.
// Expanded (default for the current stage): one column — "פגישות" rows, then task rows, then quiet add links.
import { useState } from "react";
import { Check, ChevronDown, Pause, Plus } from "lucide-react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { selectPlannedMeetingsForStage, selectTasksForStage } from "@/store/selectors";
import type { MeetingMode, Stage } from "@/types";
import { StageStatusBadge } from "@/components/stages/StageStatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MODE_OPTIONS } from "./labels";
import { PlannedMeetingItem } from "./PlannedMeetingItem";
import { StageTasks } from "./StageTasks";

function AddPlannedMeetingForm({ stageId, onDone }: { stageId: string; onDone: () => void }) {
  const addPlannedMeeting = useAppStore((s) => s.addPlannedMeeting);
  const [title, setTitle] = useState("");
  const [mode, setMode] = useState<MeetingMode>("video");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    addPlannedMeeting({ stageId, title: t, mode, done: false });
    toast.success(`הפגישה "${t}" נוספה לשלב`);
    onDone();
  };

  return (
    <form onSubmit={submit} className="my-2 flex flex-col gap-2 rounded-xl bg-slate-50 p-3 sm:flex-row sm:items-end">
      <div className="flex-1 space-y-1.5">
        <Label htmlFor={`pm-title-${stageId}`}>שם הפגישה</Label>
        <Input
          id={`pm-title-${stageId}`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="לדוגמה: פגישת מעקב"
          className="bg-white"
          autoFocus
        />
      </div>
      <div className="space-y-1.5">
        <Label>אופן</Label>
        <Select items={MODE_OPTIONS} value={mode} onValueChange={(v) => v && setMode(v as MeetingMode)}>
          <SelectTrigger className="w-full bg-white sm:w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(MODE_OPTIONS) as MeetingMode[]).map((m) => (
              <SelectItem key={m} value={m}>
                {MODE_OPTIONS[m]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={!title.trim()}>
          הוספה
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>
          ביטול
        </Button>
      </div>
    </form>
  );
}

const count = (n: number, one: string, many: string) => (n === 1 ? one : `${n} ${many}`);

/** Quiet text link used at the end of an expanded stage. */
function QuietLink({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-sm font-medium text-indigo-700 hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <Plus className="size-3.5" aria-hidden />
      {children}
    </button>
  );
}

export function StageCard({
  stage,
  index,
  nextStage,
  isFirstUpcoming,
}: {
  stage: Stage;
  index: number;
  nextStage?: Stage;
  isFirstUpcoming: boolean;
}) {
  const planned = useAppStore(useShallow((s) => selectPlannedMeetingsForStage(s, stage.id)));
  const tasks = useAppStore(useShallow((s) => selectTasksForStage(s, stage.id)));
  const setStageStatus = useAppStore((s) => s.setStageStatus);
  const [addingMeeting, setAddingMeeting] = useState(false);
  const [addingTask, setAddingTask] = useState(false);

  const blocked = stage.status === "blocked_by_client";
  const completed = stage.status === "completed";
  const active = stage.status === "active";
  const current = active || blocked;
  // DECISION: the current stage is open by default and follows status changes until the user toggles it.
  const [openOverride, setOpenOverride] = useState<boolean | null>(null);
  const open = openOverride ?? current;

  const nextPlannedId = current ? planned.find((p) => !p.done)?.id : undefined;
  const doneMeetings = planned.filter((p) => p.done).length;
  const openTasks = tasks.filter((t) => t.status === "todo").length;
  const openBlockers = tasks.filter((t) => t.owner === "client" && t.isBlocking && t.status === "todo");

  const summary = [
    planned.length === 0
      ? "אין פגישות"
      : completed
        ? count(doneMeetings, "פגישה אחת", "פגישות")
        : `${doneMeetings}/${planned.length} פגישות`,
    openTasks > 0 ? count(openTasks, "משימה פתוחה אחת", "משימות פתוחות") : tasks.length > 0 ? "כל המשימות בוצעו" : null,
    stage.isCustom ? "מותאם ללקוח" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const complete = () => {
    setStageStatus(stage.id, "completed");
    // DECISION: completing a stage auto-activates the next stage if it is still upcoming.
    if (nextStage?.status === "upcoming") {
      setStageStatus(nextStage.id, "active");
      toast.success(`השלב "${stage.title}" הושלם`, { description: `השלב "${nextStage.title}" פעיל כעת.` });
    } else {
      toast.success(`השלב "${stage.title}" הושלם`);
    }
  };

  const activate = () => {
    setStageStatus(stage.id, "active");
    toast.success(`השלב "${stage.title}" פעיל כעת`);
  };

  const panelId = `stage-panel-${stage.id}`;

  return (
    <li
      id={`stage-${stage.id}`}
      className={cn(
        "scroll-mt-24 border-s-4 transition-colors duration-500 first:rounded-t-2xl last:rounded-b-2xl",
        blocked ? "border-s-amber-400" : active ? "border-s-indigo-500" : "border-s-transparent",
      )}
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpenOverride(!open)}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-start transition-colors hover:bg-slate-50/80 focus-visible:bg-slate-50 focus-visible:outline-none sm:px-5"
      >
        <span
          aria-hidden
          className={cn(
            "grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold transition-colors duration-500",
            completed && "bg-emerald-500 text-white",
            active && "bg-indigo-600 text-white",
            blocked && "bg-amber-500 text-white",
            stage.status === "upcoming" && "bg-slate-100 text-slate-500",
          )}
        >
          {completed ? (
            <Check className="size-3.5" strokeWidth={3} />
          ) : blocked ? (
            <Pause className="size-3 fill-current" strokeWidth={0} />
          ) : (
            index
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span
              className={cn(
                "font-bold",
                current ? "text-base text-slate-900 sm:text-lg" : "text-sm text-slate-700 sm:text-base",
              )}
            >
              <span className="sr-only">שלב {index}: </span>
              {stage.title}
            </span>
            <StageStatusBadge status={stage.status} audience="provider" />
          </span>
          {!open && <span className="mt-0.5 block text-xs text-muted-foreground">{summary}</span>}
        </span>
        <ChevronDown
          className={cn("size-4 shrink-0 text-slate-400 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>

      {open && (
        <div id={panelId} className="space-y-4 px-4 pb-5 sm:px-5 sm:ps-15">
          {blocked && (
            <p role="status" className="flex items-start gap-2 text-sm font-medium text-amber-800">
              <Pause className="mt-0.5 size-4 shrink-0 fill-current" strokeWidth={0} aria-hidden />
              {openBlockers.length > 0
                ? `ממתין ללקוח: ${openBlockers.map((t) => `"${t.title}"`).join(", ")}`
                : "ממתין ללקוח שישלים את המשימה החוסמת"}
            </p>
          )}

          <section aria-label="פגישות">
            <h4 className="text-xs font-semibold text-slate-500">פגישות</h4>
            {planned.length === 0 ? (
              <p className="py-2 text-sm text-muted-foreground">אין פגישות מתוכננות בשלב זה.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {planned.map((pm) => (
                  <PlannedMeetingItem key={pm.id} planned={pm} isNext={pm.id === nextPlannedId} canStart={!completed} />
                ))}
              </ul>
            )}
            {addingMeeting && <AddPlannedMeetingForm stageId={stage.id} onDone={() => setAddingMeeting(false)} />}
          </section>

          <section aria-label="משימות">
            <StageTasks
              stageId={stage.id}
              contractId={stage.contractId}
              adding={addingTask}
              onAddingChange={setAddingTask}
            />
          </section>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {!addingTask && <QuietLink onClick={() => setAddingTask(true)}>הוספת משימה</QuietLink>}
              {!completed && !addingMeeting && (
                <QuietLink onClick={() => setAddingMeeting(true)}>הוספת פגישה</QuietLink>
              )}
            </div>
            {active && (
              <Button size="sm" variant="outline" onClick={complete}>
                <Check aria-hidden /> סיום השלב
              </Button>
            )}
            {stage.status === "upcoming" && isFirstUpcoming && (
              <Button size="sm" variant="outline" onClick={activate}>
                התחלת השלב
              </Button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
