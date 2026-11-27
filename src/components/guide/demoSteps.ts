// src/components/guide/demoSteps.ts — the 9 steps of the live demo (CLAUDE.md §6) and their progress,
// derived from the store. Pure functions; the component selects `JSON.stringify(selectDemoFacts(s))`.

import type { AppData } from "@/store/useAppStore";
import { selectUsedPercent } from "@/store/selectors";
import { initialData } from "@/data/mockData";
import type { QuotaKey } from "@/types";

/** The seed client the live part of the demo runs on (סטודיו לונה). */
export const DEMO_CLIENT = initialData.clients[0];
const DEMO_CONTRACT = initialData.contracts.find((c) => c.clientId === DEMO_CLIENT.id)!;
/** The planned meeting recorded live (הצגת מודל התמחור, video). */
export const DEMO_PLANNED_MEETING_ID = "pm-4";
export const PORTAL_HREF = `/portal/${DEMO_CLIENT.portalToken}`;

const SEED_CLIENT_IDS = new Set(initialData.clients.map((c) => c.id));
const QUOTA_KEYS: QuotaKey[] = ["in_person", "video", "consult_hours"];

export interface DemoFacts {
  newClientId: string | null;
  hasCustomStage: boolean;
  recorded: boolean;
  aiTasks: number;
  hasBlocking: boolean;
  blockingDone: boolean;
  reminders: boolean;
  swapPending: boolean;
  swapApproved: boolean;
}

export function selectDemoFacts(s: AppData): DemoFacts {
  const newClient = [...s.clients].reverse().find((c) => !SEED_CLIENT_IDS.has(c.id));
  const meeting = [...s.meetings].reverse().find((m) => m.plannedMeetingId === DEMO_PLANNED_MEETING_ID);
  const meetingTasks = meeting ? s.tasks.filter((t) => t.meetingId === meeting.id && t.owner === "client") : [];
  const blocking = meetingTasks.filter((t) => t.isBlocking);
  const contract = s.contracts.find((c) => c.id === DEMO_CONTRACT.id);
  const renewed =
    !!contract &&
    QUOTA_KEYS.some((k) => (contract.quotas[k] ?? 0) > (DEMO_CONTRACT.quotas[k] ?? 0));
  const reached90 = QUOTA_KEYS.some((k) => (selectUsedPercent(s, DEMO_CONTRACT.id, k) ?? 0) >= 90);
  const swaps = s.swapRequests.filter((sw) => sw.contractId === DEMO_CONTRACT.id);

  return {
    newClientId: newClient?.id ?? null,
    hasCustomStage: s.stages.some((st) => st.isCustom),
    recorded: !!meeting,
    aiTasks: meetingTasks.length,
    hasBlocking: blocking.length > 0,
    blockingDone: blocking.length > 0 && blocking.every((t) => t.status === "done"),
    reminders: reached90 || renewed,
    swapPending: swaps.some((sw) => sw.status === "pending"),
    swapApproved: swaps.some((sw) => sw.status === "approved"),
  };
}

export interface DemoStep {
  id: string;
  title: string;
  text: string;
  /** Optional presenter tip. */
  tip?: string;
  href: string;
  /** Opens in a new tab (the client's window). */
  external?: boolean;
  cta: string;
  done: boolean;
}

export function buildSteps(f: DemoFacts, visited: string[]): DemoStep[] {
  const meetingHref = `/provider/meeting/${DEMO_PLANNED_MEETING_ID}`;
  return [
    {
      id: "template",
      title: "תבנית שירות",
      text: "מגדירים פעם אחת: 3 סוגי מכסות ו-4 שלבי ליווי.",
      href: "/provider/template",
      cta: "לתבנית השירות",
      done: visited.includes("template"),
    },
    {
      id: "new-client",
      title: "לקוח חדש מחוזה",
      text: "מעלים את החוזה וה-AI ממלא את התבנית. שדה חסר מסומן להשלמה.",
      tip: "הקובץ: fixtures/contract-he.pdf",
      href: "/provider/clients/new",
      cta: "ללקוח חדש",
      done: !!f.newClientId,
    },
    {
      id: "custom-stage",
      title: "התאמת שלבים",
      text: 'מוסיפים שלב "גיוס אשראי" ללקוח הזה בלבד. התבנית לא משתנה.',
      href: `/provider/clients/${f.newClientId ?? DEMO_CLIENT.id}`,
      cta: "לתיק הלקוח",
      done: f.hasCustomStage,
    },
    {
      id: "record",
      title: "הקלטת פגישה",
      text: `מקליטים כדקה עם ${DEMO_CLIENT.name}. משך ההקלטה נכנס לניצול לבד.`,
      tip: 'לפני ההקלטה: "ניצול ל-89%" בלוח בקרת הדמו',
      href: meetingHref,
      cta: "לפגישה",
      done: f.recorded,
    },
    {
      id: "ai-tasks",
      title: "משימות מה-AI",
      text: "התמלול מופיע, וה-AI מחלץ 2 משימות ללקוח תחת הפגישה.",
      href: meetingHref,
      cta: "לתמלול ולמשימות",
      done: f.aiTasks > 0,
    },
    {
      id: "client-live",
      title: "הלקוח רואה בזמן אמת",
      text: 'בחלון הלקוח מופיעות המשימות, והשלב מסומן "חסום — ממתין לך".',
      href: PORTAL_HREF,
      external: true,
      cta: "לפורטל הלקוח",
      done: f.hasBlocking,
    },
    {
      id: "unblock",
      title: "שחרור השלב",
      text: "הלקוח מסמן את המשימה החוסמת, והשלב משתחרר אצל היועצת.",
      href: PORTAL_HREF,
      external: true,
      cta: "לפורטל הלקוח",
      done: f.blockingDone,
    },
    {
      id: "reminders",
      title: "תזכורות ומכסה מלאה",
      text: 'ב-90% יוצאת תזכורת. ב-100% מייל עם "חידוש" או "סיום".',
      tip: '"ניצול ל-100%" בלוח בקרת הדמו',
      href: `/provider/clients/${DEMO_CLIENT.id}`,
      cta: "לתיק הלקוח",
      done: f.reminders,
    },
    {
      id: "swap",
      title: "החלפת סוג פגישה",
      text: f.swapPending
        ? "הבקשה ממתינה. מאשרים אותה בלוח הבקרה, והמכסות מתעדכנות."
        : "הלקוח מבקש להמיר פגישה פרונטלית לווידאו. היועצת מאשרת.",
      href: f.swapPending ? "/provider" : PORTAL_HREF,
      external: !f.swapPending,
      cta: f.swapPending ? "לאישור הבקשה" : "לפורטל הלקוח",
      done: f.swapApproved,
    },
  ];
}
