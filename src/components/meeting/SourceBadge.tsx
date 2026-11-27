"use client";

import type { ResultSource } from "@/lib/recording/meetingApi";

/** Quiet "מקור: AI חי / מטמון" note: whether a result came from Azure or the cached fixture. */
export function SourceBadge({ source }: { source: ResultSource }) {
  return source === "live" ? (
    <span className="text-xs text-emerald-700">
      מקור: <bdi>AI</bdi> חי
    </span>
  ) : (
    <span className="text-xs text-muted-foreground">מקור: מטמון</span>
  );
}
