"use client";

// Tab 1 — the client hub (spec p.6–7, demo steps 3–7): milestone strip + next step, then one card per stage.
import Link from "next/link";
import { useState } from "react";
import { Check, Mic, Pause, Plus, Video } from "lucide-react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/store/useAppStore";
import { selectPlannedMeetingsForStage, selectStagesForContract, selectTasksForStage } from "@/store/selectors";
import { cn } from "@/lib/utils";
import type { Stage } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MODE_META, START_LABEL } from "./labels";
import { StageCard } from "./StageCard";

const END = "end";

function AddCustomStageForm({ contractId }: { contractId: string }) {
  const stages = useAppStore(useShallow((s) => selectStagesForContract(s, contractId)));
  const addCustomStage = useAppStore((s) => s.addCustomStage);
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  // DECISION: default insertion point = end of the timeline.
  const [after, setAfter] = useState<string>(END);

  const items: Record<string, string> = { [END]: "בסוף התהליך" };
  for (const st of stages) items[String(st.order)] = `אחרי: ${st.order}. ${st.title}`;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    addCustomStage(contractId, t, after === END ? undefined : Number(after));
    toast.success(`השלב "${t}" נוסף ללקוח זה בלבד`, { description: "תבנית השירות לא השתנתה." });
    setTitle("");
    setAfter(END);
    setOpen(false);
  };

  if (!open) {
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Plus aria-hidden /> הוספת שלב ללקוח זה
      </Button>
    );
  }

  return (
    <Card size="sm" className="border-indigo-200">
      <CardContent>
        <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-1.5">
            <Label htmlFor="custom-stage-title">שם השלב</Label>
            <Input
              id="custom-stage-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="לדוגמה: גיוס אשראי"
              autoFocus
            />
          </div>
          <div className="space-y-1.5">
            <Label>מיקום</Label>
            <Select items={items} value={after} onValueChange={(v) => setAfter((v as string | null) ?? END)}>
              <SelectTrigger className="w-full sm:w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {stages.map((st) => (
                  <SelectItem key={st.id} value={String(st.order)}>
                    {items[String(st.order)]}
                  </SelectItem>
                ))}
                <SelectItem value={END}>{items[END]}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button type="submit" disabled={!title.trim()}>
              הוספה
            </Button>
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              ביטול
            </Button>
          </div>
        </form>
        <p className="mt-2 text-xs text-muted-foreground">השלב יתווסף לתיק של לקוח זה בלבד — תבנית השירות נשארת כפי שהיא.</p>
      </CardContent>
    </Card>
  );
}

const STATUS_TEXT: Record<Stage["status"], string> = {
  completed: "הושלם",
  active: "עכשיו בעבודה",
  blocked_by_client: "ממתין ללקוח",
  upcoming: "בהמשך",
};

/** Compact milestone strip + the single next action for the current stage. */
function RoadmapHeader({ stages }: { stages: Stage[] }) {
  const current = stages.find((st) => st.status === "blocked_by_client" || st.status === "active");
  const nextMeeting = useAppStore((s) =>
    current ? selectPlannedMeetingsForStage(s, current.id).find((p) => !p.done) : undefined,
  );
  const blocker = useAppStore((s) =>
    current?.status === "blocked_by_client"
      ? selectTasksForStage(s, current.id, "client").find((t) => t.isBlocking && t.status === "todo")
      : undefined,
  );

  return (
    <Card size="sm">
      <CardContent className="space-y-4">
        <ol className="flex flex-wrap gap-2" aria-label="מפת השלבים">
          {stages.map((st, i) => {
            const isCurrent = st.id === current?.id;
            return (
              <li key={st.id}>
                <a
                  href={`#stage-${st.id}`}
                  className={cn(
                    "flex items-center gap-2 rounded-full border py-1 ps-1 pe-3 text-xs transition-colors hover:bg-slate-50",
                    st.status === "completed" && "border-emerald-200 text-emerald-800",
                    st.status === "active" && "border-indigo-300 bg-indigo-50 font-bold text-indigo-800",
                    st.status === "blocked_by_client" && "border-amber-300 bg-amber-50 font-bold text-amber-900",
                    st.status === "upcoming" && "border-slate-200 text-slate-500",
                  )}
                  aria-current={isCurrent ? "step" : undefined}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "grid size-6 place-items-center rounded-full text-[11px] font-bold",
                      st.status === "completed" && "bg-emerald-500 text-white",
                      st.status === "active" && "bg-indigo-600 text-white",
                      st.status === "blocked_by_client" && "bg-amber-500 text-white",
                      st.status === "upcoming" && "bg-slate-200 text-slate-600",
                    )}
                  >
                    {st.status === "completed" ? (
                      <Check className="size-3.5" strokeWidth={3} />
                    ) : st.status === "blocked_by_client" ? (
                      <Pause className="size-3 fill-current" strokeWidth={0} />
                    ) : (
                      i + 1
                    )}
                  </span>
                  <span>{st.title}</span>
                  <span className="sr-only">— {STATUS_TEXT[st.status]}</span>
                </a>
              </li>
            );
          })}
        </ol>

        {current && (
          <div
            className={cn(
              "flex flex-col gap-3 rounded-xl p-3 sm:flex-row sm:items-center sm:justify-between",
              blocker ? "bg-amber-50 ring-1 ring-amber-200" : "bg-indigo-50 ring-1 ring-indigo-100",
            )}
          >
            <div className="space-y-0.5">
              <p className={cn("text-xs font-bold", blocker ? "text-amber-800" : "text-indigo-700")}>הצעד הבא</p>
              {blocker ? (
                <p className="text-sm text-slate-800">
                  ממתינים ללקוח שישלים: <strong>{blocker.title}</strong>
                </p>
              ) : nextMeeting ? (
                <p className="text-sm text-slate-800">
                  <strong>{nextMeeting.title}</strong> · {MODE_META[nextMeeting.mode].label} · שלב &quot;{current.title}&quot;
                </p>
              ) : (
                <p className="text-sm text-slate-800">כל הפגישות בשלב התקיימו. אפשר לסיים את השלב או להוסיף פגישה.</p>
              )}
            </div>
            {nextMeeting && !blocker && (
              <Button size="lg" className="h-11 px-5 text-base" nativeButton={false} render={<Link href={`/provider/meeting/${nextMeeting.id}`} />}>
                {nextMeeting.mode === "video" ? <Video aria-hidden /> : <Mic aria-hidden />}
                {START_LABEL[nextMeeting.mode]}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function StagesTab({ contractId }: { contractId: string }) {
  const stages = useAppStore(useShallow((s) => selectStagesForContract(s, contractId)));
  // The first upcoming stage gets a "start stage" control.
  const firstUpcomingId = stages.find((st) => st.status === "upcoming")?.id;

  return (
    <div className="space-y-5">
      {stages.length === 0 ? (
        <p className="text-sm text-muted-foreground">אין עדיין שלבים בחוזה זה.</p>
      ) : (
        <>
          <RoadmapHeader stages={stages} />
          <ol className="relative space-y-5 border-s-2 border-slate-200 ps-6">
            {stages.map((st, i) => (
              <StageCard
                key={st.id}
                stage={st}
                index={i + 1}
                nextStage={stages[i + 1]}
                isFirstUpcoming={st.id === firstUpcomingId}
              />
            ))}
          </ol>
        </>
      )}
      <AddCustomStageForm contractId={contractId} />
    </div>
  );
}
