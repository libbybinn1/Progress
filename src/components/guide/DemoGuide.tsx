"use client";
// src/components/guide/DemoGuide.tsx — "מסלול ההדגמה": the §6 demo script as ONE slim line under the header
// ("3/9 · הבא: … · המשך · כל השלבים"); the full step list opens in a dialog. Rendered only in demo mode
// (the same sticky `?demo=1` flag as the demo panel). Progress is derived from the store (see demoSteps.ts).

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, ChevronLeft, ExternalLink, FlaskConical, Lightbulb, Route } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { cn } from "@/lib/utils";
import { useDemoMode } from "@/components/demo/demoMode";
import { DemoControls } from "@/components/demo/DemoPanel";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { buildSteps, selectDemoFacts, type DemoFacts, type DemoStep } from "./demoSteps";
import { markVisited, setGuideOpen, useGuideOpenPref, useVisitedJson } from "./guideState";

function StepLink({
  step,
  className,
  children,
  onNavigate,
}: {
  step: DemoStep;
  className: string;
  children: React.ReactNode;
  onNavigate?: () => void;
}) {
  if (step.external) {
    return (
      <a href={step.href} target="_blank" rel="noopener noreferrer" className={className} onClick={onNavigate}>
        {children}
        <ExternalLink className="size-3.5" aria-hidden />
        <span className="sr-only">(נפתח בלשונית חדשה)</span>
      </a>
    );
  }
  return (
    <Link href={step.href} className={className} onClick={onNavigate}>
      {children}
      <ChevronLeft className="size-4" aria-hidden />
    </Link>
  );
}

function useSteps() {
  const factsJson = useAppStore((s) => JSON.stringify(selectDemoFacts(s)));
  const visitedJson = useVisitedJson();
  const steps = useMemo(
    () => buildSteps(JSON.parse(factsJson) as DemoFacts, JSON.parse(visitedJson) as string[]),
    [factsJson, visitedJson],
  );
  // "Next" = the first open step after the furthest done one (the presenter may skip steps 1–3);
  // when everything after it is done, fall back to the first open step.
  const lastDone = steps.findLastIndex((s) => s.done);
  const afterLast = steps.findIndex((s, i) => i > lastDone && !s.done);
  const currentIndex = afterLast >= 0 ? afterLast : steps.findIndex((s) => !s.done);
  return { steps, currentIndex, doneCount: steps.filter((s) => s.done).length };
}

