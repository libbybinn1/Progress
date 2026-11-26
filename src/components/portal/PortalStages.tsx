"use client";

// src/components/portal/PortalStages.tsx — the heart of the client portal:
// stage → planned meetings → (recorded meeting) → the client's tasks for that meeting.

import { Check, Hand, Phone, UserRound, Video } from "lucide-react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { StageStatusBadge } from "@/components/stages/StageStatusBadge";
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
import type { Meeting, MeetingMode, PlannedMeeting, Stage, Task } from "@/types";

const MODE_LABEL: Record<MeetingMode, string> = { in_person: "פרונטלית", video: "וידאו", phone: "טלפון" };
const MODE_ICON: Record<MeetingMode, typeof Video> = { in_person: UserRound, video: Video, phone: Phone };

function durationHe(minutes: number): string {
  // Same precision as the provider side: 1 decimal under 10 minutes (the ~1-minute live demo meeting).
  if (minutes < 10) return `${Math.max(1, Math.round(minutes * 10) / 10)} דק׳`;
  if (minutes < 60) return `${Math.round(minutes)} דק׳`;
  const h = Math.round((minutes / 60) * 10) / 10;
  return h === 1 ? "שעה" : `${h} שעות`;
}

// ---------- tasks ----------

function TaskItem({ task, isNew }: { task: Task; isNew: boolean }) {
  const setTaskStatus = useAppStore((s) => s.setTaskStatus);
  const done = task.status === "done";

  if (task.owner === "provider") {
    return (
      <li className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-sm text-slate-500 opacity-75">
        <span className={cn("mt-0.5 grid size-4 shrink-0 place-items-center rounded border border-slate-300", done && "bg-slate-300")}>
          {done && <Check className="size-3 text-white" />}
        </span>
        <span className={cn("min-w-0 flex-1", done && "line-through")}>{task.title}</span>
        <span className="shrink-0 text-[11px] font-medium text-slate-400">באחריות היועצת</span>
      </li>
    );
  }

  const toggle = () => {
    const stageBefore = useAppStore.getState().stages.find((s) => s.id === task.stageId)?.status;
    // DECISION: the checkbox toggles both ways so a mis-click can be undone (re-blocks the stage).
    setTaskStatus(task.id, done ? "todo" : "done");
    if (done) return;
    const stageAfter = useAppStore.getState().stages.find((s) => s.id === task.stageId)?.status;
    if (stageBefore === "blocked_by_client" && stageAfter !== "blocked_by_client") {
      toast.success("מעולה! השלב שוחרר", { description: "היועצת יכולה להמשיך בעבודה על השלב" });
    } else {
      toast.success("המשימה סומנה כבוצעה");
    }
  };

  const blockingOpen = task.isBlocking && !done;

  return (
    <li
      className={cn(
        "rounded-xl border px-3 py-2.5 transition-[background-color,border-color,box-shadow] duration-500",
        blockingOpen
          ? "border-amber-300 bg-amber-50 shadow-sm shadow-amber-100 hover:bg-amber-100/70"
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
        className="flex w-full items-start gap-2.5 rounded-md text-start outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <span
          className={cn(
            "mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border-2 transition-colors duration-300",
            done
              ? "border-emerald-600 bg-emerald-600"
              : blockingOpen
                ? "border-amber-500 bg-white ring-4 ring-amber-200/60"
                : "border-slate-300 bg-white",
          )}
        >
          {done && <Check className="size-3.5 text-white" strokeWidth={3} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn("block text-sm font-medium text-slate-900", done && "text-slate-500 line-through")}>
            {task.title}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px]">
            {task.isBlocking && (
              <span
                className={cn(
                  "rounded-full border px-2 py-px font-bold",
                  done ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-amber-300 bg-amber-100 text-amber-800",
                )}
              >
                {done ? "שחרר את השלב" : "⏸️ חוסם את השלב"}
              </span>
            )}
            {task.dueDate && <span className="text-slate-500">עד {formatDateHe(task.dueDate)}</span>}
            {isNew && <span className="rounded-full bg-indigo-100 px-1.5 py-px font-bold text-indigo-700">חדש</span>}
          </span>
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
  if (tasks.length === 0) return <p className="text-xs text-slate-400">לא סוכמו משימות בפגישה זו.</p>;
  const openClient = tasks.filter((t) => t.owner === "client" && t.status === "todo").length;
  return (
    <div className="space-y-1.5">
      <div className="text-xs font-semibold text-slate-600">
        המשימות שלך מהפגישה{openClient > 0 && <span className="text-slate-400"> · {openClient} פתוחות</span>}
      </div>
      <TaskList tasks={tasks} newIds={newIds} />
    </div>
  );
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
    <li
      className={cn(
        "rounded-xl border p-3 sm:p-3.5",
        held ? "border-slate-200 bg-slate-50/70" : "border-dashed border-slate-200 bg-white/60",
      )}
    >
      <div className="flex items-start gap-2.5">
        <span
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-xl",
            held ? "bg-indigo-600 text-white shadow-sm shadow-indigo-200" : "bg-slate-100 text-slate-400",
          )}
        >
          <Icon className="size-4" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <span className={cn("text-sm font-semibold", held ? "text-slate-900" : "text-slate-500")}>{title}</span>
            <span
              className={cn(
                "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold",
                held ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "bg-slate-100 text-slate-500",
              )}
            >
              {held ? "התקיימה" : "מתוכננת"}
            </span>
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            {MODE_LABEL[mode]}
            {meeting && (
              <>
                {" · "}
                {formatDateHe(meeting.startedAt)}
                {" · "}
                {durationHe(meeting.durationMinutes)}
              </>
            )}
          </div>
        </div>
      </div>
      {meeting && (
        <div className="mt-3 ms-4 border-s-2 border-indigo-100 ps-3 sm:ms-[1.125rem]">
          <MeetingTasks meetingId={meeting.id} newIds={newIds} />
        </div>
      )}
    </li>
  );
}

