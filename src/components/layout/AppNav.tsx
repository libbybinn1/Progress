"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export interface NavItem {
  href: string;
  label: string;
}

/** Segmented nav like the spec's role switcher; the active item is white/indigo. */
export function AppNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  // The first item is the section root (e.g. /provider) → exact match only.
  const isActive = (href: string, i: number) =>
    i === 0 ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav
      aria-label="ניווט ראשי"
      className="flex w-full items-center gap-1 overflow-x-auto rounded-xl border border-border bg-secondary p-1 lg:w-auto"
    >
      {items.map((item, i) => {
        const active = isActive(item.href, i);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex-1 whitespace-nowrap rounded-lg px-2 py-2 text-center text-[13px] font-semibold transition-colors sm:px-3.5 sm:text-sm lg:flex-none",
              active
                ? "bg-white font-bold text-accent-foreground shadow-sm"
                : "text-secondary-foreground hover:bg-white hover:text-primary",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
