import type { Metadata } from "next";
import { ClientFile } from "@/components/client-file/ClientFile";

// Owner: A3. Next 16: `params` is a Promise — awaited here, then the client-only view reads the store.
export const metadata: Metadata = { title: "תיק לקוח" };

export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { id } = await params;
  const { tab } = await searchParams;
  return <ClientFile clientId={decodeURIComponent(id)} initialTab={tab} />;
}
