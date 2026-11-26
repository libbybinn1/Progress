import type { Metadata } from "next";
import { PageTitle } from "@/components/layout/PageTitle";
import { KpiCards } from "@/components/dashboard/KpiCards";
import { ClientCards } from "@/components/dashboard/ClientCards";
import { OpenBlockingTasks } from "@/components/dashboard/OpenBlockingTasks";
import { DashboardSwapApprovals } from "@/components/dashboard/DashboardSwapApprovals";
import { DemoPanel } from "@/components/demo/DemoPanel";

export const metadata: Metadata = { title: "לוח בקרה" };

// Server component shell; all data comes from the client-side store.
export default function Page() {
  return (
    <>
      <PageTitle title="לוח בקרה" description="לקוחות, מדי ניצול ומשימות חוסמות פתוחות" />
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
      <DemoPanel />
    </>
  );
}
