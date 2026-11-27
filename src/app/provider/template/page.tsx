import type { Metadata } from "next";
import { PageTitle } from "@/components/layout/PageTitle";
import { TemplateOverview } from "@/components/template/TemplateOverview";
import { TemplateEditorToggle } from "@/components/template/TemplateEditor";

export const metadata: Metadata = { title: "תבנית שירות" };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle
        title="תבנית שירות"
        description="מגדירים פעם אחת את מבנה השירות — כל חוזה של לקוח חדש רק ממלא את המספרים."
      />
      <div className="space-y-6">
        <TemplateOverview />
        <TemplateEditorToggle />
      </div>
    </div>
  );
}
