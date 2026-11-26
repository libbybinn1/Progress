"use client";

// One stage on the timeline: status, custom tag, planned meetings, stage controls.
import { useState } from "react";
import { CheckCircle2, PlayCircle, Plus } from "lucide-react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/store/useAppStore";
import { selectPlannedMeetingsForStage } from "@/store/selectors";
import type { MeetingMode, Stage } from "@/types";
import { StageStatusBadge } from "@/components/stages/StageStatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MODE_OPTIONS } from "./labels";
import { PlannedMeetingItem } from "./PlannedMeetingItem";

function AddPlannedMeetingForm({ stageId, onDone }: { stageId: string; onDone: () => void }) {
  const addPlannedMeeting = useAppStore((s) => s.addPlannedMeeting);
  const [title, setTitle] = useState("");
  const [mode, setMode] = useState<MeetingMode>("video");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    addPlannedMeeting({ stageId, title: t, mode, done: false });
    toast.success(`הפגישה "${t}" נוספה לשלב`);
    onDone();
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-2 rounded-xl border border-dashed border-slate-300 p-3 sm:flex-row sm:items-end">
      <div className="flex-1 space-y-1.5">
        <Label htmlFor={`pm-title-${stageId}`}>שם הפגישה</Label>
        <Input
          id={`pm-title-${stageId}`}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="לדוגמה: פגישת מעקב"
          autoFocus
        />
      </div>
      <div className="space-y-1.5">
        <Label>אופן</Label>
        <Select items={MODE_OPTIONS} value={mode} onValueChange={(v) => v && setMode(v as MeetingMode)}>
          <SelectTrigger className="w-full sm:w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {(Object.keys(MODE_OPTIONS) as MeetingMode[]).map((m) => (
              <SelectItem key={m} value={m}>
                {MODE_OPTIONS[m]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={!title.trim()}>
          הוספה
        </Button>
        <Button type="button" size="sm" variant="ghost" onClick={onDone}>
          ביטול
        </Button>
      </div>
    </form>
  );
}

export function StageCard({
  stage,
  index,
  nextStage,
  isFirstUpcoming,
}: {
  stage: Stage;
  index: number;
  nextStage?: Stage;
  isFirstUpcoming: boolean;
}) {
  const planned = useAppStore(useShallow((s) => selectPlannedMeetingsForStage(s, stage.id)));
  const setStageStatus = useAppStore((s) => s.setStageStatus);
  const [adding, setAdding] = useState(false);

  const blocked = stage.status === "blocked_by_client";
  const completed = stage.status === "completed";
  const active = stage.status === "active";

  const complete = () => {
    setStageStatus(stage.id, "completed");
    // DECISION: completing a stage auto-activates the next stage if it is still upcoming.
    if (nextStage?.status === "upcoming") {
      setStageStatus(nextStage.id, "active");
      toast.success(`השלב "${stage.title}" הושלם`, { description: `השלב "${nextStage.title}" פעיל כעת.` });
    } else {
      toast.success(`השלב "${stage.title}" הושלם`);
    }
  };

  const activate = () => {
    setStageStatus(stage.id, "active");
    toast.success(`השלב "${stage.title}" פעיל כעת`);
  };

  return (
    <li className="relative">
      <span
        aria-hidden
        className={cn(
          "absolute -start-[33px] top-5 size-4 rounded-full border-2 border-white ring-2 transition-colors duration-500",
          completed && "bg-emerald-500 ring-emerald-200",
          active && "bg-indigo-600 ring-indigo-200",
          blocked && "bg-amber-500 ring-amber-200",
          stage.status === "upcoming" && "bg-slate-300 ring-slate-100",
        )}
      />
      <div
        className={cn(
          "space-y-3 rounded-2xl border bg-white p-4 shadow-sm transition-[border-color,box-shadow,background-color] duration-500 sm:p-5",
          blocked
            ? "border-2 border-amber-400 bg-amber-50/50 shadow-md shadow-amber-100 ring-4 ring-amber-100"
            : active
              ? "border-indigo-200 ring-1 ring-indigo-100"
              : "border-slate-200",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-bold text-slate-900 sm:text-lg">
              {index}. {stage.title}
            </h3>
            <StageStatusBadge status={stage.status} audience="provider" />
            {stage.isCustom && (
              <Badge variant="outline" className="border-indigo-200 bg-indigo-50 text-indigo-700">
                מותאם ללקוח
              </Badge>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {active && (
              <Button size="sm" variant="outline" onClick={complete}>
                <CheckCircle2 aria-hidden /> סימון השלב כהושלם
              </Button>
            )}
            {stage.status === "upcoming" && isFirstUpcoming && (
              <Button size="sm" variant="outline" onClick={activate}>
                <PlayCircle aria-hidden /> הפעלת השלב
              </Button>
            )}
          </div>
        </div>

        {blocked && (
          <div className="rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-amber-200 animate-in fade-in duration-500">
            ממתין ללקוח ⏸️ — השלב ימשיך כשהלקוח ישלים את המשימה החוסמת
          </div>
        )}

        {planned.length === 0 ? (
          <p className="text-xs text-muted-foreground">אין פגישות מתוכננות בשלב זה.</p>
        ) : (
          <ul className="space-y-2">
            {planned.map((pm) => (
              <PlannedMeetingItem key={pm.id} planned={pm} />
            ))}
          </ul>
        )}

        {adding ? (
          <AddPlannedMeetingForm stageId={stage.id} onDone={() => setAdding(false)} />
        ) : (
          !completed && (
            <Button size="sm" variant="ghost" className="text-indigo-700" onClick={() => setAdding(true)}>
              <Plus aria-hidden /> הוספת פגישה מתוכננת
            </Button>
          )
        )}
      </div>
    </li>
  );
}
