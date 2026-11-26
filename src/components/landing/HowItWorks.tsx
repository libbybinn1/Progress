import { FileText, ListChecks, Mic, Unlock, type LucideIcon } from "lucide-react";
import { SectionHeading } from "./SectionHeading";

const steps: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: FileText,
    title: "מעלים חוזה",
    body: "ה-AI קורא את החוזה וממלא את תבנית השירות: מחיר, מכסות ושלבים. שדה שחסר בחוזה מסומן כדי שתשלימי אותו.",
  },
  {
    icon: Mic,
    title: "מקליטים פגישה",
    body: "לוחצים הקלטה בתחילת הפגישה. משך הפגישה נספר אוטומטית מול המכסה של הלקוח, בלי טיימר ובלי דיווח ידני.",
  },
  {
    icon: ListChecks,
    title: "ה-AI מחלץ משימות",
    body: "התמלול בעברית הופך למשימות ברורות ללקוח וליועצת, והן נכנסות בדיוק מתחת לפגישה שבה סוכמו.",
  },
  {
    icon: Unlock,
    title: "הלקוח רואה ומשחרר",
    body: "בפורטל הלקוח הכול מתעדכן חי. הוא רואה שהשלב חסום וממתין לו, מסמן את המשימה, והשלב משתחרר אצלך.",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading eyebrow="איך זה עובד" title="מחוזה במגירה לתהליך שזז, בארבעה צעדים" />

        <ol className="relative mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {/* Connector line behind the step numbers (desktop) */}
          <div className="absolute top-7 start-[12%] end-[12%] hidden h-px bg-linear-to-l from-indigo-200 via-indigo-300 to-indigo-200 lg:block" aria-hidden />
          {steps.map((s, i) => (
            <li
              key={s.title}
              className="group relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-900/5"
            >
              <div className="flex items-center justify-between">
                <span className="relative grid size-14 place-items-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 transition-transform group-hover:scale-105">
                  <s.icon className="size-6" aria-hidden />
                </span>
                <span className="text-5xl font-extrabold text-slate-100 transition-colors group-hover:text-indigo-100">{i + 1}</span>
              </div>
              <h3 className="mt-5 text-lg font-bold text-slate-900">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
