import { BellRing, CircleCheck, Lock, Mic, Sparkles } from "lucide-react";

// Purely decorative product visual, built in JSX (no images). Numbers mirror the demo data.
const meters = [
  { label: "פגישות פרונטליות", used: 4, total: 6, unit: "פגישות" },
  { label: "פגישות וידאו", used: 2, total: 4, unit: "פגישות" },
  { label: "שעות ייעוץ", used: 9, total: 10, unit: "שעות" },
];

function Meter({ label, used, total, unit }: (typeof meters)[number]) {
  const pct = Math.round((used / total) * 100);
  const high = pct >= 90;
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-xs">
        <span className="font-semibold text-slate-700">{label}</span>
        <span className={high ? "font-bold text-amber-700" : "text-slate-500"}>
          {used} מתוך {total} {unit}
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${high ? "bg-linear-to-l from-amber-400 to-amber-500" : "bg-linear-to-l from-indigo-500 to-indigo-600"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export function ProductMockup() {
  return (
    <div className="relative mx-auto w-full max-w-md lg:max-w-none" aria-hidden>
      {/* Glow behind the card */}
      <div className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-linear-to-br from-indigo-400/25 via-violet-300/20 to-amber-200/30 blur-2xl" />

      <div className="rounded-2xl border border-slate-200/80 bg-white/95 shadow-2xl shadow-indigo-900/10 ring-1 ring-white/60 backdrop-blur">
        {/* Window chrome */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-lg bg-indigo-50 text-sm font-bold text-indigo-700">ס״ל</span>
            <div className="leading-tight">
              <p className="text-sm font-bold text-slate-900">סטודיו לונה</p>
              <p className="text-[11px] text-slate-500">ליווי עסקי — תמחור ותזרים</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex size-1.5 rounded-full bg-emerald-500" />
            </span>
            מסונכרן חי
          </span>
        </div>

        <div className="space-y-5 p-5">
          {/* Quota meters */}
          <div className="space-y-3.5 rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            {meters.map((m) => (
              <Meter key={m.label} {...m} />
            ))}
          </div>

          {/* Stage strip */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-xs font-bold text-slate-900">שלב 2 · בניית מודל תמחור</p>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800">
                <Lock className="size-3" />
                חסום — ממתין לך
              </span>
            </div>
            <div className="flex gap-1.5">
              <span className="h-1.5 flex-1 rounded-full bg-emerald-500" />
              <span className="h-1.5 flex-1 rounded-full bg-amber-400" />
              <span className="h-1.5 flex-1 rounded-full bg-slate-200" />
              <span className="h-1.5 flex-1 rounded-full bg-slate-200" />
            </div>
          </div>

          {/* Meeting + extracted task */}
          <div className="rounded-xl border border-slate-200 p-3.5">
            <div className="mb-3 flex items-center gap-2 text-[11px] text-slate-500">
              <span className="grid size-6 place-items-center rounded-md bg-indigo-50 text-indigo-600">
                <Mic className="size-3.5" />
              </span>
              <span className="font-semibold text-slate-700">פגישת מעקב תמחור ותזרים</span>
              <span>· 58 דק׳</span>
            </div>
            <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50/60 p-3">
              <span className="mt-0.5 size-4 shrink-0 rounded border-2 border-amber-400 bg-white" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">לאשר את רשימת השירותים לתמחור</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="rounded-full bg-amber-200/70 px-2 py-0.5 font-bold text-amber-900">משימה חוסמת</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2 py-0.5 font-semibold text-indigo-700">
                    <Sparkles className="size-3" />
                    חולץ מהפגישה
                  </span>
                  <span className="text-slate-500">עד 30.11.2026</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating reminder toast */}
      <div className="absolute -top-8 end-24 hidden items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-xl shadow-slate-900/10 sm:flex lg:end-28">
        <span className="grid size-8 place-items-center rounded-lg bg-amber-100 text-amber-700">
          <BellRing className="size-4" />
        </span>
        <div className="leading-tight">
          <p className="text-xs font-bold text-slate-900">נוצלו 90% משעות הייעוץ</p>
          <p className="text-[11px] text-slate-500">נשלחה תזכורת ללקוחה</p>
        </div>
      </div>

      {/* Floating unblock chip */}
      <div className="absolute -bottom-5 -start-3 hidden items-center gap-2 rounded-xl border border-emerald-200 bg-white px-3.5 py-2.5 shadow-xl shadow-emerald-900/10 sm:flex lg:-start-8">
        <CircleCheck className="size-5 text-emerald-600" />
        <p className="text-xs font-bold text-slate-900">הלקוחה סימנה ✓ — השלב משתחרר</p>
      </div>
    </div>
  );
}
