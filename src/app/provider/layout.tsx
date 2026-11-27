import { AppHeader } from "@/components/layout/AppHeader";
import { PortalLinkButton } from "@/components/layout/PortalLinkButton";
import { ProviderBreadcrumbs } from "@/components/layout/ProviderBreadcrumbs";
import { DemoGuide } from "@/components/guide/DemoGuide";
import { HowItWorksDialog } from "@/components/guide/HowItWorksDialog";
import { DemoPanel } from "@/components/demo/DemoPanel";
import { ReminderWatcher } from "@/components/reminders/ReminderWatcher";

// Names follow the product spec PDF. The client's view (פורטל הלקוח) is a separate new-tab button, not a tab.
const nav = [
  { href: "/provider", label: "לוח בקרה" },
  { href: "/provider/template", label: "תבנית שירות" },
  { href: "/provider/clients/new", label: "לקוח חדש" },
];

export default function ProviderLayout({ children }: LayoutProps<"/provider">) {
  return (
    <>
      <AppHeader
        subtitle="תצוגת היועצת"
        nav={nav}
        end={
          <>
            <PortalLinkButton />
            <HowItWorksDialog />
          </>
        }
      />
      <ReminderWatcher audience="provider" />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8">
        <DemoGuide slot="layout" />
        <ProviderBreadcrumbs />
        {children}
      </main>
      <DemoPanel />
    </>
  );
}
