"use client";

import { Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDuration } from "@/lib/format";

// Decorative live-audio bars (static heights, animated with a staggered pulse).
const BARS = [40, 70, 55, 90, 65, 100, 75, 50, 85, 60, 95, 45, 70, 55, 80];

/** Live recording state: pulsing red dot, a big mm:ss timer and the stop button. */
export function RecordingPanel({ elapsedSeconds, onStop, label }: { elapsedSeconds: number; onStop: () => void; label: string }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-rose-200 bg-gradient-to-b from-rose-50 to-white px-4 py-6 shadow-sm shadow-rose-100 sm:px-8 sm:py-8">
      <div className="flex flex-col items-center gap-5 text-center">
        <div className="inline-flex items-center gap-2.5 rounded-full bg-rose-600 px-3.5 py-1.5 text-white shadow-md shadow-rose-200">
          <span className="relative flex size-2.5" aria-hidden>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-white opacity-75" />
            <span className="relative inline-flex size-2.5 rounded-full bg-white" />
          </span>
          <span className="text-sm font-bold">{label}</span>
        </div>

        <bdi
          dir="ltr"
          className="text-6xl font-extrabold leading-none tracking-tight tabular-nums text-slate-900 sm:text-7xl"
          role="timer"
          aria-live="off"
        >
          {formatDuration(elapsedSeconds)}
        </bdi>

        <div className="flex h-10 items-center justify-center gap-1" aria-hidden>
          {BARS.map((h, i) => (
            <span
              key={i}
              className="w-1.5 animate-pulse rounded-full bg-rose-400/80"
              style={{ height: `${h}%`, animationDelay: `${(i % 5) * 150}ms`, animationDuration: "1.1s" }}
            />
          ))}
        </div>

        <p className="text-xs text-slate-500">משך ההקלטה ייכנס אוטומטית לניצול החבילה</p>

        <Button
          size="lg"
          variant="destructive"
          onClick={onStop}
          className="h-14 w-full rounded-xl bg-rose-600 px-10 text-lg font-bold text-white shadow-lg shadow-rose-200 hover:bg-rose-700 sm:w-auto"
        >
          <Square className="size-5 fill-current" aria-hidden />
          עצור
        </Button>
      </div>
    </div>
  );
}
