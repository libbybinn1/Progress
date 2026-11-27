"use client";

// One stage of the milestone chart (spec p.7): two labelled columns —
// "פגישות היועצת בשלב" (planned meetings + start buttons) and "משימות שנגזרו ללקוח" (editable tasks).
import { useState } from "react";
import { CalendarClock, CheckCircle2, ListChecks, Pause, PlayCircle, Plus } from "lucide-react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { selectPlannedMeetingsForStage, selectTasksForStage } from "@/store/selectors";
import type { MeetingMode, Stage } from "@/types";
import { StageStatusBadge } from "@/components/stages/StageStatusBadge";
import { Badge } from "@/components/ui/badge";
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
    <form onSubmit={submit} className="flex flex-col gap-2 rounded-xl border border-dashed border-slate-300 p-3 sm:flex-row sm:items-end">
      <div className="flex-1 space-y-1.5">
        <Label htmlFor={`pm-title-${stageId}`}>שם הפגישה</Label>
        <Input
          id={`pm-title-${stageId}`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="לדוגמה: פגישת מעקב"
          autoFocus
        />
      </div>
      <div className="space-y-1.5">
        <Label>אופן</Label>
        <Select items={MODE_OPTIONS} value={mode} onValueChange={(v) => v && setMode(v as MeetingMode)}>
          <SelectTrigger className="w-full sm:w-32">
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

function ColumnTitle({ icon: Icon, children, hint }: { icon: typeof ListChecks; children: React.ReactNode; hint?: string }) {
  return (
    <div className="mb-2 flex items-baseline justify-between gap-2">
      <h4 className="flex items-center gap-1.5 text-sm font-bold text-slate-800">
        <Icon className="size-4 text-indigo-600" aria-hidden />
        {children}
      </h4>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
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
  const openBlockers = useAppStore(
    useShallow((s) => selectTasksForStage(s, stage.id, "client").filter((t) => t.isBlocking && t.status === "todo")),
  );
  const setStageStatus = useAppStore((s) => s.setStageStatus);
  const [adding, setAdding] = useState(false);

  const blocked = stage.status === "blocked_by_client";
  const completed = stage.status === "completed";
  const active = stage.status === "active";
  const current = active || blocked;
  const nextPlannedId = current ? planned.find((p) => !p.done)?.id : undefined;
  const doneCount = planned.filter((p) => p.done).length;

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

  return (
    <li id={`stage-${stage.id}`} className="relative scroll-mt-24">
      <span
        aria-hidden
        className={cn(
          "absolute -start-[33px] top-5 grid size-4 place-items-center rounded-full border-2 border-white ring-2 transition-colors duration-500",
          completed && "bg-emerald-500 ring-emerald-200",
          active && "bg-indigo-600 ring-indigo-200",
          blocked && "bg-amber-500 ring-amber-200",
          stage.status === "upcoming" && "bg-slate-300 ring-slate-100",
        )}
      />
      <div
        className={cn(
          "rounded-2xl border bg-white shadow-sm transition-[border-color,box-shadow,background-color] duration-500",
          blocked
            ? "border-2 border-amber-400 shadow-md shadow-amber-100 ring-4 ring-amber-100"
            : active
              ? "border-2 border-indigo-300 shadow-md shadow-indigo-100 ring-4 ring-indigo-50"
              : completed
                ? "border-slate-200 bg-slate-50/50"
                : "border-slate-200",
        )}
      >
        {current && (
          <div
            className={cn(
              "rounded-t-[14px] px-4 py-1.5 text-xs font-bold sm:px-5",
              blocked ? "bg-amber-100 text-amber-900" : "bg-indigo-600 text-white",
            )}
          >
            {blocked ? "השלב הנוכחי — מחכה ללקוח" : "השלב הנוכחי — עכשיו בעבודה"}
          </div>
        )}
        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className={cn("font-bold text-slate-900", current ? "text-lg sm:text-xl" : "text-base sm:text-lg", completed && "text-slate-600")}>
                שלב {index}: {stage.title}
              </h3>
              <StageStatusBadge status={stage.status} audience="provider" />
              {stage.isCustom && (
                <Badge variant="outline" className="border-indigo-200 bg-indigo-50 text-indigo-700">
                  מותאם ללקוח
                </Badge>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {active && (
                <Button size="sm" variant="outline" onClick={complete}>
                  <CheckCircle2 aria-hidden /> סיום השלב
                </Button>
              )}
              {stage.status === "upcoming" && isFirstUpcoming && (
                <Button size="sm" variant="outline" onClick={activate}>
                  <PlayCircle aria-hidden /> התחלת השלב
                </Button>
              )}
            </div>
          </div>

          {blocked && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl bg-amber-500 px-4 py-3 text-white shadow-sm shadow-amber-200 animate-in fade-in duration-500"
            >
              <Pause className="mt-0.5 size-5 shrink-0 fill-current" strokeWidth={0} aria-hidden />
              <div className="space-y-0.5">
                <p className="font-bold">חסום — ממתין ללקוח</p>
                <p className="text-sm text-amber-50">
                  {openBlockers.length > 0
                    ? `השלב ימשיך כשהלקוח ישלים: ${openBlockers.map((t) => `"${t.title}"`).join(", ")}`
                    : "השלב ימשיך כשהלקוח ישלים את המשימה החוסמת"}
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section aria-label="פגישות היועצת בשלב" className="rounded-xl bg-slate-50/70 p-3 ring-1 ring-slate-100">
              <ColumnTitle icon={CalendarClock} hint={planned.length > 0 ? `${doneCount} מתוך ${planned.length} התקיימו` : undefined}>
                פגישות היועצת בשלב
              </ColumnTitle>
              {planned.length === 0 ? (
                <p className="text-xs text-muted-foreground">אין פגישות מתוכננות בשלב זה.</p>
              ) : (
                <ul className="space-y-2">
                  {planned.map((pm) => (
                    <PlannedMeetingItem key={pm.id} planned={pm} isNext={pm.id === nextPlannedId} canStart={!completed} quiet={!current} />
                  ))}
                </ul>
              )}
              <div className="mt-2">
                {adding ? (
                  <AddPlannedMeetingForm stageId={stage.id} onDone={() => setAdding(false)} />
                ) : (
                  !completed && (
                    <Button size="sm" variant="ghost" className="text-indigo-700" onClick={() => setAdding(true)}>
                      <Plus aria-hidden /> הוספת פגישה
                    </Button>
                  )
                )}
              </div>
            </section>

            <section aria-label="משימות שנגזרו ללקוח" className="rounded-xl bg-white p-3 ring-1 ring-slate-200">
              <ColumnTitle icon={ListChecks}>משימות שנגזרו ללקוח</ColumnTitle>
              <StageTasks stageId={stage.id} contractId={stage.contractId} canAdd />
            </section>
          </div>
        </div>
      </div>
    </li>
  );
}
