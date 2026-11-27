"use client";

// src/components/portal/PortalStages.tsx — "המשימות שלי" (spec p.9): stage → meeting → tasks.
// One card; each stage is a one-line row. Only the current (active / blocked) stage starts open, and inside
// it meetings and their tasks are plain rows — no nested boxes.

import { useId, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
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

// ---------- status ----------

const STAGE_TEXT: Record<StageStatus, string> = {
  completed: "text-emerald-700",
  active: "text-indigo-700",
  blocked_by_client: "text-amber-700",
  upcoming: "text-slate-400",
};

// ---------- tasks ----------

function TaskItem({ task, isNew }: { task: Task; isNew: boolean }) {
  const done = task.status === "done";

  if (task.owner === "provider") {
    return (
      <li className="flex items-center gap-3 py-2 text-sm text-slate-500">
        <span
          className={cn("grid size-5 shrink-0 place-items-center rounded-full border border-slate-300", done && "bg-slate-300")}
          aria-hidden
        >
          {done && <Check className="size-3 text-white" strokeWidth={3} />}
        </span>
        <span className={cn("min-w-0 flex-1", done && "line-through")}>{task.title}</span>
        <span className="shrink-0 text-xs text-slate-400">באחריות היועצת</span>
      </li>
    );
  }

  const blockingOpen = task.isBlocking && !done;
  // DECISION: the row toggles both ways so a mis-click can be undone (re-blocks the stage).
  const toggle = () => (done ? reopenClientTask(task.id) : completeClientTask(task.id));
  const meta = task.dueDate && !done ? [`עד ${formatDateHe(task.dueDate)}`] : [];

  return (
    <li
      className={cn(
        "-mx-2 rounded-lg transition-colors duration-700",
        isNew && "bg-indigo-50 animate-in fade-in slide-in-from-top-2 duration-700",
      )}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        onClick={toggle}
        className="group flex w-full items-center gap-3 rounded-lg px-2 py-2 text-start outline-none hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <span
          className={cn(
            "grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors duration-300",
            done ? "border-emerald-500 bg-emerald-500" : blockingOpen ? "border-amber-500 bg-white" : "border-slate-300 bg-white",
          )}
          aria-hidden
        >
          {done && <Check className="size-3 text-white" strokeWidth={3} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block text-sm text-slate-900", done && "text-slate-400 line-through")}>
            {task.title}
            {isNew && <span className="ms-2 text-xs font-bold text-indigo-600 no-underline">חדש</span>}
          </span>
          {meta.length > 0 && (
            <span className={cn("block text-xs", blockingOpen ? "text-amber-700" : "text-slate-500")}>
              {meta.join(" · ")}
            </span>
          )}
        </span>
        <span
          className={cn(
            "shrink-0 text-xs font-semibold",
            done ? "text-slate-400 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100" : "text-indigo-600",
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
    <ul>
      {sorted.map((t) => (
        <TaskItem key={t.id} task={t} isNew={newIds.has(t.id)} />
      ))}
    </ul>
  );
}

// ---------- meetings ----------

function MeetingTasks({ meetingId, newIds }: { meetingId: string; newIds: ReadonlySet<string> }) {
  const tasks = useAppStore(useShallow((s) => selectTasksForMeeting(s, meetingId)));
  if (tasks.length === 0) return <p className="py-1 text-xs text-slate-400">אין משימות מהפגישה הזו</p>;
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
  const meta = meeting
    ? [MODE_LABEL[mode], formatDateHe(meeting.startedAt), durationHe(meeting.durationMinutes)].join(" · ")
    : `${MODE_LABEL[mode]} · ${held ? "התקיימה" : "עוד לא התקיימה"}`;
  return (
    <li>
      <div className="flex flex-wrap items-baseline gap-x-2">
        <Icon className={cn("size-4 shrink-0 self-center", held ? "text-indigo-500" : "text-slate-300")} aria-hidden />
        <span className={cn("text-sm font-semibold", held ? "text-slate-800" : "text-slate-400")}>{title}</span>
        <span className="text-xs text-slate-400">{meta}</span>
      </div>
      {meeting && (
        <div className="mt-1 ps-6">
          <MeetingTasks meetingId={meeting.id} newIds={newIds} />
        </div>
      )}
    </li>
  );
}

// ---------- stages ----------

const isCurrent = (status: StageStatus) => status === "active" || status === "blocked_by_client";

function StageRow({ stage, newIds, defaultOpen }: { stage: Stage; newIds: ReadonlySet<string>; defaultOpen: boolean }) {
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

  const openCount = stageTasks.filter((t) => t.owner === "client" && t.status === "todo").length;
  const meetingCount = planned.length + extraMeetings.length;
  // One status word per row; an open, active stage shows how many tasks are still open instead.
  const statusText = stage.status === "active" && openCount > 0
      ? openCount === 1
        ? "משימה אחת פתוחה"
        : `${openCount} משימות פתוחות`
      : STAGE_LABEL[stage.status];

  return (
    <li>
      <h3 id={`stage-${stage.id}`}>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOverride(!open)}
          className="flex w-full items-center gap-3 px-4 py-3.5 text-start outline-none hover:bg-slate-50/70 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/50 sm:px-5"
        >
          <span
            className={cn(
              "grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold tabular-nums transition-colors duration-500",
              blocked
                ? "bg-amber-500 text-white"
                : stage.status === "completed"
                  ? "bg-emerald-500 text-white"
                  : stage.status === "active"
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-400",
            )}
            aria-hidden
          >
            {stage.status === "completed" ? <Check className="size-4" strokeWidth={3} /> : stage.order}
          </span>
          <span className={cn("min-w-0 flex-1 text-base", upcoming ? "text-slate-500" : "font-semibold text-slate-900")}>
            <span className="sr-only">שלב {stage.order}: </span>
            {stage.title}
          </span>
          <span className={cn("shrink-0 text-xs font-semibold", STAGE_TEXT[stage.status])}>{statusText}</span>
          <ChevronDown
            className={cn("size-4 shrink-0 text-slate-400 transition-transform", open && "rotate-180")}
            aria-hidden
          />
        </button>
      </h3>

      {open && (
        <div id={panelId} className="space-y-4 pb-5 pe-4 ps-14 sm:pe-5 sm:ps-15">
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
            <div>
              <div className="text-sm font-semibold text-slate-800">משימות נוספות בשלב</div>
              <div className="mt-1 ps-6">
                <TaskList tasks={looseTasks} newIds={newIds} />
              </div>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

export function PortalStages({ contractId, newIds }: { contractId: string; newIds: ReadonlySet<string> }) {
  const stages = useAppStore(useShallow((s) => selectStagesForContract(s, contractId)));
  if (stages.length === 0) return <p className="text-sm text-muted-foreground">עדיין לא הוגדרו שלבים.</p>;
  // If no stage is current (e.g. all done or none started), open the first upcoming one instead.
  const anyCurrent = stages.some((s) => isCurrent(s.status));
  const fallbackOpenId = anyCurrent ? null : (stages.find((s) => s.status === "upcoming")?.id ?? null);
  return (
    <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
      {stages.map((st) => (
        <StageRow key={st.id} stage={st} newIds={newIds} defaultOpen={isCurrent(st.status) || st.id === fallbackOpenId} />
      ))}
    </ul>
  );
}
