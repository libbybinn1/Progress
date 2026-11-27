"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export interface NavItem {
  href: string;
  label: string;
}

/** Quiet text nav; the active item gets a soft indigo pill. */
export function AppNav({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  // The first item is the section root (e.g. /provider) → exact match only.
  const isActive = (href: string, i: number) =>
    i === 0 ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav
      aria-label="ניווט ראשי"
      className="-mx-1 flex w-[calc(100%+0.5rem)] items-center gap-1 overflow-x-auto lg:mx-0 lg:w-auto"
    >
      {items.map((item, i) => {
        const active = isActive(item.href, i);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "whitespace-nowrap rounded-lg px-3 py-1.5 text-center text-sm font-medium transition-colors",
              active ? "bg-indigo-50 font-bold text-primary" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
