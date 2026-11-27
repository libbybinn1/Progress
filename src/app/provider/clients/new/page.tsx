import type { Metadata } from "next";
import { PageTitle } from "@/components/layout/PageTitle";
import { NewClientWizard } from "@/components/contract/NewClientWizard";

export const metadata: Metadata = { title: "לקוח חדש" };

export default function Page() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageTitle title="לקוח חדש" />
      <NewClientWizard />
    </div>
  );
}
