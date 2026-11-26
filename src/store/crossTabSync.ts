// src/store/crossTabSync.ts
// Provider tab and client tab share one store. Every write is persisted to localStorage;
// the browser fires a `storage` event in the *other* tabs, and they rehydrate from it.
// DECISION: the native `storage` event instead of BroadcastChannel — zero extra code, same browser only.
// Rehydrate does not write back to localStorage, so there is no ping-pong between tabs.

import { STORE_KEY, useAppStore } from './useAppStore';

/** Hydrate from localStorage and start listening to other tabs. Returns an unsubscribe fn. */
export function startCrossTabSync(): () => void {
  void useAppStore.persist.rehydrate();

  const onStorage = (e: StorageEvent) => {
    if (e.storageArea === localStorage && (e.key === STORE_KEY || e.key === null)) {
      void useAppStore.persist.rehydrate();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}
