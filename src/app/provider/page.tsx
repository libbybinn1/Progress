import type { Metadata } from "next";
import { WelcomeStrip } from "@/components/dashboard/WelcomeStrip";
import { KpiCards } from "@/components/dashboard/KpiCards";
import { AttentionSection } from "@/components/dashboard/AttentionSection";
import { ClientCards } from "@/components/dashboard/ClientCards";

export const metadata: Metadata = { title: "לוח בקרה" };

// Server component shell; all data comes from the client-side store.
// Order: who am I / one action → quiet stats → what needs me now (only when something does) → my clients.
// The demo guide and demo panel come from the provider layout (demo mode only).
export default function Page() {
  return (
    <div>
      <WelcomeStrip />
      <KpiCards />
      <AttentionSection />
      <ClientCards />
    </div>
  );
}
