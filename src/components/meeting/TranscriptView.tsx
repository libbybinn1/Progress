"use client";

import type { TranscriptLine } from "@/lib/recording/types";
import { cn } from "@/lib/utils";

/** Speaker bubbles, RTL: the provider on the start side (right), the client on the end side. */
export function TranscriptView({
  transcript,
  providerName,
  clientName,
}: {
  transcript: TranscriptLine[];
  providerName: string;
  clientName: string;
}) {
  return (
    <ol className="max-h-[32rem] space-y-4 overflow-y-auto pe-1" aria-label="תמלול הפגישה">
      {transcript.map((line, i) => {
        const isProvider = line.speaker === "provider";
        const name = isProvider ? providerName : clientName;
        return (
          <li
            key={i}
            className={cn(
              "flex items-end gap-2 animate-in fade-in slide-in-from-bottom-1 duration-500",
              isProvider ? "flex-row" : "flex-row-reverse",
            )}
            style={{ animationDelay: `${Math.min(i, 12) * 60}ms`, animationFillMode: "both" }}
          >
            <span
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full text-xs font-bold",
                isProvider ? "bg-indigo-600 text-white shadow-sm shadow-indigo-200" : "bg-slate-200 text-slate-700",
              )}
              aria-hidden
            >
              {name.slice(0, 1)}
            </span>
            <div className={cn("flex min-w-0 max-w-[85%] flex-col gap-1 sm:max-w-[75%]", isProvider ? "items-start" : "items-end")}>
              <span className={cn("px-1 text-xs font-semibold", isProvider ? "text-primary" : "text-slate-500")}>{name}</span>
              <p
                className={cn(
                  "rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs",
                  isProvider
                    ? "rounded-es-md bg-indigo-600 text-white"
                    : "rounded-ee-md border border-slate-200 bg-white text-slate-800",
                )}
              >
                {line.text}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
