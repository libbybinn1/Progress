import { BriefcaseBusiness, Check, EyeOff, RefreshCw, UserRound } from "lucide-react";
import { SectionHeading } from "./SectionHeading";

const providerPoints = [
  "כל הלקוחות במסך אחד, עם מד צריכה לכל מכסה",
  "משימות חוסמות פתוחות, ואצל מי העיכוב",
  "הקלטת פגישה בלחיצה, והמשימות כבר מחכות",
  "שכר שעתי אמיתי לכל לקוח",
];

const clientPoints = [
  "כמה פגישות ושעות נשארו, בלי לשאול",
  "שלבים, פגישות ומשימות, לפי הסדר",
  "מה ממתין לי כדי שהתהליך יתקדם",
  "בקשת המרה או חידוש חבילה בלחיצה",
];

function SideCard({
  who,
  title,
  icon: Icon,
  points,
  accent,
  children,
}: {
  who: string;
  title: string;
  icon: typeof UserRound;
  points: string[];
  accent: "indigo" | "emerald";
  children: React.ReactNode;
}) {
  const a =
    accent === "indigo"
      ? { chip: "bg-indigo-50 text-indigo-700", icon: "bg-indigo-600", check: "text-indigo-600 bg-indigo-50" }
      : { chip: "bg-emerald-50 text-emerald-700", icon: "bg-emerald-600", check: "text-emerald-600 bg-emerald-50" };
  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-xl hover:shadow-slate-900/5 sm:p-8">
      <div className="flex items-center gap-3">
        <span className={`grid size-11 place-items-center rounded-xl text-white shadow-md ${a.icon}`}>
          <Icon className="size-5" aria-hidden />
        </span>
        <div>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${a.chip}`}>{who}</span>
          <h3 className="mt-1 text-xl font-bold text-slate-900">{title}</h3>
        </div>
      </div>
      <ul className="mt-6 space-y-3">
        {points.map((p) => (
          <li key={p} className="flex items-start gap-3 text-[15px] text-slate-700">
            <span className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full ${a.check}`}>
              <Check className="size-3" aria-hidden />
            </span>
            {p}
          </li>
        ))}
      </ul>
      <div className="mt-7 flex-1 rounded-xl border border-slate-100 bg-slate-50/80 p-4" aria-hidden>
        {children}
      </div>
    </div>
  );
}

export function TwoSides() {
  return (
    <section id="two-sides" className="relative isolate scroll-mt-20 overflow-hidden py-20 sm:py-28">
      <div className="absolute inset-x-0 top-1/3 -z-10 mx-auto size-[40rem] rounded-full bg-indigo-200/30 blur-3xl" aria-hidden />
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <SectionHeading
          eyebrow="שני צדדים, אמת אחת"
          title="אותם נתונים, שתי נקודות מבט"
          lead="היועצת והלקוח עובדים מול אותו מקור אמת. כל פגישה, משימה ואישור מופיעים אצל שניהם, ברגע שהם קורים."
        />

        <div className="relative mt-14 grid gap-6 lg:grid-cols-2 lg:gap-10">
          {/* Center sync badge (desktop) */}
          <div className="pointer-events-none absolute inset-0 z-10 hidden place-items-center lg:grid">
            <span className="grid size-14 place-items-center rounded-full border border-slate-200 bg-white text-indigo-600 shadow-lg">
              <RefreshCw className="size-6" aria-hidden />
            </span>
          </div>

          <SideCard who="היועצת" title="לוח הבקרה של היועצת" icon={BriefcaseBusiness} points={providerPoints} accent="indigo">
            <div className="space-y-2.5">
              {[
                { n: "סטודיו לונה", pct: 90, warn: true },
                { n: "קפה ברחוב הגפן", pct: 55, warn: false },
                { n: "סדנאות אור", pct: 30, warn: false },
              ].map((c) => (
                <div key={c.n} className="flex items-center gap-3 rounded-lg bg-white px-3 py-2 shadow-xs">
                  <span className="w-28 shrink-0 truncate text-xs font-semibold text-slate-700">{c.n}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${c.warn ? "bg-amber-500" : "bg-indigo-500"}`} style={{ width: `${c.pct}%` }} />
                  </div>
                  <span className={`w-9 text-end text-xs ${c.warn ? "font-bold text-amber-700" : "text-slate-500"}`}>{c.pct}%</span>
                </div>
              ))}
              <p className="flex items-center gap-1.5 pt-1 text-[11px] text-slate-500">
                <EyeOff className="size-3.5" />
                השכר השעתי האמיתי מוצג רק לך, לא ללקוח
              </p>
            </div>
          </SideCard>

          <SideCard who="הלקוח" title="הפורטל של הלקוח" icon={UserRound} points={clientPoints} accent="emerald">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 shadow-xs">
                <span className="text-xs font-semibold text-slate-700">נשארו לך</span>
                <span className="text-xs text-slate-600">
                  <b className="text-slate-900">2</b> פרונטליות · <b className="text-slate-900">2</b> וידאו · <b className="text-slate-900">1</b> שעה
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
                <span className="text-xs font-semibold text-slate-800">לאשר את רשימת השירותים</span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">ממתין לך</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 shadow-xs">
                <span className="text-xs font-semibold text-slate-700">להעלות דוחות כספיים</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                  <Check className="size-3" />
                  בוצע
                </span>
              </div>
            </div>
          </SideCard>
        </div>
      </div>
    </section>
  );
}
