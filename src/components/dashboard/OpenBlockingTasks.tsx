"use client";
// src/components/dashboard/OpenBlockingTasks.tsx — open blocking client tasks across all contracts.

import Link from "next/link";
import { CircleCheck, Pause, TriangleAlert } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/store/useAppStore";
import { selectClient, selectContract, selectOpenBlockingTasks } from "@/store/selectors";
import { formatDateHe } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Task } from "@/types";

function BlockingTaskRow({ task }: { task: Task }) {
  const client = useAppStore((s) => {
    const c = selectContract(s, task.contractId);
    return c ? selectClient(s, c.clientId) : undefined;
  });
  const stage = useAppStore((s) => s.stages.find((st) => st.id === task.stageId));
  const meeting = useAppStore((s) => (task.meetingId ? s.meetings.find((m) => m.id === task.meetingId) : undefined));
  const plannedTitle = useAppStore((s) =>
    meeting?.plannedMeetingId ? s.plannedMeetings.find((pm) => pm.id === meeting.plannedMeetingId)?.title : undefined,
  );

  const meetingLabel = meeting
    ? `${plannedTitle ?? "פגישה"} · ${formatDateHe(meeting.startedAt)}`
    : "ללא פגישה משויכת";

  return (
    <li className="flex flex-col gap-2 px-5 py-4 animate-in fade-in duration-500 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="flex min-w-0 items-start gap-3">
        <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-700" aria-hidden>
          <Pause className="size-3.5 fill-current" strokeWidth={0} />
        </span>
        <div className="min-w-0">
        <div className="font-semibold leading-snug text-slate-900">{task.title}</div>
        <div className="mt-1 text-xs leading-relaxed text-slate-500">
          {stage ? `שלב: ${stage.title}` : "שלב לא ידוע"} · {meetingLabel}
          {task.dueDate && ` · יעד: ${formatDateHe(task.dueDate)}`}
        </div>
        </div>
      </div>
      {client && (
        <Link
          href={`/provider/clients/${client.id}`}
          className="shrink-0 self-start rounded-lg bg-white px-2.5 py-1 text-sm font-semibold text-primary shadow-xs ring-1 ring-slate-200 transition-colors hover:text-indigo-800 sm:self-auto"
        >
          {client.name}
        </Link>
      )}
    </li>
  );
}

export function OpenBlockingTasks() {
  const tasks = useAppStore(useShallow((s) => selectOpenBlockingTasks(s)));

  return (
    <section
      aria-labelledby="blockers-heading"
      className={cn(
        "self-start overflow-hidden rounded-2xl border bg-card shadow-sm transition-colors duration-500",
        tasks.length > 0 ? "border-amber-300 ring-4 ring-amber-100/70" : "border-slate-200",
      )}
    >
      <div
        className={cn(
          "flex items-center gap-3 border-b p-5",
          tasks.length > 0 ? "border-amber-200 bg-amber-50" : "border-slate-100",
        )}
      >
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-xl",
            tasks.length > 0 ? "bg-amber-500 text-white shadow-md shadow-amber-200" : "bg-slate-50 text-slate-400 ring-1 ring-slate-100",
          )}
        >
          <TriangleAlert className="size-5" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="blockers-heading" className="text-lg font-bold text-slate-900">
            משימות חוסמות פתוחות
          </h2>
          <p className="text-xs text-slate-500">משימות שהלקוח צריך לסיים כדי שהשלב יתקדם</p>
        </div>
        {tasks.length > 0 && (
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-amber-500 text-sm font-extrabold text-white tabular-nums">
            {tasks.length}
          </span>
        )}
      </div>
      {tasks.length === 0 ? (
        <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/50">
            <CircleCheck className="size-7" aria-hidden />
          </span>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-emerald-700">אף לקוח לא מעכב כרגע</p>
            <p className="max-w-64 text-xs leading-relaxed text-slate-500">
              כשמשימה של לקוח עוצרת שלב (למשל אחרי פגישה), היא תופיע כאן עד שהלקוח יסמן אותה כבוצעה.
            </p>
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-amber-100 bg-amber-50/30">
          {tasks.map((t) => (
            <BlockingTaskRow key={t.id} task={t} />
          ))}
        </ul>
      )}
    </section>
  );
}
