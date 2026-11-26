"use client";

import type { TranscriptLine } from "@/lib/recording/types";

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
    <ol className="max-h-[28rem] space-y-3 overflow-y-auto pe-1" aria-label="תמלול הפגישה">
      {transcript.map((line, i) => {
        const isProvider = line.speaker === "provider";
        return (
          <li key={i} className={`flex flex-col gap-1 ${isProvider ? "items-start" : "items-end"}`}>
            <span className={`text-xs font-medium ${isProvider ? "text-primary" : "text-slate-600"}`}>
              {isProvider ? providerName : clientName}
            </span>
            <p
              className={`max-w-[85%] rounded-xl px-3 py-2 text-sm leading-relaxed sm:max-w-[75%] ${
                isProvider
                  ? "rounded-ss-sm bg-accent text-slate-900"
                  : "rounded-se-sm border border-slate-200 bg-white text-slate-800"
              }`}
            >
              {line.text}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
