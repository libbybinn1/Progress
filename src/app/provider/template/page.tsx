import type { Metadata } from "next";
import { PageTitle } from "@/components/layout/PageTitle";

// Owner: Dev A — placeholder from hour 1.
export const metadata: Metadata = { title: "תבנית שירות" };

export default function Page() {
  return <PageTitle title="תבנית שירות" description="סוגי מכסות ושלבי ברירת מחדל" />;
}
