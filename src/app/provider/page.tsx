import type { Metadata } from "next";
import { DemoGuide } from "@/components/guide/DemoGuide";
import { WelcomeStrip } from "@/components/dashboard/WelcomeStrip";
import { KpiCards } from "@/components/dashboard/KpiCards";
import { ClientCards } from "@/components/dashboard/ClientCards";
import { OpenBlockingTasks } from "@/components/dashboard/OpenBlockingTasks";
import { DashboardSwapApprovals } from "@/components/dashboard/DashboardSwapApprovals";

export const metadata: Metadata = { title: "לוח בקרה" };

// Server component shell; all data comes from the client-side store.
// The welcome strip is the page heading (h1); the demo guide follows it here (the layout skips it on /provider).
export default function Page() {
  return (
    <>
      <WelcomeStrip />
      <DemoGuide slot="dashboard" />
      <div className="space-y-6">
        <KpiCards />
        <DashboardSwapApprovals />
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <ClientCards />
          </div>
          <OpenBlockingTasks />
        </div>
      </div>
      {/* Hidden demo control panel: only with ?demo=1 */}
    </>
  );
}
