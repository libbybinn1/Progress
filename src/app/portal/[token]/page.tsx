import type { Metadata } from "next";
import { PageTitle } from "@/components/layout/PageTitle";

// Owner: Dev C — placeholder from hour 1.
export const metadata: Metadata = { title: "הפורטל שלי" };

export default function Page() {
  return <PageTitle title="הפורטל שלי" description="יתרה, שלבים ← פגישות ← משימות, בקשות החלפה" />;
}
