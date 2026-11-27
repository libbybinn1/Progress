"use client";

// src/components/portal/shared.tsx — small portal-only helpers: meeting labels, task origin, task completion.

import { Phone, UserRound, Video } from "lucide-react";
import { toast } from "sonner";
import { formatDateHe } from "@/lib/format";
import { useAppStore } from "@/store/useAppStore";
import type { MeetingMode, StageStatus, Task } from "@/types";

export const MODE_LABEL: Record<MeetingMode, string> = { in_person: "פרונטלית", video: "וידאו", phone: "טלפון" };
export const MODE_ICON: Record<MeetingMode, typeof Video> = { in_person: UserRound, video: Video, phone: Phone };

/** Client-facing stage wording, as in spec p.9. */
export const STAGE_LABEL: Record<StageStatus, string> = {
  completed: "הושלם",
  active: "עכשיו בעבודה",
  blocked_by_client: "חסום — ממתין לך",
  upcoming: "בהמשך",
};

export function durationHe(minutes: number): string {
  // Same precision as the provider side: 1 decimal under 10 minutes (the ~1-minute live demo meeting).
  if (minutes < 10) return `${Math.max(1, Math.round(minutes * 10) / 10)} דק׳`;
  if (minutes < 60) return `${Math.round(minutes)} דק׳`;
  const h = Math.round((minutes / 60) * 10) / 10;
  return h === 1 ? "שעה" : `${h} שעות`;
}

/** "הצגת מודל התמחור · וידאו · 12.11.2026" — the meeting a task came from, or null for manual tasks. */
export function useTaskOrigin(task: Task): string | null {
  const meeting = useAppStore((s) => (task.meetingId ? s.meetings.find((m) => m.id === task.meetingId) : undefined));
  const plannedTitle = useAppStore((s) =>
    meeting?.plannedMeetingId ? s.plannedMeetings.find((p) => p.id === meeting.plannedMeetingId)?.title : undefined,
  );
  if (!meeting) return null;
  return [plannedTitle ?? "פגישה", MODE_LABEL[meeting.mode], formatDateHe(meeting.startedAt)].join(" · ");
}

/**
 * Marks a client task done and tells the client what happened.
 * DECISION: there is no file storage — "uploading" only records the file name in the toast and
 * completes the task, exactly like "ביצעתי".
 */
export function completeClientTask(taskId: string, fileName?: string): void {
  const state = useAppStore.getState();
  const task = state.tasks.find((t) => t.id === taskId);
  if (!task || task.status === "done") return;
  const before = state.stages.find((s) => s.id === task.stageId)?.status;
  state.setTaskStatus(taskId, "done");
  const after = useAppStore.getState().stages.find((s) => s.id === task.stageId)?.status;

  if (fileName) toast.success("הקובץ נשלח ליועצת", { description: fileName });
  if (before === "blocked_by_client" && after !== "blocked_by_client") {
    toast.success("מעולה! השלב שוחרר", { description: "היועצת קיבלה עדכון ויכולה להמשיך בעבודה" });
  } else if (!fileName) {
    toast.success("המשימה סומנה כבוצעה");
  }
}

/** Undo a mis-click (re-blocks the stage if the task is blocking). */
export function reopenClientTask(taskId: string): void {
  useAppStore.getState().setTaskStatus(taskId, "todo");
  toast("המשימה חזרה לרשימת הפתוחות");
}