function StepsDialog({ open, steps, currentIndex }: { open: boolean; steps: DemoStep[]; currentIndex: number }) {
  const close = () => setGuideOpen(false);
  return (
    <Dialog open={open} onOpenChange={(o) => setGuideOpen(o)}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">מסלול ההדגמה</DialogTitle>
          <DialogDescription>מומלץ: חלון היועצת משמאל וחלון הלקוח מימין, באותו דפדפן.</DialogDescription>
        </DialogHeader>
        <ol className="divide-y divide-slate-100">
          {steps.map((step, i) => {
            const isCurrent = i === currentIndex;
            return (
              <li key={step.id} aria-current={isCurrent ? "step" : undefined} className="flex gap-3 py-3">
                <span
                  className={cn(
                    "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold tabular-nums",
                    step.done
                      ? "bg-emerald-500 text-white"
                      : isCurrent
                        ? "bg-primary text-primary-foreground"
                        : "bg-slate-100 text-slate-600",
                  )}
                >
                  {step.done ? <Check className="size-3.5" aria-label="בוצע" /> : i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className={cn("text-sm font-bold", step.done ? "text-slate-500" : "text-slate-900")}>
                      {step.title}
                    </div>
                    <StepLink
                      step={step}
                      onNavigate={close}
                      className="inline-flex shrink-0 items-center gap-0.5 whitespace-nowrap text-xs font-semibold text-primary hover:text-indigo-800 hover:underline"
                    >
                      {step.cta}
                    </StepLink>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{step.text}</p>
                  {step.tip && !step.done && (
                    <p className="mt-1 flex items-start gap-1 text-xs text-amber-800">
                      <Lightbulb className="mt-0.5 size-3 shrink-0" aria-hidden />
                      <span>{step.tip}</span>
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </DialogContent>
    </Dialog>
  );
}

function DemoGuideBar() {
  const on = useDemoMode();
  const { steps, currentIndex, doneCount } = useSteps();
  const open = useGuideOpenPref() === "1";
  // Demo controls: a dropdown under this line, closed by default on every page (it used to float over content).
  // Remember the page it was opened on, so navigating away closes it.
  const pathname = usePathname();
  const [controlsPath, setControlsPath] = useState<string | null>(null);
  const controlsOpen = controlsPath === pathname;
  const setControlsOpen = (o: boolean) => setControlsPath(o ? pathname : null);
  const controlsRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!controlsOpen) return;
    const onDown = (e: PointerEvent) => {
      // Ignore clicks inside the panel and inside portals it opens (toasts, select popups).
      const t = e.target as Node;
      if (controlsRef.current?.contains(t) || !document.querySelector("main")?.contains(t)) return;
      setControlsPath(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setControlsPath(null);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [controlsOpen]);
  if (!on) return null;
  const current = currentIndex >= 0 ? steps[currentIndex] : undefined;

  return (
    <section aria-label="מסלול ההדגמה" className="relative z-30 border-b border-indigo-100 bg-indigo-50/60">
      <div className="relative mx-auto flex min-h-11 max-w-7xl items-center gap-x-3 px-4 py-1.5 text-sm sm:px-6 lg:px-8">
        <Route className="size-4 shrink-0 text-primary" aria-hidden />
        <div className="flex min-w-0 flex-1 items-center gap-1.5 text-slate-600">
          <span className="shrink-0 font-semibold text-slate-800 max-sm:sr-only">מסלול ההדגמה</span>
          <span className="shrink-0 text-slate-300 max-sm:hidden" aria-hidden>·</span>
          <span className="shrink-0 tabular-nums" aria-label={`${doneCount} מתוך ${steps.length} שלבים בוצעו`}>
            <bdi>{doneCount}/{steps.length}</bdi>
          </span>
          <span className="shrink-0 text-slate-300" aria-hidden>·</span>
          {current ? (
            <span className="min-w-0 truncate">
              הבא: <span className="font-semibold text-slate-900">{current.title}</span>
            </span>
          ) : (
            <span className="truncate font-semibold text-emerald-700">כל השלבים בוצעו</span>
          )}
        </div>
        {current && (
          <StepLink
            step={current}
            className="flex shrink-0 items-center gap-0.5 rounded-lg bg-white px-2.5 py-1 text-sm font-bold text-primary ring-1 ring-indigo-200 hover:bg-indigo-50"
          >
            המשך
          </StepLink>
        )}
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          className="shrink-0 whitespace-nowrap text-xs font-semibold text-primary hover:text-indigo-800 hover:underline"
        >
          כל השלבים
        </button>
        <div ref={controlsRef} className="shrink-0">
          <button
            type="button"
            onClick={() => setControlsOpen(!controlsOpen)}
            aria-expanded={controlsOpen}
            aria-controls="demo-controls"
            title="לוח בקרת דמו"
            className="flex items-center gap-1 rounded-lg px-1.5 py-1 text-xs font-semibold text-slate-600 hover:bg-white hover:text-slate-900 aria-expanded:bg-slate-900 aria-expanded:text-white"
          >
            <FlaskConical className="size-3.5" aria-hidden />
            <span className="max-sm:sr-only">בקרת דמו</span>
          </button>
          {controlsOpen && (
            <div className="absolute end-4 top-full z-50 mt-1 sm:end-6 lg:end-8">
              <DemoControls onClose={() => setControlsOpen(false)} />
            </div>
          )}
        </div>
      </div>
      <StepsDialog open={open} steps={steps} currentIndex={currentIndex} />
    </section>
  );
}

/** Mounted once in the provider layout, right under the header. Renders nothing outside demo mode. */
export function DemoGuide() {
  const pathname = usePathname();
  // Step 1 has nothing to store: seeing the template page counts as done (tracked even outside demo mode).
  useEffect(() => {
    if (pathname === "/provider/template") markVisited("template");
  }, [pathname]);

  return (
    <Suspense fallback={null}>
      <DemoGuideBar />
    </Suspense>
  );
}
