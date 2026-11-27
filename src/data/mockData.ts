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
  // Extra demo clients so the dashboard looks like a real practice. All stay below every reminder
  // threshold (< 90%, in-person remaining >= 2), so nothing fires on load or reset. c-1 stays first:
  // the demo panel, pm-4 and the runbook all target it.
  { id: 'c-2', name: 'קפה גליל בוטיק', contactName: 'יוסי כהן', portalToken: 'galil-2026' },
  { id: 'c-3', name: 'טק-סולושנס בע״מ', contactName: 'מיכל אברהמי', portalToken: 'techsol-2026' },
  { id: 'c-4', name: 'סטודיו נשימה', contactName: 'שירן מזרחי', portalToken: 'neshima-2026' },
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
  {
    id: 'ct-2',
    clientId: 'c-2',
    price: 8400,
    quotas: { in_person: 6, video: 4, consult_hours: 8 },
    availability: 'א׳–ה׳ 08:00–16:00',
    scopeIncluded: ['ליווי הקמת סניף שני', 'בניית תפריט ותמחור מנות', 'גיוס מנהל סניף'],
    scopeExcluded: ['עיצוב גרפי לתפריטים', 'ייעוץ משפטי לחוזה שכירות'],
  },
  {
    id: 'ct-3',
    clientId: 'c-3',
    price: 15000,
    quotas: { in_person: 4, video: 8, consult_hours: 16 },
    availability: 'א׳–ה׳ 09:00–19:00',
    scopeIncluded: ['אסטרטגיית מכירות B2B', 'הטמעת תהליך CRM', 'אימון צוות מכירות'],
    scopeExcluded: ['פיתוח קוד או אינטגרציות API'],
  },
  {
    id: 'ct-4',
    clientId: 'c-4',
    price: 6000,
    quotas: { in_person: 3, video: 6, consult_hours: 8 },
    availability: 'א׳–ה׳ 10:00–18:00',
    scopeIncluded: ['תמחור מנויים וכרטיסיות', 'תוכנית שימור מתאמנים'],
    scopeExcluded: ['ניהול רשתות חברתיות', 'צילום ותוכן'],
  },
];

