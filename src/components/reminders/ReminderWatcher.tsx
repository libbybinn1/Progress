"use client";

// Watches usage and fires reminder toasts + email previews (C2). Mounted by the integrator in the
// provider layout (<ReminderWatcher audience="provider" />, all contracts) and in the portal
// (<ReminderWatcher audience="client" contractId={…} />).
//
// DECISION: evaluation starts only after the persisted store has hydrated
// (`persist.hasHydrated()` / `onFinishHydration`), so the seed-data flash never fires or re-arms anything.
// Store updates that arrive while a rehydrate (cross-tab sync) is in progress are skipped; the
// finish-hydration callback evaluates the final state.
// DECISION: both tabs evaluate independently; fired-state is per audience, so each side sees its own toast.
// DECISION: when a quota hits 100%, the generic 100% rule toast for that quota is suppressed in favour of
// the max-reached flow (client: modal; provider: "{client} הגיע/ה למכסה המלאה" toast).

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmailPreviewModal, type EmailVariant } from "@/components/email/EmailPreviewModal";
import { endEngagement, rememberPackageBaseline, renewPackage } from "@/lib/reminders/actions";
import { evaluateReminders, selectMaxedQuotas } from "@/lib/reminders/engine";
import { hasFired, markFired, rearmInactive, type Audience } from "@/lib/reminders/state";
import { useAppStore } from "@/store/useAppStore";
import { selectClient, selectContract } from "@/store/selectors";
import type { QuotaKey } from "@/types";

export interface ReminderWatcherProps {
  audience: Audience;
  contractId?: string;
}

interface ModalState {
  contractId: string;
  variant: EmailVariant;
  quota?: QuotaKey;
  messageHe?: string;
  /** Show חידוש / סיום (client side only). */
  withActions: boolean;
}

const maxId = (q: QuotaKey) => `max:${q}`;

export function ReminderWatcher({ audience, contractId }: ReminderWatcherProps) {
  const [modal, setModal] = useState<ModalState | null>(null);

  useEffect(() => {
    // Client audience needs an explicit contract.
    if (audience === "client" && !contractId) return;

    const evaluate = () => {
      if (!useAppStore.persist.hasHydrated()) return;
      const s = useAppStore.getState();
      const ids = contractId ? [contractId] : s.contracts.map((c) => c.id);

      for (const id of ids) {
        const contract = selectContract(s, id);
        if (!contract) continue;
        rememberPackageBaseline(contract);
        const clientName = selectClient(s, contract.clientId)?.name ?? "";

        const triggered = evaluateReminders(s, id);
        const maxed = selectMaxedQuotas(s, id);
        rearmInactive(audience, id, [...triggered.map((t) => t.rule.id), ...maxed.map(maxId)]);

        // Max reached (≥100%) — newly fired quotas.
        const newMaxed = maxed.filter((q) => !hasFired(audience, id, maxId(q)));
        for (const q of newMaxed) markFired(audience, id, maxId(q));

        for (const t of triggered) {
          if (hasFired(audience, id, t.rule.id)) continue;
          markFired(audience, id, t.rule.id);
          if (newMaxed.includes(t.quota) && t.rule.kind === "percent" && t.rule.threshold >= 100) continue;
          toast.warning(t.rule.messageHe, {
            description: clientName,
            action: {
              label: "צפייה במייל",
              onClick: () =>
                setModal({
                  contractId: id,
                  variant: "reminder",
                  quota: t.quota,
                  messageHe: t.rule.messageHe,
                  withActions: false,
                }),
            },
          });
        }

        if (newMaxed.length > 0) {
          const quota = newMaxed[0];
          if (audience === "client") {
            setModal({ contractId: id, variant: "max_reached", quota, withActions: true });
          } else {
            toast.error(`${clientName} הגיע/ה למכסה המלאה`, {
              action: {
                label: "צפייה במייל",
                onClick: () => setModal({ contractId: id, variant: "max_reached", quota, withActions: false }),
              },
            });
          }
        }
      }
    };

    // Deferred so the initial run never sets state synchronously inside the effect.
    const t = setTimeout(evaluate, 0);
    const unsubStore = useAppStore.subscribe(evaluate);
    const unsubHydration = useAppStore.persist.onFinishHydration(evaluate);
    return () => {
      clearTimeout(t);
      unsubStore();
      unsubHydration();
    };
  }, [audience, contractId]);

  if (audience === "client" && !contractId) return null;
  if (!modal) return null;

  const close = () => setModal(null);

  const actions = modal.withActions ? (
    <>
      <Button
        className="flex-1"
        onClick={() => {
          if (renewPackage(modal.contractId)) toast.success("החבילה חודשה");
          close();
        }}
      >
        חידוש החבילה
      </Button>
      <Button
        variant="outline"
        className="flex-1"
        onClick={() => {
          endEngagement(modal.contractId);
          toast("ההתקשרות הסתיימה");
          close();
        }}
      >
        סיום ההתקשרות
      </Button>
    </>
  ) : undefined;

  return (
    <EmailPreviewModal
      open
      onOpenChange={(o) => {
        if (!o) close();
      }}
      contractId={modal.contractId}
      variant={modal.variant}
      quota={modal.quota}
      messageHe={modal.messageHe}
      actions={actions}
    />
  );
}
