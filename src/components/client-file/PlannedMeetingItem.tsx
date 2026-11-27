"use client";

// One planned meeting in the "פגישות היועצת בשלב" column (spec p.6–7).
// Not done → a big start button (video / recording). Done → date · duration + "צפייה בתמלול".
import Link from "next/link";
import { CheckCircle2, FileText, Mic, Video } from "lucide-react";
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
  quiet,
}: {
  planned: PlannedMeeting;
  isNext: boolean;
  canStart: boolean;
  /** Later stages: a small start button, so the current stage stays visually primary. */
  quiet?: boolean;
}) {
  const { label, Icon } = MODE_META[planned.mode];
  const meeting = useAppStore((s) => (planned.done ? selectMeetingForPlanned(s, planned.id) : undefined));
  const href = `/provider/meeting/${planned.id}`;

  return (
    <li
      className={cn(
        "rounded-xl border p-3",
        planned.done ? "border-slate-200 bg-white" : isNext ? "border-indigo-200 bg-indigo-50/50" : "border-slate-200 bg-slate-50/60",
      )}
    >
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-lg",
            planned.done ? "bg-emerald-50 text-emerald-600" : "bg-white text-indigo-600 ring-1 ring-indigo-100",
          )}
        >
          {planned.done ? <CheckCircle2 className="size-5" /> : <Icon className="size-5" />}
        </span>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="font-medium text-slate-900">{planned.title}</p>
          <p className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
            <Icon className="size-3.5" aria-hidden /> {label}
            {planned.done &&
              (meeting ? (
                <span>
                  · התקיימה ב־{formatDateHe(meeting.startedAt)} · {formatMinutes(meeting.durationMinutes)}
                </span>
              ) : (
                <span>· בוצעה</span>
              ))}
          </p>
        </div>
      </div>

      {planned.done ? (
        <div className="mt-2 ps-12">
          <Link href={href} className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:underline">
            <FileText className="size-3.5" aria-hidden /> צפייה בתמלול
          </Link>
        </div>
      ) : (
        canStart && (
          <Button
            size={quiet ? "sm" : "lg"}
            variant={isNext ? "default" : "outline"}
            className={quiet ? "ms-12 mt-2" : "mt-3 h-11 w-full text-base"}
            nativeButton={false}
            render={<Link href={href} />}
          >
            {planned.mode === "video" ? <Video aria-hidden /> : <Mic aria-hidden />}
            {START_LABEL[planned.mode]}
          </Button>
        )
      )}
    </li>
  );
}
