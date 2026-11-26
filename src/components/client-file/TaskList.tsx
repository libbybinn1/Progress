"use client";

// Tasks of one meeting, for one owner. The provider can tick only their own tasks.
import { Check, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { formatDateHe } from "@/lib/format";
import type { Task } from "@/types";
import { Badge } from "@/components/ui/badge";

function TaskRow({ task }: { task: Task }) {
  const setTaskStatus = useAppStore((s) => s.setTaskStatus);
  const done = task.status === "done";
  const isProvider = task.owner === "provider";

  return (
    <li className="flex items-start gap-2 py-1.5">
      {isProvider ? (
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          aria-label={done ? `סימון "${task.title}" כפתוחה` : `סימון "${task.title}" כבוצעה`}
          onClick={() => setTaskStatus(task.id, done ? "todo" : "done")}
          className={cn(
            "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
            done ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-400 bg-white hover:border-indigo-600",
          )}
        >
          {done && <Check className="size-3" aria-hidden />}
        </button>
      ) : (
        // DECISION: client tasks are read-only on the provider side — only the client completes them (portal).
        <span
          aria-hidden
          className={cn(
            "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border",
            done ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-slate-100",
          )}
        >
          {done && <Check className="size-3" />}
        </span>
      )}
      <div className="min-w-0 flex-1 space-y-1">
        <p className={cn("text-sm text-slate-800", done && "text-muted-foreground line-through")}>{task.title}</p>
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <span>אחריות: {isProvider ? "היועצת" : "הלקוח"}</span>
          {task.dueDate && <span>· יעד {formatDateHe(task.dueDate)}</span>}
          <span className={done ? "text-emerald-700" : undefined}>· {done ? "בוצעה" : "פתוחה"}</span>
          {task.isBlocking && (
            <Badge className="border-warning-border bg-warning text-warning-foreground">חוסם</Badge>
          )}
          {task.source === "ai" && (
            <Badge variant="outline" className="border-indigo-200 bg-indigo-50 text-indigo-700">
              <Sparkles aria-hidden />
              <bdi>AI</bdi>
            </Badge>
          )}
        </div>
      </div>
    </li>
  );
}

export function TaskList({ title, tasks, tone }: { title: string; tasks: Task[]; tone: "client" | "provider" }) {
  return (
    <div
      className={cn(
        "rounded-xl border p-3",
        tone === "client" ? "border-amber-200 bg-amber-50/40" : "border-slate-200 bg-white",
      )}
    >
      <h4 className={cn("mb-1 text-xs font-bold", tone === "client" ? "text-amber-800" : "text-indigo-700")}>
        {title}
      </h4>
      {tasks.length === 0 ? (
        <p className="text-xs text-muted-foreground">אין משימות.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {tasks.map((t) => (
            <TaskRow key={t.id} task={t} />
          ))}
        </ul>
      )}
    </div>
  );
}
