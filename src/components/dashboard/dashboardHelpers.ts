// src/components/dashboard/dashboardHelpers.ts — pure helpers for the provider dashboard + demo panel.
import type { AppData } from "@/store/useAppStore";
import { selectStagesForContract } from "@/store/selectors";
import type { Stage } from "@/types";

/**
 * The stage a contract is "at".
 * DECISION: the first (by order) stage that is active or blocked_by_client; if there is none,
 * the first upcoming stage; if every stage is completed, the last stage (engagement ended).
 * Returns a stored stage reference (stable for Zustand selectors).
 */
export function selectCurrentStage(s: AppData, contractId: string): Stage | undefined {
  const stages = selectStagesForContract(s, contractId);
  return (
    stages.find((st) => st.status === "active" || st.status === "blocked_by_client") ??
    stages.find((st) => st.status === "upcoming") ??
    stages.at(-1)
  );
}

/**
 * DECISION: a contract is "active" while at least one of its stages is not completed
 * ("End" in the max-reached flow marks every stage completed).
 */
export function isContractActive(s: AppData, contractId: string): boolean {
  return s.stages.some((st) => st.contractId === contractId && st.status !== "completed");
}

/** First not-done planned meeting of the contract's current active/blocked stage (next recording). */
export function selectNextPlannedMeetingId(s: AppData, contractId: string): string | undefined {
  const stage = selectCurrentStage(s, contractId);
  if (!stage || stage.status === "completed") return undefined;
  return s.plannedMeetings.find((pm) => pm.stageId === stage.id && !pm.done)?.id;
}
