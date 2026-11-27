"use client";

// src/components/portal/PortalStages.tsx — "המשימות שלי" (spec p.9): stage → meeting → tasks.
// Completed and upcoming stages start collapsed; the current (active / blocked) stage starts open.

import { useId, useState } from "react";
import { Check, ChevronDown, Pause } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { formatDateHe } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import {
  selectMeetingsForStage,
  selectPlannedMeetingsForStage,
  selectStagesForContract,
  selectTasksForMeeting,
  selectTasksForStage,
} from "@/store/selectors";
import type { Meeting, MeetingMode, PlannedMeeting, Stage, StageStatus, Task } from "@/types";
import { completeClientTask, durationHe, MODE_ICON, MODE_LABEL, reopenClientTask, STAGE_LABEL } from "./shared";

// ---------- chips ----------

const STAGE_CHIP: Record<StageStatus, string> = {
  completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  active: "border-indigo-200 bg-indigo-50 text-indigo-700",
  blocked_by_client: "border-amber-300 bg-amber-100 text-amber-800",
  upcoming: "border-slate-200 bg-white text-slate-500",
};

function StageChip({ status }: { status: StageStatus }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-bold",
        STAGE_CHIP[status],
      )}
    >
      {status === "completed" && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
      {status === "blocked_by_client" && <Pause className="size-3 fill-current" strokeWidth={0} aria-hidden />}
      {status === "active" && <span className="size-2 animate-pulse rounded-full bg-indigo-500" aria-hidden />}
      {STAGE_LABEL[status]}
    </span>
  );
}

function TaskChip({ task }: { task: Task }) {
  if (task.status === "done")
    return (
      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-px font-bold text-emerald-700 ring-1 ring-emerald-200">
        <Check className="size-3" strokeWidth={3} aria-hidden />
        בוצע
      </span>
    );
  if (task.isBlocking)
    return (
      <span className="rounded-full bg-amber-100 px-2 py-px font-bold text-amber-800 ring-1 ring-amber-300">
        חוסמת את השלב
      </span>
    );
  return <span className="rounded-full bg-slate-100 px-2 py-px font-bold text-slate-600">פתוחה</span>;
}

// ---------- tasks ----------

