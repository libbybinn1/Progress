"use client";

// src/components/portal/PortalWaiting.tsx — top of the portal: "what's waiting for me now".
// The single most important open task gets a card with "ביצעתי" / "העלאת קובץ"; further open tasks are
// plain rows below it; when nothing is open the client sees one calm line.

import { useRef, useState } from "react";
import { Check, CheckCircle2, Paperclip, Upload } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import { formatDateHe } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import type { Task } from "@/types";
import { completeClientTask, useTaskOrigin } from "./shared";

interface Sent {
  title: string;
  fileName?: string;
}

/** The one most important open task: big title, "ביצעתי" (the page's primary action) and "העלאת קובץ". */
function TopTaskCard({ task, onDone }: { task: Task; onDone: (s: Sent) => void }) {
  const stageTitle = useAppStore((s) => s.stages.find((st) => st.id === task.stageId)?.title);
  const origin = useTaskOrigin(task);
  const fileRef = useRef<HTMLInputElement>(null);

  const done = (fileName?: string) => {
    completeClientTask(task.id, fileName);
    onDone({ title: task.title, fileName });
  };

  const meta = [origin && `מהפגישה: ${origin}`, task.dueDate && `עד ${formatDateHe(task.dueDate)}`].filter(Boolean).join(" · ");

  return (
    <article
      className={cn(
        "rounded-2xl border bg-white p-5 shadow-sm animate-in fade-in duration-500 sm:p-6",
        task.isBlocking ? "border-amber-300 bg-amber-50/50" : "border-slate-200",
      )}
    >
      {task.isBlocking && stageTitle && (
        <p className="flex items-center gap-1.5 text-sm font-semibold text-amber-800">
          <span className="size-2 rounded-full bg-amber-500" aria-hidden />
          השלב &quot;{stageTitle}&quot; מחכה למשימה הזו
        </p>
      )}
      <h3 className={cn("text-xl font-bold leading-snug text-slate-900 sm:text-2xl", task.isBlocking && "mt-2")}>
        {task.title}
      </h3>
      {meta && <p className="mt-1 text-sm text-slate-500">{meta}</p>}
      <div className="mt-5 grid gap-2 sm:flex sm:flex-wrap">
        <Button onClick={() => done()} className="h-11 px-6 text-base font-bold sm:min-w-36">
          <Check className="size-5" strokeWidth={3} aria-hidden />
          ביצעתי
        </Button>
        <Button
          variant="outline"
          onClick={() => fileRef.current?.click()}
          className="h-11 bg-white px-5 text-base sm:min-w-36"
        >
          <Upload className="size-4.5" aria-hidden />
          העלאת קובץ
        </Button>
        <input
          ref={fileRef}
          type="file"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) done(file.name);
          }}
        />
      </div>
    </article>
  );
}

function OpenTaskRow({ task, onDone }: { task: Task; onDone: (s: Sent) => void }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="size-2 shrink-0 rounded-full bg-slate-300" aria-hidden />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-slate-900">{task.title}</div>
        {task.dueDate && <div className="text-xs text-slate-500">עד {formatDateHe(task.dueDate)}</div>}
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => {
          completeClientTask(task.id);
          onDone({ title: task.title });
        }}
      >
        <Check aria-hidden />
        ביצעתי
      </Button>
    </li>
  );
}

const byDue = (a: Task, b: Task) => (a.dueDate ?? "9999").localeCompare(b.dueDate ?? "9999");

export function PortalWaiting({ contractId }: { contractId: string }) {
  const openTasks = useAppStore(
    useShallow((s) => s.tasks.filter((t) => t.contractId === contractId && t.owner === "client" && t.status === "todo")),
  );
  const [lastSent, setLastSent] = useState<Sent | null>(null);

  // DECISION: the top card is the most important open task — a blocking one first, then the earliest due.
  const ordered = [...openTasks.filter((t) => t.isBlocking).sort(byDue), ...openTasks.filter((t) => !t.isBlocking).sort(byDue)];
  const [top, ...rest] = ordered;

  return (
    <section aria-labelledby="portal-waiting" className="space-y-3">
      <h2 id="portal-waiting" className="text-lg font-bold text-slate-900">
        ממתין לך
      </h2>
      {lastSent && (
        <p className="flex items-start gap-2 text-sm text-emerald-700" role="status">
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            &quot;{lastSent.title}&quot; סומנה כבוצעה
            {lastSent.fileName && (
              <>
                {" · "}
                <Paperclip className="inline size-3.5" aria-hidden /> הקובץ <bdi>{lastSent.fileName}</bdi> נשלח ליועצת
              </>
            )}
          </span>
        </p>
      )}
      {!top ? (
        <p className="flex items-center gap-2 text-sm text-slate-600">
          <CheckCircle2 className="size-5 shrink-0 text-emerald-500" aria-hidden />
          הכול מעודכן — אין כרגע משימות שממתינות לך.
        </p>
      ) : (
        <>
          <TopTaskCard key={top.id} task={top} onDone={setLastSent} />
          {rest.length > 0 && (
            <ul className="divide-y divide-slate-100 px-1">
              {rest.map((t) => (
                <OpenTaskRow key={t.id} task={t} onDone={setLastSent} />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
