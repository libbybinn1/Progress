import type { Metadata } from "next";
import { PageTitle } from "@/components/layout/PageTitle";

// Owner: Dev A — placeholder from hour 1.
export const metadata: Metadata = { title: "לקוח חדש" };

export default function Page() {
  return <PageTitle title="לקוח חדש" description="העלאת חוזה, מילוי אוטומטי ובדיקת שדות חסרים" />;
}
