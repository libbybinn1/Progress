"use client";
// src/components/dashboard/OpenBlockingTasks.tsx — open blocking client tasks across all contracts.

import Link from "next/link";
import { CircleCheck, TriangleAlert } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/store/useAppStore";
import { selectClient, selectContract, selectOpenBlockingTasks } from "@/store/selectors";
import { formatDateHe } from "@/lib/format";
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
    <li className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <div className="font-semibold text-slate-900">{task.title}</div>
        <div className="text-xs text-slate-500">
          {stage ? `שלב: ${stage.title}` : "שלב לא ידוע"} · {meetingLabel}
          {task.dueDate && ` · יעד: ${formatDateHe(task.dueDate)}`}
        </div>
      </div>
      {client && (
        <Link
          href={`/provider/clients/${client.id}`}
          className="shrink-0 text-sm font-semibold text-primary hover:text-indigo-800"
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
      className="overflow-hidden rounded-xl border border-slate-200 bg-card shadow-sm"
    >
      <div className="flex items-center gap-2 border-b border-slate-100 p-5">
        <TriangleAlert className="size-5 text-warning-foreground" aria-hidden />
        <div>
          <h2 id="blockers-heading" className="text-lg font-bold text-slate-900">
            משימות חוסמות פתוחות
          </h2>
          <p className="text-xs text-slate-500">משימות של לקוחות שמעכבות את התקדמות השלב</p>
        </div>
      </div>
      {tasks.length === 0 ? (
        <div className="flex items-center gap-2 p-5 text-sm text-emerald-700">
          <CircleCheck className="size-4" aria-hidden />
          אין משימות חוסמות פתוחות — כל השלבים מתקדמים כמתוכנן.
        </div>
      ) : (
        <ul className="divide-y divide-slate-100 bg-warning/20">
          {tasks.map((t) => (
            <BlockingTaskRow key={t.id} task={t} />
          ))}
        </ul>
      )}
    </section>
  );
}