export const stages: Stage[] = [
  { id: 'st-1', contractId: 'ct-1', order: 1, title: 'אבחון ואיסוף נתונים', status: 'completed', isCustom: false },
  { id: 'st-2', contractId: 'ct-1', order: 2, title: 'בניית מודל תמחור', status: 'active', isCustom: false },
  { id: 'st-3', contractId: 'ct-1', order: 3, title: 'תוכנית תזרים', status: 'upcoming', isCustom: false },
  { id: 'st-4', contractId: 'ct-1', order: 4, title: 'הטמעה ובקרה', status: 'upcoming', isCustom: false },
  // ct-2 — קפה גליל: well into the process
  { id: 'st-21', contractId: 'ct-2', order: 1, title: 'אבחון ואיסוף נתונים', status: 'completed', isCustom: false },
  { id: 'st-22', contractId: 'ct-2', order: 2, title: 'בניית מודל תמחור', status: 'completed', isCustom: false },
  { id: 'st-23', contractId: 'ct-2', order: 3, title: 'תוכנית תזרים', status: 'active', isCustom: false },
  { id: 'st-24', contractId: 'ct-2', order: 4, title: 'הטמעה ובקרה', status: 'upcoming', isCustom: false },
  // ct-3 — טק-סולושנס: just started
  { id: 'st-31', contractId: 'ct-3', order: 1, title: 'אבחון ואיסוף נתונים', status: 'active', isCustom: false },
  { id: 'st-32', contractId: 'ct-3', order: 2, title: 'בניית מודל תמחור', status: 'upcoming', isCustom: false },
  { id: 'st-33', contractId: 'ct-3', order: 3, title: 'תוכנית תזרים', status: 'upcoming', isCustom: false },
  { id: 'st-34', contractId: 'ct-3', order: 4, title: 'הטמעה ובקרה', status: 'upcoming', isCustom: false },
  // ct-4 — סטודיו נשימה: blocked, waiting for the client (shows the blocked state on the dashboard)
  { id: 'st-41', contractId: 'ct-4', order: 1, title: 'אבחון ואיסוף נתונים', status: 'completed', isCustom: false },
  { id: 'st-42', contractId: 'ct-4', order: 2, title: 'בניית מודל תמחור', status: 'blocked_by_client', isCustom: false },
  { id: 'st-43', contractId: 'ct-4', order: 3, title: 'תוכנית תזרים', status: 'upcoming', isCustom: false },
  { id: 'st-44', contractId: 'ct-4', order: 4, title: 'הטמעה ובקרה', status: 'upcoming', isCustom: false },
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
  // ct-2
  { id: 'pm-21', stageId: 'st-21', title: 'פגישת אבחון בבית הקפה', mode: 'in_person', done: true },
  { id: 'pm-22', stageId: 'st-21', title: 'סקירת דוחות מכירה', mode: 'video', done: true },
  { id: 'pm-23', stageId: 'st-22', title: 'בניית תפריט ותמחור מנות', mode: 'in_person', done: true },
  { id: 'pm-24', stageId: 'st-22', title: 'אישור המחירון החדש', mode: 'video', done: true },
  { id: 'pm-25', stageId: 'st-23', title: 'ראיונות למנהל סניף', mode: 'in_person', done: true },
  { id: 'pm-26', stageId: 'st-23', title: 'תחזית תזרים לסניף השני', mode: 'video', done: false },
  { id: 'pm-27', stageId: 'st-24', title: 'פתיחת הסניף השני', mode: 'in_person', done: false },
  { id: 'pm-28', stageId: 'st-24', title: 'בקרת חודש ראשון', mode: 'video', done: false },
  // ct-3
  { id: 'pm-31', stageId: 'st-31', title: 'סדנת פייפליין מכירות B2B', mode: 'in_person', done: true },
  { id: 'pm-32', stageId: 'st-31', title: 'מיפוי תהליך המכירה הקיים', mode: 'video', done: false },
  { id: 'pm-33', stageId: 'st-32', title: 'תמחור חבילות ללקוחות עסקיים', mode: 'video', done: false },
  { id: 'pm-34', stageId: 'st-32', title: 'אימון צוות המכירות', mode: 'in_person', done: false },
  { id: 'pm-35', stageId: 'st-33', title: 'תחזית הכנסות רבעונית', mode: 'video', done: false },
  { id: 'pm-36', stageId: 'st-33', title: 'סימולציית שיחות מכירה', mode: 'in_person', done: false },
  { id: 'pm-37', stageId: 'st-34', title: 'סקירת ביצועי רבעון', mode: 'video', done: false },
  { id: 'pm-38', stageId: 'st-34', title: 'פגישת סיכום והמשך', mode: 'in_person', done: false },
  // ct-4
  { id: 'pm-41', stageId: 'st-41', title: 'פגישת היכרות ומיפוי מנויים', mode: 'in_person', done: true },
  { id: 'pm-42', stageId: 'st-41', title: 'ניתוח נטישת מתאמנים', mode: 'video', done: true },
  { id: 'pm-43', stageId: 'st-42', title: 'בניית מודל המנויים', mode: 'video', done: true },
  { id: 'pm-44', stageId: 'st-42', title: 'הצגת מחירון המנויים', mode: 'in_person', done: false },
  { id: 'pm-45', stageId: 'st-43', title: 'תוכנית שימור מתאמנים', mode: 'video', done: false },
  { id: 'pm-46', stageId: 'st-43', title: 'תחזית הכנסות ממנויים', mode: 'video', done: false },
  { id: 'pm-47', stageId: 'st-44', title: 'השקת המחירון בסטודיו', mode: 'in_person', done: false },
  { id: 'pm-48', stageId: 'st-44', title: 'בקרה וסיכום', mode: 'video', done: false },
];

export const meetings: Meeting[] = [
  { id: 'mt-1', contractId: 'ct-1', stageId: 'st-1', plannedMeetingId: 'pm-1', mode: 'in_person', startedAt: '2026-11-03T10:00:00+02:00', durationMinutes: 90 },
  { id: 'mt-2', contractId: 'ct-1', stageId: 'st-1', plannedMeetingId: 'pm-2', mode: 'video', startedAt: '2026-11-10T14:00:00+02:00', durationMinutes: 60 },
  { id: 'mt-3', contractId: 'ct-1', stageId: 'st-2', plannedMeetingId: 'pm-3', mode: 'in_person', startedAt: '2026-11-24T11:00:00+02:00', durationMinutes: 90 },
  { id: 'mt-21', contractId: 'ct-2', stageId: 'st-21', plannedMeetingId: 'pm-21', mode: 'in_person', startedAt: '2026-10-06T09:00:00+03:00', durationMinutes: 60 },
  { id: 'mt-22', contractId: 'ct-2', stageId: 'st-21', plannedMeetingId: 'pm-22', mode: 'video', startedAt: '2026-10-14T13:00:00+03:00', durationMinutes: 45 },
  { id: 'mt-23', contractId: 'ct-2', stageId: 'st-22', plannedMeetingId: 'pm-23', mode: 'in_person', startedAt: '2026-10-27T09:30:00+02:00', durationMinutes: 90 },
  { id: 'mt-24', contractId: 'ct-2', stageId: 'st-22', plannedMeetingId: 'pm-24', mode: 'video', startedAt: '2026-11-05T12:00:00+02:00', durationMinutes: 45 },
  { id: 'mt-25', contractId: 'ct-2', stageId: 'st-23', plannedMeetingId: 'pm-25', mode: 'in_person', startedAt: '2026-11-22T10:00:00+02:00', durationMinutes: 60 },
  { id: 'mt-31', contractId: 'ct-3', stageId: 'st-31', plannedMeetingId: 'pm-31', mode: 'in_person', startedAt: '2026-11-20T14:00:00+02:00', durationMinutes: 120 },
  { id: 'mt-41', contractId: 'ct-4', stageId: 'st-41', plannedMeetingId: 'pm-41', mode: 'in_person', startedAt: '2026-11-02T11:00:00+02:00', durationMinutes: 60 },
  { id: 'mt-42', contractId: 'ct-4', stageId: 'st-41', plannedMeetingId: 'pm-42', mode: 'video', startedAt: '2026-11-09T18:00:00+02:00', durationMinutes: 60 },
  { id: 'mt-43', contractId: 'ct-4', stageId: 'st-42', plannedMeetingId: 'pm-43', mode: 'video', startedAt: '2026-11-18T18:00:00+02:00', durationMinutes: 60 },
];

