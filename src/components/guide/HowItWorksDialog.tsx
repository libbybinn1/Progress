"use client";
// src/components/guide/HowItWorksDialog.tsx — the header's "איך זה עובד?" help: the PDF's 4 steps in plain Hebrew.

import { useState } from "react";
import { CircleHelp, FileText, LayoutTemplate, Mic, BellRing, Route } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { openGuide } from "./guideState";

const STEPS = [
  {
    icon: LayoutTemplate,
    title: "מגדירים תבנית שירות",
    text: "פעם אחת בלבד: אילו מכסות יש בחבילה (פגישות פרונטליות, וידאו, שעות ייעוץ) ומה שלבי הליווי.",
  },
  {
    icon: FileText,
    title: "מעלים חוזה ללקוח",
    text: "ה-AI קורא את החוזה וממלא את המספרים בתבנית. מה שלא כתוב בחוזה מסומן להשלמה.",
  },
  {
    icon: Mic,
    title: "כל פגישה נספרת",
    text: "מקליטים את הפגישה מתוך האתר. הזמן יורד מהמכסה לבד, וה-AI מחלץ משימות ללקוח.",
  },
  {
    icon: BellRing,
    title: "תזכורות לפי הכללים שלך",
    text: "הלקוח מקבל תזכורת לפני שהמכסה נגמרת, וכשהיא נגמרת: מייל עם חידוש או סיום.",
  },
];

export function HowItWorksDialog() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <button
            type="button"
            title="איך זה עובד?"
            className="grid size-9 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-primary"
          />
        }
      >
        <CircleHelp className="size-[18px]" aria-hidden />
        <span className="sr-only">איך זה עובד?</span>
      </DialogTrigger>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">איך <bdi>ScopeGuard</bdi> עובד?</DialogTitle>
          <DialogDescription>
            החוזה הופך ללוח בקרה חי: מה כלול, כמה נשאר, ואצל מי הכדור. ארבעה צעדים:
          </DialogDescription>
        </DialogHeader>
        <ol className="space-y-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-indigo-50 text-primary">
                <s.icon className="size-4" aria-hidden />
              </span>
              <div>
                <div className="font-bold text-slate-900">
                  {i + 1}. {s.title}
                </div>
                <p className="text-sm leading-relaxed text-slate-600">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="rounded-xl bg-slate-50 p-3 text-sm leading-relaxed text-slate-600">
          <span className="font-semibold text-slate-800">שני צדדים, מסך אחד: </span>
          היועצת עובדת כאן. הלקוח רואה את אותו מידע ב{'"'}פורטל הלקוח{'"'}, בקישור אישי ובלי סיסמה, ומתעדכן בזמן אמת.
        </div>
        <DialogFooter>
          <Button
            onClick={() => {
              setOpen(false);
              openGuide();
            }}
          >
            <Route aria-hidden />
            פתיחת מסלול ההדגמה
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
