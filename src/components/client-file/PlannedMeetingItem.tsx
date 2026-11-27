"use client";

// One planned meeting row inside an expanded stage (spec p.6–7): mode icon · title · date/duration or "מתוכננת".
// Not done → a small outline "התחל" (the primary start button lives only in the "הצעד הבא" box).
// Done → date · duration + a quiet "תמלול" link.
import Link from "next/link";
import { CheckCircle2, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { selectMeetingForPlanned } from "@/store/selectors";
import { formatDateHe } from "@/lib/format";
import type { PlannedMeeting } from "@/types";
import { Button } from "@/components/ui/button";
import { MODE_META, START_LABEL } from "./labels";

function formatMinutes(minutes: number): string {
  if (minutes < 1) return `${Math.max(1, Math.round(minutes * 60))} שנ׳`;
  return `${Math.round(minutes)} דק׳`;
}

export function PlannedMeetingItem({
  planned,
  isNext,
  canStart,
}: {
  planned: PlannedMeeting;
  isNext: boolean;
  canStart: boolean;
}) {
  const { label, Icon } = MODE_META[planned.mode];
  const meeting = useAppStore((s) => (planned.done ? selectMeetingForPlanned(s, planned.id) : undefined));
  const href = `/provider/meeting/${planned.id}`;

  return (
    <li className="flex items-center gap-3 py-2.5">
      <span
        aria-hidden
        className={cn(
          "grid size-8 shrink-0 place-items-center rounded-full",
          planned.done ? "bg-emerald-50 text-emerald-600" : isNext ? "bg-indigo-50 text-indigo-600" : "bg-slate-100 text-slate-500",
        )}
      >
        {planned.done ? <CheckCircle2 className="size-4" /> : <Icon className="size-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn("truncate text-sm font-medium", planned.done ? "text-slate-600" : "text-slate-900")}>{planned.title}</p>
        <p className="text-xs text-muted-foreground">
          {label}
          {planned.done ? (
            meeting ? (
              <> · {formatDateHe(meeting.startedAt)} · {formatMinutes(meeting.durationMinutes)}</>
            ) : (
              <> · התקיימה</>
            )
          ) : isNext ? (
            <span className="font-medium text-indigo-700"> · הבאה בתור</span>
          ) : (
            <> · מתוכננת</>
          )}
        </p>
      </div>
      {planned.done ? (
        <Link
          href={href}
          className="inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-50 hover:text-indigo-700"
          aria-label={`צפייה בתמלול: ${planned.title}`}
        >
          <FileText className="size-3.5" aria-hidden /> תמלול
        </Link>
      ) : (
        canStart && (
          <Button
            size="sm"
            variant="outline"
            className="shrink-0"
            nativeButton={false}
            aria-label={`${START_LABEL[planned.mode]}: ${planned.title}`}
            render={<Link href={href} />}
          >
            התחל
          </Button>
        )
      )}
    </li>
  );
}
