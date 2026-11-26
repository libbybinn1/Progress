import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AppNav, type NavItem } from "./AppNav";

export type { NavItem };

/** Sticky top bar matching docs/ScopeGuard-spec.html (brand on the start side, nav after it). */
export function AppHeader({ subtitle, nav = [] }: { subtitle: string; nav?: NavItem[] }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white/90 shadow-sm backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Portal (no nav): plain brand, never a link — "/" redirects to the provider dashboard. */}
        {nav.length > 0 ? (
          <Link href={nav[0].href} className="flex items-center gap-2.5">
            <Brand subtitle={subtitle} />
          </Link>
        ) : (
          <div className="flex items-center gap-2.5">
            <Brand subtitle={subtitle} />
          </div>
        )}

        {nav.length > 0 && <AppNav items={nav} />}
      </div>
    </header>
  );
}

function Brand({ subtitle }: { subtitle: string }) {
  return (
    <>
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md shadow-indigo-200">
            <ShieldCheck className="size-5" aria-hidden />
          </span>
          <span>
            <bdi className="block text-lg font-extrabold tracking-tight text-slate-900">ScopeGuard</bdi>
            <span className="-mt-1 block text-[11px] font-medium text-muted-foreground">{subtitle}</span>
          </span>
    </>
  );
}