export const tasks: Task[] = [
  // Stage 1
  { id: 't-1', contractId: 'ct-1', stageId: 'st-1', meetingId: 'mt-1', owner: 'client', title: 'להעלות דוחות כספיים של השנה האחרונה', dueDate: '2026-11-07', status: 'done', isBlocking: true, source: 'manual' },
  { id: 't-2', contractId: 'ct-1', stageId: 'st-1', meetingId: 'mt-2', owner: 'provider', title: 'לשלוח סיכום אבחון ללקוחה', dueDate: '2026-11-12', status: 'done', isBlocking: false, source: 'ai' },
  // Stage 2 — no open blocking task yet; the live demo adds one from the recording.
  { id: 't-3', contractId: 'ct-1', stageId: 'st-2', meetingId: 'mt-3', owner: 'provider', title: 'לשלוח טבלת תמחור מעודכנת', dueDate: '2026-11-26', status: 'todo', isBlocking: false, source: 'ai' },
  { id: 't-4', contractId: 'ct-1', stageId: 'st-2', meetingId: 'mt-3', owner: 'client', title: 'לאשר את רשימת השירותים לתמחור', dueDate: '2026-11-30', status: 'todo', isBlocking: false, source: 'ai' },
  // ct-2
  { id: 't-21', contractId: 'ct-2', stageId: 'st-21', meetingId: 'mt-21', owner: 'client', title: 'להעביר דוחות מכירה של חצי השנה האחרונה', dueDate: '2026-10-10', status: 'done', isBlocking: true, source: 'manual' },
  { id: 't-22', contractId: 'ct-2', stageId: 'st-22', meetingId: 'mt-23', owner: 'provider', title: 'לשלוח טבלת עלות מנה לכל פריט בתפריט', dueDate: '2026-10-30', status: 'done', isBlocking: false, source: 'ai' },
  { id: 't-23', contractId: 'ct-2', stageId: 'st-22', meetingId: 'mt-24', owner: 'client', title: 'לאשר את המחירון החדש מול הצוות', dueDate: '2026-11-08', status: 'done', isBlocking: true, source: 'ai' },
  { id: 't-24', contractId: 'ct-2', stageId: 'st-23', meetingId: 'mt-25', owner: 'provider', title: 'לשלוח חוות דעת מסכמת על המועמדים', dueDate: '2026-11-25', status: 'done', isBlocking: false, source: 'ai' },
  { id: 't-25', contractId: 'ct-2', stageId: 'st-23', meetingId: 'mt-25', owner: 'client', title: 'לשלוח הצעת שכר למועמד המוביל', dueDate: '2026-11-29', status: 'todo', isBlocking: false, source: 'ai' },
  // ct-3
  { id: 't-31', contractId: 'ct-3', stageId: 'st-31', meetingId: 'mt-31', owner: 'provider', title: 'לשלוח את מצגת סיכום הסדנה', dueDate: '2026-11-23', status: 'done', isBlocking: false, source: 'ai' },
  { id: 't-32', contractId: 'ct-3', stageId: 'st-31', meetingId: 'mt-31', owner: 'client', title: 'להגדיר את חמשת שלבי המכירה במערכת ה-CRM', dueDate: '2026-12-01', status: 'todo', isBlocking: false, source: 'ai' },
  // ct-4 — st-42 is blocked by t-42 (open blocking client task)
  { id: 't-41', contractId: 'ct-4', stageId: 'st-41', meetingId: 'mt-41', owner: 'client', title: 'למלא שאלון הרגלי אימון של המתאמנים', dueDate: '2026-11-06', status: 'done', isBlocking: false, source: 'manual' },
  { id: 't-42', contractId: 'ct-4', stageId: 'st-42', meetingId: 'mt-43', owner: 'client', title: 'לשלוח רשימת מנויים פעילים ומחירים נוכחיים', dueDate: '2026-11-25', status: 'todo', isBlocking: true, source: 'ai' },
  { id: 't-43', contractId: 'ct-4', stageId: 'st-42', meetingId: 'mt-43', owner: 'provider', title: 'להכין שלוש חלופות לתמחור מנוי חודשי', dueDate: '2026-11-30', status: 'todo', isBlocking: false, source: 'ai' },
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
  // ct-2: in_person 3/6 (50%), video 2/4 (50%), hours 6.8/8 (85% — amber, close to the limit)
  { id: 'u-21', contractId: 'ct-2', quota: 'in_person', amount: 1, meetingId: 'mt-21', at: '2026-10-06T10:00:00+03:00' },
  { id: 'u-22', contractId: 'ct-2', quota: 'consult_hours', amount: 1, meetingId: 'mt-21', at: '2026-10-06T10:00:00+03:00' },
  { id: 'u-23', contractId: 'ct-2', quota: 'video', amount: 1, meetingId: 'mt-22', at: '2026-10-14T13:45:00+03:00' },
  { id: 'u-24', contractId: 'ct-2', quota: 'consult_hours', amount: 0.75, meetingId: 'mt-22', at: '2026-10-14T13:45:00+03:00' },
  { id: 'u-25', contractId: 'ct-2', quota: 'in_person', amount: 1, meetingId: 'mt-23', at: '2026-10-27T11:00:00+02:00' },
  { id: 'u-26', contractId: 'ct-2', quota: 'consult_hours', amount: 1.5, meetingId: 'mt-23', at: '2026-10-27T11:00:00+02:00' },
  { id: 'u-27', contractId: 'ct-2', quota: 'video', amount: 1, meetingId: 'mt-24', at: '2026-11-05T12:45:00+02:00' },
  { id: 'u-28', contractId: 'ct-2', quota: 'consult_hours', amount: 0.75, meetingId: 'mt-24', at: '2026-11-05T12:45:00+02:00' },
  { id: 'u-29', contractId: 'ct-2', quota: 'in_person', amount: 1, meetingId: 'mt-25', at: '2026-11-22T11:00:00+02:00' },
  { id: 'u-30', contractId: 'ct-2', quota: 'consult_hours', amount: 1, meetingId: 'mt-25', at: '2026-11-22T11:00:00+02:00' },
  { id: 'u-31', contractId: 'ct-2', quota: 'consult_hours', amount: 1.8, at: '2026-11-15T15:00:00+02:00' },
  // ct-3: in_person 1/4 (3 remaining), video 0/8, hours 5.5/16 (34%)
  { id: 'u-41', contractId: 'ct-3', quota: 'in_person', amount: 1, meetingId: 'mt-31', at: '2026-11-20T16:00:00+02:00' },
  { id: 'u-42', contractId: 'ct-3', quota: 'consult_hours', amount: 2, meetingId: 'mt-31', at: '2026-11-20T16:00:00+02:00' },
  { id: 'u-43', contractId: 'ct-3', quota: 'consult_hours', amount: 3.5, at: '2026-11-17T12:00:00+02:00' },
  // ct-4: in_person 1/3 (2 remaining), video 2/6 (33%), hours 4/8 (50%)
  { id: 'u-51', contractId: 'ct-4', quota: 'in_person', amount: 1, meetingId: 'mt-41', at: '2026-11-02T12:00:00+02:00' },
  { id: 'u-52', contractId: 'ct-4', quota: 'consult_hours', amount: 1, meetingId: 'mt-41', at: '2026-11-02T12:00:00+02:00' },
  { id: 'u-53', contractId: 'ct-4', quota: 'video', amount: 1, meetingId: 'mt-42', at: '2026-11-09T19:00:00+02:00' },
  { id: 'u-54', contractId: 'ct-4', quota: 'consult_hours', amount: 1, meetingId: 'mt-42', at: '2026-11-09T19:00:00+02:00' },
  { id: 'u-55', contractId: 'ct-4', quota: 'video', amount: 1, meetingId: 'mt-43', at: '2026-11-18T19:00:00+02:00' },
  { id: 'u-56', contractId: 'ct-4', quota: 'consult_hours', amount: 1, meetingId: 'mt-43', at: '2026-11-18T19:00:00+02:00' },
  { id: 'u-57', contractId: 'ct-4', quota: 'consult_hours', amount: 1, at: '2026-11-12T10:00:00+02:00' },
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
