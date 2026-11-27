import type { ReactNode } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { AppNav, type NavItem } from "./AppNav";

export type { NavItem };

/**
 * Sticky top bar matching docs/ScopeGuard-spec.html.
 * Brand on the start side, then the nav, then `end` (extra actions / who-is-this info) on the end side.
 * Under lg the nav drops to its own full-width row.
 */
export function AppHeader({
  subtitle,
  nav = [],
  end,
}: {
  subtitle: string;
  nav?: NavItem[];
  end?: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white/90 shadow-sm backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6 lg:flex-nowrap lg:px-8">
        {/* Portal (no nav): plain brand, never a link — "/" redirects to the provider dashboard. */}
        {nav.length > 0 ? (
          <Link href={nav[0].href} className="flex shrink-0 items-center gap-2.5" aria-label="ScopeGuard — לוח בקרה">
            <Brand subtitle={subtitle} />
          </Link>
        ) : (
          <div className="flex shrink-0 items-center gap-2.5">
            <Brand subtitle={subtitle} />
          </div>
        )}

        {nav.length > 0 && (
          <div className="order-last w-full lg:order-none lg:flex lg:w-auto lg:flex-1 lg:justify-center">
            <AppNav items={nav} />
          </div>
        )}

        {end && <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">{end}</div>}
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
