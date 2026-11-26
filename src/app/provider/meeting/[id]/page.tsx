import type { Metadata } from "next";
import { PageTitle } from "@/components/layout/PageTitle";

// Owner: Dev B — placeholder from hour 1.
export const metadata: Metadata = { title: "הקלטת פגישה" };

export default function Page() {
  return <PageTitle title="הקלטת פגישה" description="טיימר, עצירה, תמלול ומשימות שחולצו" />;
}
