"use client";

import { CalendarDays, CircleCheck, Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDateHe } from "@/lib/format";
import type { Task } from "@/types";

/**
 * One client task created from the meeting. Reads the live task from the store, so it flips to
 * "בוצע" when the client completes it in the other window.
 */
export function ExtractedTaskCard({ task, dueDateText }: { task: Task; dueDateText?: string }) {
  const done = task.status === "done";
  return (
    <li
      className={`rounded-xl border p-4 shadow-sm transition-colors duration-500 animate-in fade-in slide-in-from-bottom-2 ${
        task.isBlocking && !done
          ? "border-amber-300 bg-amber-50 shadow-amber-100 ring-2 ring-amber-100"
          : done
            ? "border-emerald-200 bg-emerald-50/40"
            : "border-slate-200 bg-white"
      }`}
    >
      <div className="flex items-start gap-3">
        {done ? (
          <CircleCheck className="mt-0.5 size-5 shrink-0 text-emerald-600" aria-hidden />
        ) : (
          <span className="mt-1 size-4 shrink-0 rounded-full border-2 border-slate-300" aria-hidden />
        )}
        <div className="min-w-0 flex-1 space-y-2">
          <p className={`font-medium leading-snug ${done ? "text-slate-500 line-through" : "text-slate-900"}`}>
            {task.title}
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {task.isBlocking && (
              <Badge variant="outline" className="border-amber-300 bg-amber-100 font-bold text-amber-800">
                <Lock aria-hidden />
                חוסם את השלב
              </Badge>
            )}
            {(task.dueDate || dueDateText) && (
              <Badge variant="outline" className="text-slate-600">
                <CalendarDays aria-hidden />
                {task.dueDate ? formatDateHe(task.dueDate) : dueDateText}
              </Badge>
            )}
            <Badge variant="secondary">באחריות הלקוח</Badge>
            {done && (
              <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">
                בוצע
              </Badge>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
