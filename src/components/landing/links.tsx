import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowLeft } from "lucide-react";
import { cn } from "cn";

export const PROVIDER_HREF = "/provider?demo=1";
export const PORTAL_HREF = "/portal/luna-2026";

const base =
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap transition-all outline-none focus-visible:ring-3 focus-visible:ring-indigo-500/40";

const sizes = {
  sm: "h-8 px-2.5 text-[13px] sm:h-9 sm:px-3.5 sm:text-sm",
  lg: "h-12 px-6 text-base",
} as const;

type Size = keyof typeof sizes;

/** Primary CTA: the provider (consultant) demo. */
export function ProviderCta({ size = "lg", className, label = "כניסת יועצת" }: { size?: Size; className?: string; label?: ReactNode }) {
  return (
    <Link
      href={PROVIDER_HREF}
      className={cn(
        base,
        sizes[size],
        "group bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-700 hover:shadow-indigo-600/35",
        className,
      )}
    >
      {label}
      {/* In RTL "forward" points left. */}
      <ArrowLeft
        className={cn("size-4 transition-transform group-hover:-translate-x-0.5", size === "sm" && "hidden sm:block")}
        aria-hidden
      />
    </Link>
  );
}

/** Secondary CTA: the sample client portal. */
export function PortalCta({ size = "lg", className, label = "פורטל לקוח לדוגמה" }: { size?: Size; className?: string; label?: ReactNode }) {
  return (
    <Link
      href={PORTAL_HREF}
      className={cn(
        base,
        sizes[size],
        "border border-slate-200 bg-white text-slate-800 shadow-sm hover:border-indigo-200 hover:bg-indigo-50/60 hover:text-indigo-700",
        className,
      )}
    >
      {label}
    </Link>
  );
}
