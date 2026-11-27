import { ExternalLink, UserRound } from "lucide-react";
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
      className="flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-2 text-sm font-bold text-primary transition-colors hover:bg-indigo-100"
    >
      <UserRound className="size-4" aria-hidden />
      פורטל הלקוח
      <ExternalLink className="size-3.5" aria-hidden />
      <span className="sr-only">(נפתח בלשונית חדשה)</span>
    </a>
  );
}
