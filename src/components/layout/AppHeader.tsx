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
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-4 py-2.5 sm:px-6 lg:flex-nowrap lg:px-8">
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
          <div className="order-last w-full lg:order-none lg:flex lg:w-auto lg:flex-1 lg:justify-start">
            <AppNav items={nav} />
          </div>
        )}

        {end && <div className="flex min-w-0 items-center gap-1">{end}</div>}
      </div>
    </header>
  );
}

function Brand({ subtitle }: { subtitle: string }) {
  return (
    <>
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <ShieldCheck className="size-[18px]" aria-hidden />
      </span>
      <span>
        <bdi className="block text-base font-extrabold tracking-tight text-slate-900">ScopeGuard</bdi>
        <span className="-mt-0.5 block text-[11px] font-medium text-slate-500">{subtitle}</span>
      </span>
    </>
  );
}
