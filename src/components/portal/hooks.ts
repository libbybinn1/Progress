"use client";

// src/components/portal/hooks.ts — portal-only store helpers.

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { isSignalingSupported, SignalingChannel } from "@/lib/webrtc/signaling";
import { useAppStore } from "@/store/useAppStore";

// Sticky: a storage-event rehydrate briefly flips hasHydrated() back to false; we don't want the
// portal to flash its loading state each time the other tab writes.
let everHydrated = false;
const subscribeHydration = (cb: () => void) => useAppStore.persist.onFinishHydration(cb);
const getHydrated = () => {
  if (!everHydrated && useAppStore.persist.hasHydrated()) everHydrated = true;
  return everHydrated;
};

/** True once the store has loaded from localStorage (first render always shows seed data). */
export function useStoreHydrated(): boolean {
  return useSyncExternalStore(subscribeHydration, getHydrated, () => false);
}

/**
 * Ids of tasks that arrived after the portal opened (e.g. extracted by the provider tab).
 * DECISION: the baseline is the task ids present once the store has hydrated (not the seed
 * render), kept in a ref; any id not in it counts as new for the rest of the visit.
 */
export function useNewTaskIds(contractId: string | undefined): ReadonlySet<string> {
  const baselineRef = useRef<Set<string> | null>(null);
  const knownNewRef = useRef<Set<string>>(new Set());
  const [newIds, setNewIds] = useState<ReadonlySet<string>>(() => new Set());

  useEffect(() => {
    const capture = () => {
      if (!baselineRef.current) baselineRef.current = new Set(useAppStore.getState().tasks.map((t) => t.id));
    };
    if (useAppStore.persist.hasHydrated()) capture();
    const unsubHydration = useAppStore.persist.onFinishHydration(capture);

    const unsubStore = useAppStore.subscribe((s, prev) => {
      const baseline = baselineRef.current;
      if (!baseline || s.tasks === prev.tasks) return;
      const arrived = s.tasks.filter((t) => !baseline.has(t.id) && (!contractId || t.contractId === contractId));
      const fresh = arrived.filter((t) => !knownNewRef.current.has(t.id));
      if (fresh.length === 0) return;
      fresh.forEach((t) => knownNewRef.current.add(t.id));
      setNewIds(new Set(knownNewRef.current));
      // DECISION: one gentle toast when new client tasks land.
      const clientCount = fresh.filter((t) => t.owner === "client").length;
      if (clientCount > 0) {
        toast(clientCount === 1 ? "נוספה משימה חדשה עבורך" : `נוספו ${clientCount} משימות חדשות עבורך`, {
          description: "המשימות מופיעות מתחת לפגישה שבה סוכמו",
        });
      }
    });

    return () => {
      unsubHydration();
      unsubStore();
    };
  }, [contractId]);

  return newIds;
}

/**
 * True while the provider is in a video call for this room (the contract id).
 * Listen-only: opens its own client-role SignalingChannel and NEVER sends, so it is invisible to
 * the call itself. The provider's VideoCall sends an unaddressed 'join' when it starts and 'leave'
 * when it hangs up / closes the tab; addressed offer/ice messages are filtered out by the channel.
 * Limitation: 'join' is sent once, so a portal tab opened (or reloaded) after the provider started
 * won't know until she restarts the call — the manual video card covers that case.
 */
export function useProviderInCall(roomId: string | undefined): boolean {
  // DECISION: keyed by room so switching rooms never shows a stale "live" without a reset effect.
  const [liveRoom, setLiveRoom] = useState<string | null>(null);

  useEffect(() => {
    if (!roomId || !isSignalingSupported()) return;
    const channel = new SignalingChannel(roomId, "client");
    const off = channel.onMessage((msg) => {
      if (msg.role !== "provider") return;
      if (msg.type === "join") setLiveRoom(roomId);
      else if (msg.type === "leave") setLiveRoom((r) => (r === roomId ? null : r));
    });
    return () => {
      off();
      channel.close();
    };
  }, [roomId]);

  return !!roomId && liveRoom === roomId;
}
