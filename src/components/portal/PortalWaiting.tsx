"use client";

// src/components/portal/PortalWaiting.tsx — top of the portal: "what's waiting for me now".
// A blocking task gets a big card with "ביצעתי" / "העלאת קובץ"; other open tasks are listed below it;
// when nothing is open the client sees a calm "all up to date".

import { useRef, useState } from "react";
import { Check, CheckCircle2, Hand, Paperclip, Upload } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import { formatDateHe } from "@/lib/format";
import { useAppStore } from "@/store/useAppStore";
import type { Task } from "@/types";
import { completeClientTask, useTaskOrigin } from "./shared";

interface Sent {
  title: string;
  fileName?: string;
}

function BlockingTaskCard({ task, onDone }: { task: Task; onDone: (s: Sent) => void }) {
  const stageTitle = useAppStore((s) => s.stages.find((st) => st.id === task.stageId)?.title);
  const origin = useTaskOrigin(task);
  const fileRef = useRef<HTMLInputElement>(null);

  const done = (fileName?: string) => {
    completeClientTask(task.id, fileName);
    onDone({ title: task.title, fileName });
  };

  return (
    <article className="rounded-2xl border-2 border-amber-400 bg-amber-50 p-4 shadow-lg shadow-amber-100 animate-in fade-in slide-in-from-top-1 duration-500 sm:p-6">
      <div className="flex items-center gap-2 text-sm font-bold text-amber-800">
        <span className="relative grid size-7 place-items-center rounded-full bg-amber-500 text-white" aria-hidden>
          <span className="absolute inset-0 animate-ping rounded-full bg-amber-400 opacity-40" />
          <Hand className="relative size-4" />
        </span>
        ממתין לך
      </div>
      <h2 className="mt-2 text-xl font-extrabold leading-snug text-slate-900 sm:text-2xl">{task.title}</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
        {stageTitle ? <>השלב &quot;{stageTitle}&quot; מחכה למשימה הזו. </> : null}
        ברגע שתסמנו — השלב ייפתח והיועצת תקבל עדכון.
      </p>
      {(origin || task.dueDate) && (
        <p className="mt-1 text-xs text-slate-500">
          {origin && <>מהפגישה: {origin}</>}
          {origin && task.dueDate && " · "}
          {task.dueDate && <>עד {formatDateHe(task.dueDate)}</>}
        </p>
      )}
      <div className="mt-4 grid gap-2 sm:flex sm:flex-wrap">
        <Button onClick={() => done()} className="h-12 px-6 text-base font-bold sm:min-w-40">
          <Check className="size-5" strokeWidth={3} aria-hidden />
          ביצעתי
        </Button>
        <Button
          variant="outline"
          onClick={() => fileRef.current?.click()}
          className="h-12 border-amber-300 bg-white px-6 text-base font-bold hover:bg-amber-100 sm:min-w-40"
        >
          <Upload className="size-5" aria-hidden />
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
  const origin = useTaskOrigin(task);
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
      <div className="min-w-0 flex-1 basis-56">
        <div className="text-sm font-semibold text-slate-900">{task.title}</div>
        <div className="text-xs text-slate-500">
          {origin ? <>מהפגישה: {origin}</> : "משימה בשלב"}
          {task.dueDate && <> · עד {formatDateHe(task.dueDate)}</>}
        </div>
      </div>
      <Button
        variant="outline"
        size="lg"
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

export function PortalWaiting({ contractId }: { contractId: string }) {
  const openTasks = useAppStore(
    useShallow((s) => s.tasks.filter((t) => t.contractId === contractId && t.owner === "client" && t.status === "todo")),
  );
  const [lastSent, setLastSent] = useState<Sent | null>(null);

  const blockers = openTasks.filter((t) => t.isBlocking);
  const others = openTasks.filter((t) => !t.isBlocking);

  const confirmation = lastSent && (
    <p className="flex items-start gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm text-emerald-800 ring-1 ring-emerald-200">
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
  );

  if (openTasks.length === 0) {
    return (
      <section aria-label="מה ממתין לך" className="space-y-2">
        <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:p-5">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-emerald-500 text-white" aria-hidden>
            <Check className="size-5" strokeWidth={3} />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 sm:text-lg">הכול מעודכן — אין משימות שממתינות לך</h2>
            <p className="text-xs text-slate-600">כשיתווספו משימות חדשות אחרי פגישה, הן יופיעו כאן.</p>
          </div>
        </div>
        {confirmation}
      </section>
    );
  }

  return (
    <section aria-label="מה ממתין לך" className="space-y-3">
      {confirmation}
      {blockers.map((t) => (
        <BlockingTaskCard key={t.id} task={t} onDone={setLastSent} />
      ))}
      {others.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:px-5">
          <h2 className="text-sm font-bold text-slate-900">
            {blockers.length > 0 ? "עוד משימות שלך" : "המשימות הפתוחות שלך"}
            <span className="font-normal text-slate-500"> · {others.length}</span>
          </h2>
          {blockers.length === 0 && (
            <p className="text-xs text-slate-500">שום דבר לא עוצר את הליווי — אפשר לסמן כשמסיימים.</p>
          )}
          <ul className="mt-1 divide-y divide-slate-100">
            {others.map((t) => (
              <OpenTaskRow key={t.id} task={t} onDone={setLastSent} />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
