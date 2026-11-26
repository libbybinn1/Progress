// Hebrew labels shared by the client-file views (A3).
import { Phone, Users, Video, type LucideIcon } from "lucide-react";
import type { MeetingMode, QuotaKey, ReminderRule } from "@/types";

export const MODE_META: Record<MeetingMode, { label: string; Icon: LucideIcon }> = {
  in_person: { label: "פרונטלי", Icon: Users },
  video: { label: "וידאו", Icon: Video },
  phone: { label: "טלפון", Icon: Phone },
};

export const MODE_OPTIONS: Record<MeetingMode, string> = {
  in_person: MODE_META.in_person.label,
  video: MODE_META.video.label,
  phone: MODE_META.phone.label,
};

// DECISION: fallback labels if a quota key is missing from the template.
export const QUOTA_LABEL_FALLBACK: Record<QuotaKey, string> = {
  in_person: "פגישות פרונטליות",
  video: "פגישות וידאו",
  consult_hours: "שעות ייעוץ",
};

/** Amount with its Hebrew unit: 1 → "פגישה אחת", 1.5 → "1.5 שעות". */
export function formatAmount(amount: number, unit: "meeting" | "hour"): string {
  const n = Number.isInteger(amount) ? String(amount) : amount.toFixed(2).replace(/\.?0+$/, "");
  if (unit === "hour") return amount === 1 ? "שעה אחת" : `${n} שעות`;
  return amount === 1 ? "פגישה אחת" : `${n} פגישות`;
}

/** Read-only Hebrew description of a reminder rule (see mockData DECISION on count/percent). */
export function describeReminderRule(rule: ReminderRule, quotaLabel: string, unit: "meeting" | "hour"): string {
  if (rule.kind === "percent") {
    return `כשהניצול של ${quotaLabel} מגיע ל־${rule.threshold}% ומעלה`;
  }
  return `כשנותרו ${formatAmount(rule.threshold, unit)} או פחות ב${quotaLabel}`;
}
