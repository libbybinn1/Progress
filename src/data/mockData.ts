// src/data/mockData.ts
// Seed data for the live demo. Shared contract — only the integrator (Dev A) edits this file.
// Content mirrors docs/ScopeGuard-spec.html (provider נועה ברק, client סטודיו לונה / דנה לוי).
//
// DECISION: dates are ISO strings in data; format to DD.MM.YYYY at render time (src/lib/format.ts).
// DECISION: a recorded meeting writes TWO usage events: +1 on its mode quota (in_person / video)
//           and +durationMinutes/60 on consult_hours. Phone meetings only count hours.
// DECISION: ReminderRule kind 'count' means "fire when remaining units <= threshold";
//           kind 'percent' means "fire when used % >= threshold".

import type {
  Client,
  Contract,
  Meeting,
  PlannedMeeting,
  ReminderRule,
  ServiceTemplate,
  Stage,
  SwapRequest,
  Task,
  UsageEvent,
} from '@/types';

// DECISION: there is no Provider type in §4 (single-provider demo); kept local to this file.
export interface MockProvider {
  id: string;
  name: string;
  businessName: string;
  email: string;
}

export const provider: MockProvider = {
  id: 'p-1',
  name: 'נועה ברק',
  businessName: 'נועה ברק — ייעוץ עסקי',
  email: 'noa@barak-consulting.co.il',
};

export const serviceTemplate: ServiceTemplate = {
  id: 'tpl-1',
  name: 'ליווי עסקי — תמחור ותזרים',
  quotaTypes: [
    { key: 'in_person', labelHe: 'פגישות פרונטליות', unit: 'meeting' },
    { key: 'video', labelHe: 'פגישות וידאו', unit: 'meeting' },
    { key: 'consult_hours', labelHe: 'שעות ייעוץ', unit: 'hour' },
  ],
  stages: [
    { id: 'tst-1', order: 1, title: 'אבחון ואיסוף נתונים' },
    { id: 'tst-2', order: 2, title: 'בניית מודל תמחור' },
    { id: 'tst-3', order: 3, title: 'תוכנית תזרים' },
    { id: 'tst-4', order: 4, title: 'הטמעה ובקרה' },
  ],
};

export const clients: Client[] = [
  { id: 'c-1', name: 'סטודיו לונה', contactName: 'דנה לוי', portalToken: 'luna-2026' },
];

export const contracts: Contract[] = [
  {
    id: 'ct-1',
    clientId: 'c-1',
    price: 12000,
    quotas: { in_person: 4, video: 6, consult_hours: 10 },
    availability: 'א׳–ה׳ 09:00–18:00',
    scopeIncluded: [
      'ייעוץ פיננסי ותזרים מזומנים',
      'תמחור מוצרים ושירותים',
      'בניית תוכנית עבודה רבעונית',
    ],
    scopeExcluded: [
      'ניהול קמפיינים ממומנים (פייסבוק/אינסטגרם)',
      'כתיבת תוכן שיווקי',
      'הנהלת חשבונות שוטפת',
    ],
  },
];

export const stages: Stage[] = [
  { id: 'st-1', contractId: 'ct-1', order: 1, title: 'אבחון ואיסוף נתונים', status: 'completed', isCustom: false },
  { id: 'st-2', contractId: 'ct-1', order: 2, title: 'בניית מודל תמחור', status: 'active', isCustom: false },
  { id: 'st-3', contractId: 'ct-1', order: 3, title: 'תוכנית תזרים', status: 'upcoming', isCustom: false },
  { id: 'st-4', contractId: 'ct-1', order: 4, title: 'הטמעה ובקרה', status: 'upcoming', isCustom: false },
];

export const plannedMeetings: PlannedMeeting[] = [
  // Stage 1 — completed
  { id: 'pm-1', stageId: 'st-1', title: 'פגישת היכרות ואבחון', mode: 'in_person', done: true },
  { id: 'pm-2', stageId: 'st-1', title: 'סקירת נתונים כספיים', mode: 'video', done: true },
  // Stage 2 — active (pm-4 is the meeting recorded live in the demo)
  { id: 'pm-3', stageId: 'st-2', title: 'פגישת מעקב תמחור ותזרים', mode: 'in_person', done: true },
  { id: 'pm-4', stageId: 'st-2', title: 'הצגת מודל התמחור', mode: 'video', done: false },
  // Stage 3
  { id: 'pm-5', stageId: 'st-3', title: 'בניית תחזית תזרים', mode: 'video', done: false },
  { id: 'pm-6', stageId: 'st-3', title: 'אישור תוכנית התזרים', mode: 'in_person', done: false },
  // Stage 4
  { id: 'pm-7', stageId: 'st-4', title: 'השקת המחירון החדש', mode: 'in_person', done: false },
  { id: 'pm-8', stageId: 'st-4', title: 'פגישת בקרה וסיכום', mode: 'video', done: false },
];

