"use client";

// Presentation-only helpers for the meeting screen: the 3-step "what will happen" strip,
// the video "send the portal link" tip, and the end-of-meeting summary. No recording/usage logic here.
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, CircleCheck, Copy, ExternalLink, Lock, Send } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STEPS = [
  { title: "מתחילים", hint: "לוחצים על כפתור ההתחלה" },
  { title: "הזמן נספר אוטומטית", hint: "משך הפגישה נכנס לניצול" },
  { title: "תמלול ומשימות ללקוח", hint: "נוספות לפורטל, תחת הפגישה" },
] as const;

/** current: 0 before start, 1 while recording, 2 while transcribing/extracting, 3 when everything is done. */
export function MeetingSteps({ current }: { current: 0 | 1 | 2 | 3 }) {
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="מה יקרה בפגישה">
      {STEPS.map((s, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <li
            key={s.title}
            aria-current={now ? "step" : undefined}
            className={cn(
              "flex flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-center transition-colors duration-500 sm:flex-row sm:items-start sm:gap-3 sm:px-3 sm:text-start",
              done && "border-emerald-200 bg-emerald-50/60",
              now && "border-indigo-300 bg-indigo-50 ring-2 ring-indigo-100",
              !done && !now && "border-slate-200 bg-white",
            )}
          >
            <span
              aria-hidden
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold",
                done ? "bg-emerald-500 text-white" : now ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500",
              )}
            >
              {done ? <Check className="size-4" strokeWidth={3} /> : i + 1}
            </span>
            <span className="min-w-0">
              <span className={cn("block text-xs font-bold sm:text-sm", now ? "text-indigo-900" : "text-slate-800")}>{s.title}</span>
              <span className="hidden text-xs text-muted-foreground sm:block">{s.hint}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Video meetings: the client joins from the "פגישת וידאו" card in her portal. */
export function PortalLinkTip({ portalToken }: { portalToken: string }) {
  const [copied, setCopied] = useState(false);
  const path = `/portal/${portalToken}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked (insecure context) — the "open" link still works.
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-sky-200 bg-sky-50 p-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-start gap-2 text-sm text-sky-900">
        <Send className="mt-0.5 size-4 shrink-0" aria-hidden />
        <span>
          שלחי ללקוח את הקישור לפורטל — הוא יצטרף מכרטיס &apos;פגישת וידאו&apos;.
        </span>
      </p>
      <div className="flex shrink-0 gap-2">
        <Button size="sm" variant="outline" className="bg-white" onClick={() => void copy()}>
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copied ? "הועתק" : "העתקת הקישור"}
        </Button>
        <a href={path} target="_blank" rel="noreferrer" className={buttonVariants({ size: "sm", variant: "ghost" })}>
          <ExternalLink aria-hidden /> פתיחת הפורטל
        </a>
      </div>
    </div>
  );
}

/** Shown once the meeting is saved, transcribed and its tasks were added. */
export function MeetingSummary({
  clientId,
  durationText,
  usageText,
  taskCount,
  blocking,
}: {
  clientId: string;
  durationText: React.ReactNode;
  usageText: string;
  taskCount: number;
  blocking: boolean;
}) {
  return (
    <div className="space-y-4 rounded-2xl border border-emerald-200 bg-gradient-to-b from-emerald-50 to-white p-5 shadow-sm animate-in fade-in duration-500">
      <div className="flex items-start gap-3">
        <CircleCheck className="size-8 shrink-0 text-emerald-600" aria-hidden />
        <div className="space-y-1">
          <h2 className="text-xl font-extrabold text-slate-900">הפגישה נשמרה בתיק הלקוח</h2>
          <p className="text-sm text-slate-600">הכול עודכן אוטומטית. אין צורך לעשות שום דבר נוסף.</p>
        </div>
      </div>
      <ul className="space-y-2 text-sm text-slate-800">
        <li className="flex items-start gap-2">
          <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
          <span>
            משך הפגישה: {durationText} · {usageText}
          </span>
        </li>
        <li className="flex items-start gap-2">
          <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
          <span>התמלול נשמר — אפשר לחזור אליו בכל רגע</span>
        </li>
        <li className="flex items-start gap-2">
          <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden />
          <span>
            {taskCount === 0
              ? "לא זוהו משימות ללקוח בפגישה הזו"
              : taskCount === 1
                ? "משימה אחת נוספה לפורטל הלקוח"
                : `${taskCount} משימות נוספו לפורטל הלקוח`}
          </span>
        </li>
        {blocking && (
          <li className="flex items-start gap-2 font-medium text-amber-800">
            <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>יש משימה חוסמת — השלב ממתין עכשיו ללקוח</span>
          </li>
        )}
      </ul>
      <Link href={`/provider/clients/${clientId}`} className={buttonVariants({ size: "lg", className: "h-11 w-full px-6 text-base sm:w-auto" })}>
        <ArrowRight aria-hidden />
        חזרה לתיק הלקוח
      </Link>
    </div>
  );
}
