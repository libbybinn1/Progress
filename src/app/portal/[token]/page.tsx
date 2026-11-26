import type { Metadata } from "next";
import { PortalView } from "@/components/portal/PortalView";

// Owner: Dev C (C1). Server shell: awaits the Next 16 async params and hands the token to the
// client view, which reads everything from the Zustand store.
export const metadata: Metadata = { title: "הפורטל שלי" };

export default async function Page(props: PageProps<"/portal/[token]">) {
  const { token } = await props.params;
  return <PortalView token={decodeURIComponent(token)} />;
}