export const meetings: Meeting[] = [
  { id: 'mt-1', contractId: 'ct-1', stageId: 'st-1', plannedMeetingId: 'pm-1', mode: 'in_person', startedAt: '2026-11-03T10:00:00+02:00', durationMinutes: 90 },
  { id: 'mt-2', contractId: 'ct-1', stageId: 'st-1', plannedMeetingId: 'pm-2', mode: 'video', startedAt: '2026-11-10T14:00:00+02:00', durationMinutes: 60 },
  { id: 'mt-3', contractId: 'ct-1', stageId: 'st-2', plannedMeetingId: 'pm-3', mode: 'in_person', startedAt: '2026-11-24T11:00:00+02:00', durationMinutes: 90 },
];

export const tasks: Task[] = [
  // Stage 1
  { id: 't-1', contractId: 'ct-1', stageId: 'st-1', meetingId: 'mt-1', owner: 'client', title: 'להעלות דוחות כספיים של השנה האחרונה', dueDate: '2026-11-07', status: 'done', isBlocking: true, source: 'manual' },
  { id: 't-2', contractId: 'ct-1', stageId: 'st-1', meetingId: 'mt-2', owner: 'provider', title: 'לשלוח סיכום אבחון ללקוחה', dueDate: '2026-11-12', status: 'done', isBlocking: false, source: 'ai' },
  // Stage 2 — no open blocking task yet; the live demo adds one from the recording.
  { id: 't-3', contractId: 'ct-1', stageId: 'st-2', meetingId: 'mt-3', owner: 'provider', title: 'לשלוח טבלת תמחור מעודכנת', dueDate: '2026-11-26', status: 'todo', isBlocking: false, source: 'ai' },
  { id: 't-4', contractId: 'ct-1', stageId: 'st-2', meetingId: 'mt-3', owner: 'client', title: 'לאשר את רשימת השירותים לתמחור', dueDate: '2026-11-30', status: 'todo', isBlocking: false, source: 'ai' },
];

export const usageEvents: UsageEvent[] = [
  { id: 'u-1', contractId: 'ct-1', quota: 'in_person', amount: 1, meetingId: 'mt-1', at: '2026-11-03T11:30:00+02:00' },
  { id: 'u-2', contractId: 'ct-1', quota: 'consult_hours', amount: 1.5, meetingId: 'mt-1', at: '2026-11-03T11:30:00+02:00' },
  { id: 'u-3', contractId: 'ct-1', quota: 'video', amount: 1, meetingId: 'mt-2', at: '2026-11-10T15:00:00+02:00' },
  { id: 'u-4', contractId: 'ct-1', quota: 'consult_hours', amount: 1, meetingId: 'mt-2', at: '2026-11-10T15:00:00+02:00' },
  { id: 'u-5', contractId: 'ct-1', quota: 'in_person', amount: 1, meetingId: 'mt-3', at: '2026-11-24T12:30:00+02:00' },
  { id: 'u-6', contractId: 'ct-1', quota: 'consult_hours', amount: 1.5, meetingId: 'mt-3', at: '2026-11-24T12:30:00+02:00' },
  // Off-meeting prep work (e.g. building the pricing model)
  { id: 'u-7', contractId: 'ct-1', quota: 'consult_hours', amount: 2, at: '2026-11-21T16:00:00+02:00' },
];
// Seed totals: in_person 2/4 (50%), video 1/6 (17%), consult_hours 6/10 (60%).

export const reminderRules: ReminderRule[] = [
  { id: 'r-1', quota: 'consult_hours', kind: 'percent', threshold: 90, messageHe: 'ניצלת 90% מבנק שעות הייעוץ' },
  { id: 'r-2', quota: 'consult_hours', kind: 'percent', threshold: 100, messageHe: 'הגעת למכסת שעות הייעוץ המלאה' },
  { id: 'r-3', quota: 'video', kind: 'percent', threshold: 90, messageHe: 'ניצלת 90% מפגישות הווידאו' },
  { id: 'r-4', quota: 'in_person', kind: 'count', threshold: 1, messageHe: 'כמעט ניצלת את כל הפגישות הפרונטליות בחבילה' },
];

export const swapRequests: SwapRequest[] = [];

/** Everything the store is seeded with. `resetStore()` restores exactly this. */
export const initialData = {
  serviceTemplate,
  clients,
  contracts,
  stages,
  plannedMeetings,
  meetings,
  tasks,
  usageEvents,
  reminderRules,
  swapRequests,
};
export type InitialData = typeof initialData;
