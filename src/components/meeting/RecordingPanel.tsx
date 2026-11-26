"use client";

import { Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDuration } from "@/lib/format";

/** Live recording state: pulsing red dot, mm:ss timer and the stop button. */
export function RecordingPanel({ elapsedSeconds, onStop, label }: { elapsedSeconds: number; onStop: () => void; label: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-xl border border-rose-200 bg-rose-50/60 px-4 py-6 sm:flex-row sm:justify-between sm:px-6">
      <div className="flex items-center gap-3">
        <span className="relative flex size-4" aria-hidden>
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-rose-500 opacity-60" />
          <span className="relative inline-flex size-4 rounded-full bg-rose-600" />
        </span>
        <span className="text-sm font-medium text-rose-700">{label}</span>
        <bdi dir="ltr" className="text-3xl font-bold tabular-nums text-slate-900" role="timer" aria-live="off">
          {formatDuration(elapsedSeconds)}
        </bdi>
      </div>
      <Button size="lg" variant="destructive" onClick={onStop} className="h-12 w-full px-8 text-base sm:w-auto">
        <Square className="fill-current" aria-hidden />
        עצור
      </Button>
    </div>
  );
}
