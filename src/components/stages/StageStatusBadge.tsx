// src/components/stages/StageStatusBadge.tsx — stage status pill (provider + client wording).

import type { StageStatus } from "@/types";
import { cn } from "@/lib/utils";

export interface StageStatusBadgeProps {
  status: StageStatus;
  audience: "provider" | "client";
}

const STYLE: Record<StageStatus, string> = {
  completed: "border-emerald-200 bg-emerald-50 text-emerald-700",
  active: "border-indigo-200 bg-indigo-50 text-indigo-700",
  upcoming: "border-slate-200 bg-slate-100 text-slate-600",
  blocked_by_client: "border-warning-border bg-warning text-warning-foreground",
};

function label(status: StageStatus, audience: StageStatusBadgeProps["audience"]): string {
  switch (status) {
    case "completed":
      return "הושלם";
    case "active":
      return "בתהליך";
    case "upcoming":
      return "בהמשך";
    case "blocked_by_client":
      return audience === "client" ? "חסום — ממתין לך" : "חסום — ממתין ללקוח";
  }
}

export function StageStatusBadge({ status, audience }: StageStatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-bold",
        STYLE[status],
      )}
    >
      {status === "blocked_by_client" && <span aria-hidden>⏸️</span>}
      {status === "completed" && <span aria-hidden>✓</span>}
      {label(status, audience)}
    </span>
  );
}
