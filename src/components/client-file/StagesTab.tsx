"use client";

// Tab 1 — stages & meetings (demo steps 3, 6, 7). Vertical timeline of the contract's stages.
import { useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/store/useAppStore";
import { selectStagesForContract } from "@/store/selectors";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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

export function StagesTab({ contractId }: { contractId: string }) {
  const stages = useAppStore(useShallow((s) => selectStagesForContract(s, contractId)));
  // The first upcoming stage gets an "activate" control.
  const firstUpcomingId = stages.find((st) => st.status === "upcoming")?.id;

  return (
    <div className="space-y-4">
      {stages.length === 0 ? (
        <p className="text-sm text-muted-foreground">אין עדיין שלבים בחוזה זה.</p>
      ) : (
        <ol className="relative space-y-4 border-s-2 border-slate-200 ps-6">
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
      )}
      <AddCustomStageForm contractId={contractId} />
    </div>
  );
}
