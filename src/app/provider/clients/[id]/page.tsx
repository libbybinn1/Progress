import type { Metadata } from "next";
import { PageTitle } from "@/components/layout/PageTitle";

// Owner: Dev A — placeholder from hour 1.
export const metadata: Metadata = { title: "תיק לקוח" };

export default function Page() {
  return <PageTitle title="תיק לקוח" description="שלבים ופגישות · חוזה · ניצול ותזכורות" />;
}
