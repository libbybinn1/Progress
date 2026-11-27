"use client";

// Tab 1 — the client hub (spec p.6–7, demo steps 3–7): the single "הצעד הבא" action, then a vertical stage list
// (only the current stage expanded), then a quiet "add stage" link.
import Link from "next/link";
import { useState } from "react";
import { Mic, Plus, Video } from "lucide-react";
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
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-sm font-medium text-slate-500 hover:text-indigo-700 hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <Plus className="size-3.5" aria-hidden /> הוספת שלב ללקוח זה
      </button>
    );
  }

  return (
    <Card size="sm">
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

/** The single primary call to action of the client file: the next meeting, or what the client owes. */
function NextStep({ stages }: { stages: Stage[] }) {
  const current = stages.find((st) => st.status === "blocked_by_client" || st.status === "active");
  const nextMeeting = useAppStore((s) =>
    current ? selectPlannedMeetingsForStage(s, current.id).find((p) => !p.done) : undefined,
  );
  const blocker = useAppStore((s) =>
    current?.status === "blocked_by_client"
      ? selectTasksForStage(s, current.id, "client").find((t) => t.isBlocking && t.status === "todo")
      : undefined,
  );

  if (!current) {
    const allDone = stages.length > 0 && stages.every((st) => st.status === "completed");
    return (
      <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
        <p className="text-xs font-semibold text-slate-500">הצעד הבא</p>
        <p className="mt-1 text-sm text-slate-800">
          {allDone ? "כל השלבים הושלמו." : "אין שלב פעיל. אפשר להתחיל את השלב הבא מהרשימה."}
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "flex flex-col gap-4 rounded-2xl border px-5 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between",
        blocker ? "border-amber-200 bg-amber-50/70" : "border-indigo-100 bg-indigo-50/60",
      )}
    >
      <div className="min-w-0 space-y-1">
        <p className={cn("text-xs font-semibold", blocker ? "text-amber-800" : "text-indigo-700")}>הצעד הבא</p>
        {blocker ? (
          <p className="text-base text-slate-900">
            ממתינים ללקוח: <strong>{blocker.title}</strong>
          </p>
        ) : nextMeeting ? (
          <>
            <p className="text-lg font-bold text-slate-900">{nextMeeting.title}</p>
            <p className="text-sm text-muted-foreground">
              {MODE_META[nextMeeting.mode].label} · שלב &quot;{current.title}&quot;
            </p>
          </>
        ) : (
          <p className="text-base text-slate-900">כל הפגישות בשלב התקיימו — אפשר לסיים את השלב או להוסיף פגישה.</p>
        )}
      </div>
      {nextMeeting && !blocker && (
        <Button
          size="lg"
          className="h-11 shrink-0 px-5 text-base"
          nativeButton={false}
          render={<Link href={`/provider/meeting/${nextMeeting.id}`} />}
        >
          {nextMeeting.mode === "video" ? <Video aria-hidden /> : <Mic aria-hidden />}
          {START_LABEL[nextMeeting.mode]}
        </Button>
      )}
    </div>
  );
}

export function StagesTab({ contractId }: { contractId: string }) {
  const stages = useAppStore(useShallow((s) => selectStagesForContract(s, contractId)));
  // The first upcoming stage gets a "start stage" control.
  const firstUpcomingId = stages.find((st) => st.status === "upcoming")?.id;

  return (
    <div className="space-y-6">
      {stages.length === 0 ? (
        <p className="text-sm text-muted-foreground">אין עדיין שלבים בחוזה זה.</p>
      ) : (
        <>
          <NextStep stages={stages} />
          <section aria-labelledby="stages-heading" className="space-y-2">
            <h2 id="stages-heading" className="text-sm font-semibold text-slate-500">
              שלבי התהליך
            </h2>
            <ol className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white shadow-sm">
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
          </section>
        </>
      )}
      <AddCustomStageForm contractId={contractId} />
    </div>
  );
}