function TaskItem({ task, isNew }: { task: Task; isNew: boolean }) {
  const done = task.status === "done";

  if (task.owner === "provider") {
    return (
      <li className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-500">
        <span className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded border border-slate-300", done && "bg-slate-300")}>
          {done && <Check className="size-3 text-white" />}
        </span>
        <span className={cn("min-w-0 flex-1", done && "line-through")}>{task.title}</span>
        <span className="shrink-0 text-[11px] font-medium text-slate-400">באחריות היועצת</span>
      </li>
    );
  }

  const blockingOpen = task.isBlocking && !done;
  // DECISION: the row toggles both ways so a mis-click can be undone (re-blocks the stage).
  const toggle = () => (done ? reopenClientTask(task.id) : completeClientTask(task.id));

  return (
    <li
      className={cn(
        "rounded-xl border transition-[background-color,border-color] duration-500",
        blockingOpen
          ? "border-amber-300 bg-amber-50 hover:bg-amber-100/70"
          : done
            ? "border-slate-200 bg-slate-50/70"
            : "border-slate-200 bg-white hover:border-indigo-200 hover:bg-indigo-50/30",
        isNew && "animate-in fade-in slide-in-from-top-2 duration-700 ring-2 ring-indigo-300 ring-offset-1",
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        onClick={toggle}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-start outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <span
          className={cn(
            "grid size-5 shrink-0 place-items-center rounded-md border-2 transition-colors duration-300",
            done ? "border-emerald-600 bg-emerald-600" : blockingOpen ? "border-amber-500 bg-white" : "border-slate-300 bg-white",
          )}
          aria-hidden
        >
          {done && <Check className="size-3.5 text-white" strokeWidth={3} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block text-sm font-medium text-slate-900", done && "text-slate-500 line-through")}>
            {task.title}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
            <TaskChip task={task} />
            {task.dueDate && !done && <span className="text-slate-500">עד {formatDateHe(task.dueDate)}</span>}
            {isNew && <span className="rounded-full bg-indigo-100 px-1.5 py-px font-bold text-indigo-700">חדש</span>}
          </span>
        </span>
        <span
          className={cn(
            "shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold",
            done ? "text-slate-400 underline-offset-2 hover:underline" : "bg-primary text-primary-foreground",
          )}
        >
          {done ? "ביטול" : "ביצעתי"}
        </span>
      </button>
    </li>
  );
}

function TaskList({ tasks, newIds }: { tasks: Task[]; newIds: ReadonlySet<string> }) {
  // Client tasks first (actionable), then provider tasks (read-only).
  const sorted = [...tasks].sort((a, b) => (a.owner === b.owner ? 0 : a.owner === "client" ? -1 : 1));
  return (
    <ul className="space-y-1.5">
      {sorted.map((t) => (
        <TaskItem key={t.id} task={t} isNew={newIds.has(t.id)} />
      ))}
    </ul>
  );
}

// ---------- meetings ----------

function MeetingTasks({ meetingId, newIds }: { meetingId: string; newIds: ReadonlySet<string> }) {
  const tasks = useAppStore(useShallow((s) => selectTasksForMeeting(s, meetingId)));
  if (tasks.length === 0) return <p className="text-xs text-slate-400">אין משימות מהפגישה הזו</p>;
  return <TaskList tasks={tasks} newIds={newIds} />;
}

function MeetingRow({
  title,
  mode,
  done,
  meeting,
  newIds,
}: {
  title: string;
  mode: MeetingMode;
  done: boolean;
  meeting?: Meeting;
  newIds: ReadonlySet<string>;
}) {
  const Icon = MODE_ICON[mode];
  const held = done || !!meeting;
  return (
    <li>
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            "grid size-8 shrink-0 place-items-center rounded-lg",
            held ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-400",
          )}
          aria-hidden
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className={cn("text-sm font-semibold", held ? "text-slate-900" : "text-slate-500")}>{title}</div>
          <div className="text-xs text-slate-500">
            {MODE_LABEL[mode]}
            {meeting ? (
              <>
                {" · "}
                {formatDateHe(meeting.startedAt)}
                {" · "}
                {durationHe(meeting.durationMinutes)}
              </>
            ) : (
              <> · {held ? "התקיימה" : "עוד לא התקיימה"}</>
            )}
          </div>
        </div>
      </div>
      {meeting && (
        <div className="mt-2 ms-4 border-s-2 border-indigo-100 ps-3">
          <MeetingTasks meetingId={meeting.id} newIds={newIds} />
        </div>
      )}
    </li>
  );
}

// ---------- stages ----------

const isCurrent = (status: StageStatus) => status === "active" || status === "blocked_by_client";

function StageCard({ stage, newIds, defaultOpen }: { stage: Stage; newIds: ReadonlySet<string>; defaultOpen: boolean }) {
  const planned = useAppStore(useShallow((s) => selectPlannedMeetingsForStage(s, stage.id)));
  const meetings = useAppStore(useShallow((s) => selectMeetingsForStage(s, stage.id)));
  const stageTasks = useAppStore(useShallow((s) => selectTasksForStage(s, stage.id)));
  // null = follow the default (so a stage that becomes blocked live opens by itself) until the client toggles.
  const [override, setOverride] = useState<boolean | null>(null);
  const open = override ?? defaultOpen;
  const panelId = useId();

  const blocked = stage.status === "blocked_by_client";
  const upcoming = stage.status === "upcoming";
  const plannedIds = new Set(planned.map((p) => p.id));
  const latestFor = (pm: PlannedMeeting) => meetings.filter((m) => m.plannedMeetingId === pm.id).at(-1);
  // DECISION: meetings recorded without (or with an unknown) planned meeting are listed as extra rows.
  const extraMeetings = meetings.filter((m) => !m.plannedMeetingId || !plannedIds.has(m.plannedMeetingId));
  const shownMeetingIds = new Set([
    ...planned.map(latestFor).filter((m): m is Meeting => !!m).map((m) => m.id),
    ...extraMeetings.map((m) => m.id),
  ]);
  // DECISION: tasks not tied to a shown meeting (manual / stage-level) go in a "more tasks" block.
  const looseTasks = stageTasks.filter((t) => !t.meetingId || !shownMeetingIds.has(t.meetingId));

  const clientTasks = stageTasks.filter((t) => t.owner === "client");
  const openCount = clientTasks.filter((t) => t.status === "todo").length;
  const meetingCount = planned.length + extraMeetings.length;
  const summary = [
    meetingCount > 0 ? `${meetingCount} פגישות` : null,
    clientTasks.length === 0 ? null : openCount === 0 ? "כל המשימות בוצעו" : `${openCount} משימות פתוחות`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section
      aria-labelledby={`stage-${stage.id}`}
      className={cn(
        "rounded-2xl border transition-[border-color,box-shadow,background-color] duration-500",
        blocked
          ? "border-2 border-amber-400 bg-amber-50/40 shadow-md shadow-amber-100"
          : stage.status === "active"
            ? "border-indigo-200 bg-white shadow-sm ring-1 ring-indigo-100"
            : upcoming
              ? "border-dashed border-slate-200 bg-slate-50/60"
              : "border-slate-200 bg-white",
      )}
    >
      <h3 id={`stage-${stage.id}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOverride(!open)}
        className="flex w-full items-center gap-3 rounded-2xl p-4 text-start outline-none focus-visible:ring-2 focus-visible:ring-ring/50 sm:p-5"
      >
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-full text-sm font-extrabold tabular-nums transition-colors duration-500",
            blocked
              ? "bg-amber-500 text-white"
              : stage.status === "completed"
                ? "bg-emerald-500 text-white"
                : stage.status === "active"
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-200 text-slate-500",
          )}
          aria-hidden
        >
          {stage.status === "completed" ? <Check className="size-5" strokeWidth={3} /> : stage.order}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className={cn("text-base font-bold sm:text-lg", upcoming ? "text-slate-500" : "text-slate-900")}>
              שלב {stage.order}: {stage.title}
            </span>
            <StageChip status={stage.status} />
          </span>
          {summary && <span className="mt-0.5 block text-xs text-slate-500">{summary}</span>}
        </span>
        <ChevronDown
          className={cn("size-5 shrink-0 text-slate-400 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>
      </h3>

      {open && (
        <div id={panelId} className="space-y-4 px-4 pb-4 sm:px-5 sm:pb-5">
          {meetingCount > 0 ? (
            <ul className="space-y-4">
              {planned.map((pm) => (
                <MeetingRow key={pm.id} title={pm.title} mode={pm.mode} done={pm.done} meeting={latestFor(pm)} newIds={newIds} />
              ))}
              {extraMeetings.map((m) => (
                <MeetingRow key={m.id} title="פגישה נוספת" mode={m.mode} done meeting={m} newIds={newIds} />
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-400">עדיין לא תוכננו פגישות לשלב הזה</p>
          )}

          {looseTasks.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-600">משימות נוספות בשלב</div>
              <TaskList tasks={looseTasks} newIds={newIds} />
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export function PortalStages({ contractId, newIds }: { contractId: string; newIds: ReadonlySet<string> }) {
  const stages = useAppStore(useShallow((s) => selectStagesForContract(s, contractId)));
  if (stages.length === 0) return <p className="text-sm text-muted-foreground">עדיין לא הוגדרו שלבים.</p>;
  // If no stage is current (e.g. all done or none started), open the first upcoming one instead.
  const anyCurrent = stages.some((s) => isCurrent(s.status));
  const fallbackOpenId = anyCurrent ? null : (stages.find((s) => s.status === "upcoming")?.id ?? null);
  return (
    <div className="space-y-3">
      {stages.map((st) => (
        <StageCard key={st.id} stage={st} newIds={newIds} defaultOpen={isCurrent(st.status) || st.id === fallbackOpenId} />
      ))}
    </div>
  );
}