// ---------- stages ----------

function StageCard({ stage, newIds }: { stage: Stage; newIds: ReadonlySet<string> }) {
  const planned = useAppStore(useShallow((s) => selectPlannedMeetingsForStage(s, stage.id)));
  const meetings = useAppStore(useShallow((s) => selectMeetingsForStage(s, stage.id)));
  const stageTasks = useAppStore(useShallow((s) => selectTasksForStage(s, stage.id)));

  const blocked = stage.status === "blocked_by_client";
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
  const blockingTitles = stageTasks.filter((t) => t.owner === "client" && t.isBlocking && t.status === "todo");

  return (
    <section
      aria-labelledby={`stage-${stage.id}`}
      className={cn(
        "rounded-2xl border bg-white p-4 shadow-sm transition-[border-color,box-shadow,background-color] duration-500 sm:p-5",
        blocked
          ? "border-2 border-amber-400 bg-amber-50/50 shadow-lg shadow-amber-100 ring-4 ring-amber-100"
          : stage.status === "active"
            ? "border-indigo-200 ring-1 ring-indigo-100"
            : "border-slate-200",
        stage.status === "upcoming" && "bg-slate-50/50 shadow-none",
      )}
    >
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-full text-sm font-extrabold tabular-nums transition-colors duration-500",
              blocked
                ? "bg-amber-500 text-white shadow-md shadow-amber-200"
                : stage.status === "completed"
                  ? "bg-emerald-500 text-white"
                  : stage.status === "active"
                    ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                    : "bg-slate-200 text-slate-500",
            )}
            aria-hidden
          >
            {stage.status === "completed" ? <Check className="size-5" strokeWidth={3} /> : stage.order}
          </span>
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-slate-400">שלב {stage.order}</div>
            <h3 id={`stage-${stage.id}`} className="text-base font-bold text-slate-900 sm:text-lg">
              {stage.title}
            </h3>
          </div>
        </div>
        <StageStatusBadge status={stage.status} audience="client" />
      </header>

      {blocked && (
        <div
          role="status"
          className="mt-4 flex items-start gap-3 rounded-xl bg-amber-500 px-4 py-3 text-sm text-white shadow-md shadow-amber-200 animate-in fade-in slide-in-from-top-1 duration-500"
        >
          <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-white/20" aria-hidden>
            <Hand className="size-4" />
          </span>
          <div className="min-w-0">
          <div className="text-base font-bold">השלב ממתין להשלמת המשימה שלך</div>
          {blockingTitles.length > 0 && (
            <div className="mt-0.5 text-xs leading-relaxed text-amber-50">
              {blockingTitles.length === 1
                ? `סמנו את "${blockingTitles[0].title}" כבוצעה כדי לשחרר את השלב.`
                : `יש ${blockingTitles.length} משימות חוסמות — סמנו אותן כבוצעו כדי לשחרר את השלב.`}
            </div>
          )}
          </div>
        </div>
      )}

      {planned.length + extraMeetings.length > 0 ? (
        <ul className="mt-4 space-y-2.5">
          {planned.map((pm) => (
            <MeetingRow key={pm.id} title={pm.title} mode={pm.mode} done={pm.done} meeting={latestFor(pm)} newIds={newIds} />
          ))}
          {extraMeetings.map((m) => (
            <MeetingRow key={m.id} title="פגישה נוספת" mode={m.mode} done meeting={m} newIds={newIds} />
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-xs text-slate-400">עדיין לא תוכננו פגישות לשלב זה.</p>
      )}

      {looseTasks.length > 0 && (
        <div className="mt-3 space-y-1.5">
          <div className="text-xs font-semibold text-slate-600">משימות נוספות בשלב</div>
          <TaskList tasks={looseTasks} newIds={newIds} />
        </div>
      )}
    </section>
  );
}

export function PortalStages({ contractId, newIds }: { contractId: string; newIds: ReadonlySet<string> }) {
  const stages = useAppStore(useShallow((s) => selectStagesForContract(s, contractId)));
  if (stages.length === 0) return <p className="text-sm text-muted-foreground">עדיין לא הוגדרו שלבים.</p>;
  return (
    <div className="space-y-4">
      {stages.map((st) => (
        <StageCard key={st.id} stage={st} newIds={newIds} />
      ))}
    </div>
  );
}
