"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDateHe } from "@/lib/format";
import type { Task } from "@/types";

/**
 * One client task created from the meeting, as a simple row. Reads the live task from the store,
 * so it flips to done when the client completes it in the other window.
 */
export function ExtractedTaskCard({ task, dueDateText }: { task: Task; dueDateText?: string }) {
  const done = task.status === "done";
  const due = task.dueDate ? formatDateHe(task.dueDate) : dueDateText;
  return (
    <li className="flex items-start gap-3 py-2.5 animate-in fade-in slide-in-from-bottom-1">
      <span
        role="img"
        aria-label={done ? "בוצעה" : "פתוחה"}
        className={cn(
          "mt-0.5 flex size-[18px] shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-500",
          done ? "border-emerald-600 bg-emerald-600 text-white" : task.isBlocking ? "border-amber-500" : "border-slate-300",
        )}
      >
        {done && <Check className="size-3" strokeWidth={3} aria-hidden />}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn("text-sm leading-snug", done ? "text-slate-500 line-through" : "text-slate-900")}>{task.title}</p>
        {due && <p className="mt-0.5 text-xs text-muted-foreground">עד {due}</p>}
      </div>
      {task.isBlocking && !done && (
        <span className="mt-0.5 shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">חוסם</span>
      )}
    </li>
  );
}
