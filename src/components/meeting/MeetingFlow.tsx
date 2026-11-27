"use client";

// Presentation-only helpers for the meeting screen: the small 3-step strip,
// the video "send the portal link" tip, and the end-of-meeting summary. No recording/usage logic here.
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, CircleCheck, Copy, ExternalLink, Lock } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STEPS = ["מתחילים", "הזמן נספר אוטומטית", "תמלול ומשימות ללקוח"] as const;

/** current: 0 before start, 1 while recording, 2 while transcribing/extracting, 3 when everything is done. */
export function MeetingSteps({ current }: { current: 0 | 1 | 2 | 3 }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs" aria-label="מה יקרה בפגישה">
      {STEPS.map((title, i) => {
        const done = i < current;
        const now = i === current;
        return (
          <li key={title} aria-current={now ? "step" : undefined} className="flex items-center gap-2">
            {i > 0 && <span className="h-px w-4 bg-slate-200 sm:w-6" aria-hidden />}
            <span
              aria-hidden
              className={cn(
                "grid size-5 shrink-0 place-items-center rounded-full text-[10px] font-bold transition-colors duration-500",
                done ? "bg-emerald-500 text-white" : now ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500",
              )}
            >
              {done ? <Check className="size-3" strokeWidth={3} /> : i + 1}
            </span>
            <span className={cn(now ? "font-semibold text-indigo-800" : done ? "text-slate-600" : "text-muted-foreground")}>
              {title}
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
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-600">
      <span>הלקוח מצטרף מהפורטל שלו, מכרטיס &apos;פגישת וידאו&apos;.</span>
      <span className="flex gap-1">
        <Button size="sm" variant="ghost" className="text-indigo-700" onClick={() => void copy()}>
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copied ? "הועתק" : "העתקת הקישור"}
        </Button>
        <a href={path} target="_blank" rel="noreferrer" className={buttonVariants({ size: "sm", variant: "ghost", className: "text-indigo-700" })}>
          <ExternalLink aria-hidden /> פתיחת הפורטל
        </a>
      </span>
    </div>
  );
}

/** Shown once the meeting is saved and transcribed. */
export function MeetingSummary({
  clientId,
  durationText,
  usageText,
  taskCount,
  suggestedCount = 0,
  blocking,
}: {
  clientId: string;
  durationText: React.ReactNode;
  usageText: string;
  taskCount: number;
  /** Sample-transcript tasks still waiting for the provider to add them. */
  suggestedCount?: number;
  blocking: boolean;
}) {
  const tasksLine =
    suggestedCount > 0
      ? `${suggestedCount === 1 ? "משימה אחת מוצעת" : `${suggestedCount} משימות מוצעות`} — ממתינות לאישורך למטה`
      : taskCount === 0
        ? "לא זוהו משימות ללקוח"
        : taskCount === 1
          ? "משימה אחת נוספה לפורטל הלקוח"
          : `${taskCount} משימות נוספו לפורטל הלקוח`;

  return (
    <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm animate-in fade-in duration-500 sm:p-6">
      <div className="flex items-start gap-3">
        <CircleCheck className="size-7 shrink-0 text-emerald-600" aria-hidden />
        <div className="space-y-1">
          <h2 className="text-xl font-extrabold text-slate-900">הפגישה נשמרה</h2>
          <p className="text-sm text-slate-600">
            {durationText} · {usageText}
          </p>
          <p className="text-sm text-slate-600">{tasksLine}</p>
          {blocking && (
            <p className="flex items-center gap-1.5 text-sm font-medium text-amber-800">
              <Lock className="size-3.5 shrink-0" aria-hidden />
              יש משימה חוסמת — השלב ממתין עכשיו ללקוח
            </p>
          )}
        </div>
      </div>
      <Link
        href={`/provider/clients/${clientId}`}
        className={buttonVariants({
          size: "lg",
          variant: suggestedCount > 0 ? "outline" : "default",
          className: "h-11 w-full px-6 text-base sm:w-auto",
        })}
      >
        <ArrowRight aria-hidden />
        חזרה לתיק הלקוח
      </Link>
    </div>
  );
}
