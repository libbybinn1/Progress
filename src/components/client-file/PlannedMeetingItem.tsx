"use client";

// A planned meeting inside a stage. Not done → "record" link. Done → recorded meeting + its tasks.
import Link from "next/link";
import { Mic } from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/store/useAppStore";
import { selectMeetingForPlanned, selectTasksForMeeting } from "@/store/selectors";
import { formatDateHe } from "@/lib/format";
import type { PlannedMeeting } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MODE_META } from "./labels";
import { TaskList } from "./TaskList";

function formatMinutes(minutes: number): string {
  if (minutes < 1) return `${Math.max(1, Math.round(minutes * 60))} שנ׳`;
  return `${Math.round(minutes)} דק׳`;
}

function RecordedMeeting({ plannedMeetingId }: { plannedMeetingId: string }) {
  const meeting = useAppStore((s) => selectMeetingForPlanned(s, plannedMeetingId));
  const tasks = useAppStore(useShallow((s) => (meeting ? selectTasksForMeeting(s, meeting.id) : [])));

  if (!meeting) {
    return <p className="text-xs text-muted-foreground">הפגישה סומנה כבוצעה, אך אין לה הקלטה.</p>;
  }

  const clientTasks = tasks.filter((t) => t.owner === "client");
  const providerTasks = tasks.filter((t) => t.owner === "provider");

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">
        התקיימה ב־{formatDateHe(meeting.startedAt)} · משך {formatMinutes(meeting.durationMinutes)}
      </p>
      {tasks.length === 0 ? (
        <p className="text-xs text-muted-foreground">אין משימות מפגישה זו.</p>
      ) : (
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          <TaskList title="משימות הלקוח" tasks={clientTasks} tone="client" />
          <TaskList title="משימות היועצת" tasks={providerTasks} tone="provider" />
        </div>
      )}
    </div>
  );
}

export function PlannedMeetingItem({ planned }: { planned: PlannedMeeting }) {
  const { label, Icon } = MODE_META[planned.mode];

  return (
    <li className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/60 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-slate-900">{planned.title}</span>
          <Badge variant="outline" className="bg-white text-slate-600">
            <Icon aria-hidden /> {label}
          </Badge>
          {planned.done && (
            <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">
              בוצעה
            </Badge>
          )}
        </div>
        {!planned.done && (
          <Button size="sm" nativeButton={false} render={<Link href={`/provider/meeting/${planned.id}`} />}>
            <Mic aria-hidden /> הקלטת פגישה
          </Button>
        )}
      </div>
      {planned.done && <RecordedMeeting plannedMeetingId={planned.id} />}
    </li>
  );
}
