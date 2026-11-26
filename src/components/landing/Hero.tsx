import { CircleCheck } from "lucide-react";
import { PortalCta, ProviderCta } from "./links";
import { ProductMockup } from "./ProductMockup";

const proofPoints = ["פענוח חוזה ב-AI", "תמלול פגישות בעברית", "פורטל לקוח חי"];

export function Hero() {
  return (
    <section className="relative isolate overflow-hidden">
      {/* Background: soft indigo gradient, blur blobs and a faint grid */}
      <div className="absolute inset-0 -z-20 bg-linear-to-b from-indigo-50/80 via-white to-slate-50" />
      <div className="absolute -top-40 start-[-10%] -z-10 size-[34rem] rounded-full bg-indigo-300/30 blur-3xl" />
      <div className="absolute top-40 end-[-15%] -z-10 size-[28rem] rounded-full bg-violet-200/40 blur-3xl" />
      <div
        className="absolute inset-0 -z-10 opacity-[0.35] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgb(99 102 241 / 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgb(99 102 241 / 0.08) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
      />

      <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 pt-14 pb-20 sm:px-6 sm:pt-20 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pt-24 lg:pb-28">
        <div className="text-center lg:text-start">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 shadow-sm backdrop-blur sm:text-sm">
            <span className="size-1.5 rounded-full bg-indigo-500" />
            ליועצות, מנטוריות ומאמנות על ריטיינר
          </span>

          <h1 className="mt-6 text-4xl leading-[1.15] font-extrabold tracking-tight text-balance text-slate-900 sm:text-5xl lg:text-6xl">
            החוזה הופך
            <br />
            <span className="bg-linear-to-l from-indigo-600 via-indigo-500 to-violet-500 bg-clip-text text-transparent">
              ללוח בקרה חי
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-pretty text-slate-600 lg:mx-0">
            מעלים את חוזה הליווי, וה-AI הופך אותו למכסות, שלבים ומשימות. כל פגישה מוקלטת נספרת אוטומטית, המשימות
            מחולצות מהשיחה, והלקוח רואה בזמן אמת כמה נשאר ומה ממתין לו. בלי אקסלים, בלי ויכוחים, אמת אחת לשני הצדדים.
          </p>

          <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:justify-start">
            <ProviderCta label="כניסת יועצת לדמו" />
            <PortalCta />
          </div>

          <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-slate-500 lg:justify-start">
            {proofPoints.map((p) => (
              <li key={p} className="inline-flex items-center gap-1.5">
                <CircleCheck className="size-4 text-emerald-500" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
        </div>

        <ProductMockup />
      </div>
    </section>
  );
}
