import type { Metadata } from "next";
import { PageTitle } from "@/components/layout/PageTitle";
import { TemplateOverview } from "@/components/template/TemplateOverview";
import { TemplateEditor } from "@/components/template/TemplateEditor";

export const metadata: Metadata = { title: "תבנית שירות" };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="תבנית שירות" description="סוגי מכסות ושלבי ברירת מחדל לכל לקוח חדש" />
      <div className="space-y-10">
        <TemplateOverview />
        <TemplateEditor />
      </div>
    </div>
  );
}
