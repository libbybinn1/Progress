import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { PortalCta, ProviderCta } from "./links";

export function Brand({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex items-center gap-2 sm:gap-2.5 ${className}`} aria-label="ScopeGuard — דף הבית">
      <span className="grid size-8 sm:size-9 place-items-center rounded-xl bg-linear-to-br from-indigo-500 to-indigo-700 text-white shadow-md shadow-indigo-600/30">
        <ShieldCheck className="size-5" aria-hidden />
      </span>
      <bdi className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900">ScopeGuard</bdi>
    </Link>
  );
}

export function LandingHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/75 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <Brand />
        <nav aria-label="ניווט ראשי" className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
          <a href="#how" className="transition-colors hover:text-indigo-700">איך זה עובד</a>
          <a href="#features" className="transition-colors hover:text-indigo-700">יכולות</a>
          <a href="#two-sides" className="transition-colors hover:text-indigo-700">שני הצדדים</a>
        </nav>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <PortalCta
            size="sm"
            label={
              <>
                <span className="sm:hidden">פורטל לקוח</span>
                <span className="hidden sm:inline">פורטל לקוח לדוגמה</span>
              </>
            }
          />
          <ProviderCta size="sm" />
        </div>
      </div>
    </header>
  );
}
