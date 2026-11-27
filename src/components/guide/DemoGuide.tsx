"use client";
// src/components/guide/DemoGuide.tsx — "מסלול ההדגמה": the §6 demo script as a collapsible stepper,
// mounted at the top of every provider page. Progress is derived from the store (see demoSteps.ts).
// It is inline (not fixed), so it never covers content; the demo control panel stays separate.

import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, ChevronDown, ChevronLeft, ExternalLink, Lightbulb, Route, SlidersHorizontal } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { cn } from "@/lib/utils";
import { buildSteps, selectDemoFacts, type DemoFacts, type DemoStep } from "./demoSteps";
import { markVisited, setGuideOpen, useGuideOpenPref, useVisitedJson } from "./guideState";

function StepLink({ step, className, children }: { step: DemoStep; className: string; children: React.ReactNode }) {
  if (step.external) {
    return (
      <a href={step.href} target="_blank" rel="noopener noreferrer" className={className}>
        {children}
        <ExternalLink className="size-3.5" aria-hidden />
        <span className="sr-only">(נפתח בלשונית חדשה)</span>
      </a>
    );
  }
  return (
    <Link href={step.href} className={className}>
      {children}
      <ChevronLeft className="size-4" aria-hidden />
    </Link>
  );
}

/**
 * slot="layout" (provider layout): every provider page except the dashboard.
 * slot="dashboard": rendered by /provider under the welcome strip, so the greeting stays first.
 */
export function DemoGuide({ slot }: { slot: "layout" | "dashboard" }) {
  const pathname = usePathname();
  const factsJson = useAppStore((s) => JSON.stringify(selectDemoFacts(s)));
  const visitedJson = useVisitedJson();
  const steps = useMemo(
    () => buildSteps(JSON.parse(factsJson) as DemoFacts, JSON.parse(visitedJson) as string[]),
    [factsJson, visitedJson],
  );
  const pref = useGuideOpenPref();
  // Never chosen → open on the dashboard (the starting point), closed elsewhere.
  const open = pref === null ? pathname === "/provider" : pref === "1";
  const rootRef = useRef<HTMLElement>(null);

  // Step 1 has nothing to store: seeing the template page counts as done.
  useEffect(() => {
    if (pathname === "/provider/template") markVisited("template");
  }, [pathname]);

  // The header's "how it works" dialog can ask the guide to open and come into view.
  useEffect(() => {
    const onFocus = () => rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.addEventListener("scopeguard-guide-focus", onFocus);
    return () => window.removeEventListener("scopeguard-guide-focus", onFocus);
  }, []);

  const doneCount = steps.filter((s) => s.done).length;
  // "Next" = the first open step after the furthest done one (the presenter may skip steps 1–3);
  // when everything after it is done, fall back to the first open step.
  const lastDone = steps.findLastIndex((s) => s.done);
  const afterLast = steps.findIndex((s, i) => i > lastDone && !s.done);
  const currentIndex = afterLast >= 0 ? afterLast : steps.findIndex((s) => !s.done);
  const current = currentIndex >= 0 ? steps[currentIndex] : undefined;
  const demoPanelHref = `${pathname}?demo=1`;
  if ((slot === "layout") === (pathname === "/provider")) return null;

  return (
    <section
      ref={rootRef}
      id="demo-guide"
      aria-label="מסלול ההדגמה"
      className="mb-6 scroll-mt-28 overflow-hidden rounded-2xl border border-indigo-200 bg-gradient-to-l from-indigo-50 via-white to-white shadow-sm"
    >
      {/* Summary row: always visible. */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
        <button
          type="button"
          onClick={() => setGuideOpen(!open)}
          aria-expanded={open}
          aria-controls="demo-guide-steps"
          className="flex min-w-0 items-center gap-2 rounded-lg text-start"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground">
            <Route className="size-4" aria-hidden />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-bold text-slate-900">מסלול ההדגמה</span>
            <span className="block text-xs text-slate-500 tabular-nums">
              {doneCount} מתוך {steps.length} שלבים בוצעו
            </span>
          </span>
          <ChevronDown
            className={cn("size-4 shrink-0 text-slate-500 transition-transform", open && "rotate-180")}
            aria-hidden
          />
          <span className="sr-only">{open ? "הסתרת השלבים" : "הצגת כל השלבים"}</span>
        </button>

        {/* Progress bar (one segment per step). */}
        <div className="order-last flex w-full gap-1 sm:order-none sm:w-auto sm:flex-1 sm:px-2" aria-hidden>
          {steps.map((s, i) => (
            <span
              key={s.id}
              className={cn(
                "h-1.5 flex-1 rounded-full",
                s.done ? "bg-emerald-500" : i === currentIndex ? "bg-indigo-500" : "bg-slate-200",
              )}
            />
          ))}
        </div>

        {current ? (
          <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:flex-none">
            <span className="hidden truncate text-sm text-slate-600 md:inline">
              הבא: <span className="font-semibold text-slate-900">{currentIndex + 1}. {current.title}</span>
            </span>
            <StepLink
              step={current}
              className="flex shrink-0 items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground shadow-sm hover:bg-primary/85"
            >
              <span className="md:hidden">
                {currentIndex + 1}. {current.title}
              </span>
              <span className="hidden md:inline">{current.cta}</span>
            </StepLink>
          </div>
        ) : (
          <span className="flex-1 text-end text-sm font-semibold text-emerald-700 sm:flex-none">
            ✓ כל שלבי ההדגמה בוצעו
          </span>
        )}
      </div>

      {open && (
        <div id="demo-guide-steps" className="border-t border-indigo-100 bg-white/70 px-4 pb-4 pt-3">
          <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {steps.map((step, i) => {
              const isCurrent = i === currentIndex;
              return (
                <li
                  key={step.id}
                  aria-current={isCurrent ? "step" : undefined}
                  className={cn(
                    "flex gap-3 rounded-xl border p-3",
                    isCurrent
                      ? "border-indigo-300 bg-indigo-50/70 ring-2 ring-indigo-100"
                      : step.done
                        ? "border-slate-100 bg-slate-50/60"
                        : "border-slate-200 bg-white",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums",
                      step.done
                        ? "bg-emerald-500 text-white"
                        : isCurrent
                          ? "bg-primary text-primary-foreground"
                          : "bg-slate-100 text-slate-600",
                    )}
                  >
                    {step.done ? <Check className="size-4" aria-label="בוצע" /> : i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className={cn("pt-1 text-sm font-bold", step.done ? "text-slate-500" : "text-slate-900")}>
                        {step.title}
                      </div>
                      <StepLink
                        step={step}
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-xs font-bold",
                          isCurrent
                            ? "bg-primary text-primary-foreground hover:bg-primary/85"
                            : "bg-white text-primary ring-1 ring-slate-200 hover:bg-indigo-50",
                        )}
                      >
                        {step.cta}
                      </StepLink>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">{step.text}</p>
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
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>מומלץ: חלון היועצת משמאל וחלון הלקוח מימין, באותו דפדפן.</span>
            <Link href={demoPanelHref} className="inline-flex items-center gap-1 font-semibold text-primary hover:text-indigo-800">
              <SlidersHorizontal className="size-3.5" aria-hidden />
              לוח בקרת הדמו (איפוס, קפיצת ניצול)
            </Link>
          </div>
        </div>
      )}
    </section>
  );
}
