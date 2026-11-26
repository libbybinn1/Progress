import Link from "next/link";
import { Brand } from "./LandingHeader";
import { PORTAL_HREF, PROVIDER_HREF } from "./links";

export function LandingFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-sm">
          <Brand />
          <p className="mt-3 text-sm leading-relaxed text-slate-500">
            ניהול חוזי ליווי עסקי: מכסות, שלבים ומשימות, שקופים לשני הצדדים.
          </p>
        </div>
        <nav aria-label="קישורי תחתית" className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium text-slate-600">
          <a href="#how" className="hover:text-indigo-700">איך זה עובד</a>
          <a href="#features" className="hover:text-indigo-700">יכולות</a>
          <Link href={PROVIDER_HREF} className="hover:text-indigo-700">כניסת יועצת</Link>
          <Link href={PORTAL_HREF} className="hover:text-indigo-700">פורטל לקוח לדוגמה</Link>
        </nav>
      </div>
      <div className="border-t border-slate-100">
        <p className="mx-auto max-w-6xl px-4 py-5 text-xs text-slate-400 sm:px-6">
          © 2026 <bdi>ScopeGuard</bdi> · אב-טיפוס שנבנה בהאקתון. הנתונים בדמו לדוגמה בלבד.
        </p>
      </div>
    </footer>
  );
}
