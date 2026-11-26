"use client";

import { useParams } from "next/navigation";
import { ReminderWatcher } from "@/components/reminders/ReminderWatcher";
import { useAppStore } from "@/store/useAppStore";
import { selectClientByToken, selectContractForClient } from "@/store/selectors";

/** Resolves the portal token → contract and mounts the client-side reminder watcher. */
export function PortalReminders() {
  const { token } = useParams<{ token?: string }>();
  const contractId = useAppStore((s) => {
    const client = token ? selectClientByToken(s, token) : undefined;
    return client ? selectContractForClient(s, client.id)?.id : undefined;
  });
  if (!contractId) return null;
  return <ReminderWatcher audience="client" contractId={contractId} />;
}
