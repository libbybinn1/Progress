"use client";

import { Badge } from "@/components/ui/badge";
import type { ResultSource } from "@/lib/recording/meetingApi";

/** "מקור: AI חי / מטמון": shows whether a result came from Azure or the cached fixture. */
export function SourceBadge({ source }: { source: ResultSource }) {
  return source === "live" ? (
    <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">
      מקור: <bdi>AI</bdi> חי
    </Badge>
  ) : (
    <Badge variant="outline" className="border-slate-200 bg-slate-50 text-slate-600">
      מקור: מטמון
    </Badge>
  );
}
