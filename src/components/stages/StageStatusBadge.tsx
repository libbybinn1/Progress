// src/components/stages/StageStatusBadge.tsx — stage status pill (provider + client wording).

import type { StageStatus } from "@/types";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StageStatusBadgeProps {
  status: StageStatus;
  audience: "provider" | "client";
}

// Calm pill: soft tint, no border, no animation. Colour carries the meaning (done / now / waiting).
const STYLE: Record<StageStatus, string> = {
  completed: "bg-emerald-50 text-emerald-700",
  active: "bg-indigo-50 text-indigo-700",
  upcoming: "bg-slate-100 text-slate-500",
  blocked_by_client: "bg-amber-50 text-amber-800",
};

const DOT: Record<StageStatus, string> = {
  completed: "",
  active: "bg-indigo-500",
  upcoming: "bg-slate-400",
  blocked_by_client: "bg-amber-500",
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
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold",
        STYLE[status],
      )}
    >
      {status === "completed" ? (
        <Check className="size-3.5" strokeWidth={3} aria-hidden />
      ) : (
        <span className={cn("size-1.5 rounded-full", DOT[status])} aria-hidden />
      )}
      {label(status, audience)}
    </span>
  );
}
