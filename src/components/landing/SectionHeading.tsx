import type { ReactNode } from "react";

export function SectionHeading({ eyebrow, title, lead }: { eyebrow: string; title: ReactNode; lead?: ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl text-center">
      <p className="text-sm font-bold tracking-wide text-indigo-600">{eyebrow}</p>
      <h2 className="mt-3 text-3xl leading-tight font-extrabold tracking-tight text-balance text-slate-900 sm:text-4xl">{title}</h2>
      {lead ? <p className="mt-4 text-lg leading-relaxed text-pretty text-slate-600">{lead}</p> : null}
    </div>
  );
}
