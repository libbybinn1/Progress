import { AppHeader } from "@/components/layout/AppHeader";
import { PortalReminders } from "@/components/layout/PortalReminders";

// The client portal has no provider navigation.
export default function PortalLayout({ children }: LayoutProps<"/portal">) {
  return (
    <>
      <AppHeader subtitle="פורטל לקוח" />
      <PortalReminders />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8">{children}</main>
    </>
  );
}
