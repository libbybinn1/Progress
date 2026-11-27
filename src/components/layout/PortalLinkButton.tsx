import { ExternalLink } from "lucide-react";
import { clients } from "@/data/mockData";

// DECISION: the header opens the seeded demo client's portal (סטודיו לונה), the one the live demo runs on.
const PORTAL_HREF = `/portal/${clients[0].portalToken}`;

/** Provider header: opens the client's own view in a new tab (the right-hand window of the demo). */
export function PortalLinkButton() {
  return (
    <a
      href={PORTAL_HREF}
      target="_blank"
      rel="noopener noreferrer"
      title={`כך ${clients[0].name} רואה את התיק שלו (נפתח בלשונית חדשה)`}
      className="flex items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-primary"
    >
      פורטל הלקוח
      <ExternalLink className="size-3.5 text-slate-400" aria-hidden />
      <span className="sr-only">(נפתח בלשונית חדשה)</span>
    </a>
  );
}
