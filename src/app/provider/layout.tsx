import { AppHeader } from "@/components/layout/AppHeader";
import { DemoPanel } from "@/components/demo/DemoPanel";
import { ReminderWatcher } from "@/components/reminders/ReminderWatcher";
import { clients } from "@/data/mockData";

// DECISION: nav links to the seeded client/portal so the demo can jump between screens.
const nav = [
  { href: "/provider", label: "לוח בקרה" },
  { href: "/provider/template", label: "תבנית שירות" },
  { href: "/provider/clients/new", label: "לקוח חדש" },
  { href: `/portal/${clients[0].portalToken}`, label: "פורטל לקוח" },
];

export default function ProviderLayout({ children }: LayoutProps<"/provider">) {
  return (
    <>
      <AppHeader subtitle="תצוגת יועצת" nav={nav} />
      <ReminderWatcher audience="provider" />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8">{children}</main>
      <DemoPanel />
    </>
  );
}
