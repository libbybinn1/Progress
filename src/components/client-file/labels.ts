// Hebrew labels shared by the client-file views (A3).
import { Phone, Users, Video, type LucideIcon } from "lucide-react";
import type { MeetingMode, QuotaKey, ReminderRule } from "@/types";

export const MODE_META: Record<MeetingMode, { label: string; Icon: LucideIcon }> = {
  in_person: { label: "פרונטלי", Icon: Users },
  video: { label: "וידאו", Icon: Video },
  phone: { label: "טלפון", Icon: Phone },
};

/** Start-button label on a planned meeting (spec p.6). */
export const START_LABEL: Record<MeetingMode, string> = {
  in_person: "התחל הקלטה",
  video: "התחל פגישת וידאו",
  phone: "התחל הקלטת שיחה",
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

/** Plain Hebrew sentence for a reminder rule. count → remaining ≤ X; percent → used % ≥ X (see STATUS DECISIONs). */
export function describeReminderRule(rule: ReminderRule, quotaLabel: string, unit: "meeting" | "hour"): string {
  if (rule.kind === "percent") {
    return `כשהלקוח ניצל ${rule.threshold}% מ${quotaLabel}`;
  }
  if (rule.threshold <= 0) return `כשנגמרו ה${quotaLabel}`;
  const verb = rule.threshold === 1 ? "כשנשארה" : "כשנשארו";
  return `${verb} ${formatAmount(rule.threshold, unit)} ב${quotaLabel}`;
}
