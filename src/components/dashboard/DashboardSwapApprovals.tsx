"use client";
// src/components/dashboard/DashboardSwapApprovals.tsx — provider-side swap approvals on /provider (demo step 9).

import { useShallow } from "zustand/react/shallow";
import { useAppStore } from "@/store/useAppStore";
import { SwapApprovals } from "@/components/swap/SwapApprovals";

export function DashboardSwapApprovals() {
  // Contracts with a pending swap the provider hasn't approved yet. The section is hidden when none.
  const contractIds = useAppStore(
    useShallow((s) => [
      ...new Set(
        s.swapRequests
          .filter((sw) => sw.status === "pending" && !sw.providerApprovedAt)
          .map((sw) => sw.contractId),
      ),
    ]),
  );
  const names = useAppStore(
    useShallow((s) =>
      contractIds.map((id) => {
        const c = s.contracts.find((ct) => ct.id === id);
        return s.clients.find((cl) => cl.id === c?.clientId)?.name ?? "";
      }),
    ),
  );

  if (contractIds.length === 0) return null;

  return (
    <section aria-labelledby="swaps-heading" className="space-y-3">
      <h2 id="swaps-heading" className="text-lg font-bold text-slate-900">
        בקשות החלפה ממתינות לאישורך
      </h2>
      <div className="space-y-3">
        {contractIds.map((id, i) => (
          <div key={id} className="space-y-2">
            {contractIds.length > 1 && names[i] && (
              <div className="text-sm font-semibold text-slate-700">{names[i]}</div>
            )}
            <SwapApprovals contractId={id} side="provider" />
          </div>
        ))}
      </div>
    </section>
  );
}
