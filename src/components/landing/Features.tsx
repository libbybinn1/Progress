import {
  ArrowLeftRight,
  BellRing,
  CalendarClock,
  FileSearch,
  Lock,
  Mic,
  MonitorSmartphone,
  Phone,
  Sparkles,
  Video,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { SectionHeading } from "./SectionHeading";

type Feature = { icon: LucideIcon; title: ReactNode; body: ReactNode; tone: string; tag?: string };

const features: Feature[] = [
  {
    icon: FileSearch,
    title: "פענוח חוזה ב-AI",
    body: "מעלים חוזה, והמערכת ממלאת את תבנית השירות: מחיר, מכסות ושלבים. שדות שחסרים בחוזה מודגשים להשלמה.",
    tone: "bg-indigo-50 text-indigo-600",
  },
  {
    icon: Mic,
    title: "תמלול פגישות בעברית",
    body: "מקליטים ישירות מהדפדפן. התמלול בעברית מפריד בין היועצת ללקוח, ומשך הפגישה נספר במכסה.",
    tone: "bg-violet-50 text-violet-600",
  },
  {
    icon: Sparkles,
    title: "חילוץ משימות ב-AI",
    body: "מה שסוכם בשיחה הופך למשימות ללקוח וליועצת, ממוקמות מתחת לפגישה הנכונה, עם תאריך יעד.",
    tone: "bg-indigo-50 text-indigo-600",
  },
  {
    icon: MonitorSmartphone,
    title: "פורטל חי לשני הצדדים",
    body: "קישור אישי ללקוח, בלי סיסמה. הוא רואה שלבים, פגישות ומשימות, וכל שינוי מתעדכן אצל שניכם מיד.",
    tone: "bg-emerald-50 text-emerald-600",
  },
  {
    icon: Lock,
    title: "שלבים חוסמים",
    body: "משימה חוסמת של הלקוח מסמנת את השלב בכתום: \"חסום — ממתין לך\". ברור לכולם אצל מי הכדור.",
    tone: "bg-amber-50 text-amber-600",
  },
  {
    icon: BellRing,
    title: "מדי צריכה ותזכורות",
    body: "מד לכל סוג מכסה. ב-90% יוצאת תזכורת, וב-100% מייל \"מיצוי מכסה\" עם חידוש או סיום בלחיצה.",
    tone: "bg-amber-50 text-amber-600",
  },
  {
    icon: ArrowLeftRight,
    title: "המרות באישור הדדי",
    body: "הלקוח מבקש להמיר פגישה פרונטלית לפגישת וידאו, היועצת מאשרת, והמדים מתעדכנים אצל שני הצדדים.",
    tone: "bg-sky-50 text-sky-600",
  },
  {
    icon: Video,
    title: "פגישות וידאו",
    body: (
      <>
        פגישת וידאו מתוך המערכת, מוקלטת ונספרת כמו פגישה פרונטלית. אב-טיפוס מבוסס <bdi>WebRTC</bdi>.
      </>
    ),
    tone: "bg-violet-50 text-violet-600",
    tag: "אב-טיפוס",
  },
];

const roadmap: { icon: LucideIcon; label: string }[] = [
  { icon: Phone, label: "קליטת שיחות טלפון ותמלולן" },
  { icon: CalendarClock, label: "סיכום שבועי חכם ב-AI ללקוח וליועצת" },
];

export function Features() {
  return (
    <section id="features" className="relative scroll-mt-20 border-y border-slate-200/70 bg-white py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="יכולות"
          title="כל מה שצריך כדי שהליווי ינוהל לפי החוזה"
          lead="מהחוזה, דרך הפגישות ועד המשימות של הלקוח: הכול מחובר, נספר ונראה לשני הצדדים."
        />

        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <article
              key={i}
              className="group relative rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 transition-all hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-900/5"
            >
              {f.tag ? (
                <span className="absolute top-5 end-5 rounded-full border border-violet-200 bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700">
                  {f.tag}
                </span>
              ) : null}
              <div className="flex gap-4 sm:block">
                <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${f.tone} transition-transform group-hover:scale-110`}>
                  <f.icon className="size-5" aria-hidden />
                </span>
                <div>
                  <h3 className="font-bold text-slate-900 sm:mt-5">{f.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.body}</p>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Roadmap strip: planned, not built. */}
        <div className="mt-10 flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 px-5 py-4 sm:flex-row sm:justify-center sm:gap-6">
          <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-bold text-white">בקרוב</span>
          {roadmap.map((r) => (
            <span key={r.label} className="inline-flex items-center gap-2 text-sm text-slate-600">
              <r.icon className="size-4 text-slate-400" aria-hidden />
              {r.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
