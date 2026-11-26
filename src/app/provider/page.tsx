import type { Metadata } from "next";
import { PageTitle } from "@/components/layout/PageTitle";

// Owner: Dev A — placeholder from hour 1.
export const metadata: Metadata = { title: "לוח בקרה" };

export default function Page() {
  return <PageTitle title="לוח בקרה" description="לקוחות, מדי ניצול ומשימות חוסמות פתוחות" />;
}
