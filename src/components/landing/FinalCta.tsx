import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PORTAL_HREF, PROVIDER_HREF } from "./links";

export function FinalCta() {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 pb-20 sm:px-6 sm:pb-28">
      <div className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-3xl bg-linear-to-br from-indigo-600 via-indigo-700 to-violet-800 px-6 py-14 text-center shadow-2xl shadow-indigo-900/20 sm:px-12 sm:py-20">
        <div className="absolute -top-24 -start-24 -z-10 size-80 rounded-full bg-white/10 blur-3xl" aria-hidden />
        <div className="absolute -bottom-32 -end-16 -z-10 size-96 rounded-full bg-amber-300/20 blur-3xl" aria-hidden />

        <h2 className="mx-auto max-w-2xl text-3xl leading-tight font-extrabold tracking-tight text-balance text-white sm:text-4xl">
          כל שעה נספרת, לשני הצדדים
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-pretty text-indigo-100">
          היכנסי לדמו כיועצת, פתחי את פורטל הלקוח בחלון נוסף, וראי איך משימה אחת שמסומנת אצל הלקוח משחררת שלב אצלך.
        </p>
        <div className="mt-9 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
          <Link
            href={PROVIDER_HREF}
            className="group inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 font-semibold text-indigo-700 shadow-lg transition-all hover:bg-indigo-50 focus-visible:ring-3 focus-visible:ring-white/50 focus-visible:outline-none"
          >
            כניסת יועצת
            <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-0.5" aria-hidden />
          </Link>
          <Link
            href={PORTAL_HREF}
            className="inline-flex h-12 items-center justify-center rounded-xl border border-white/30 bg-white/10 px-6 font-semibold text-white backdrop-blur transition-all hover:bg-white/20 focus-visible:ring-3 focus-visible:ring-white/50 focus-visible:outline-none"
          >
            פורטל לקוח לדוגמה
          </Link>
        </div>
      </div>
    </section>
  );
}
