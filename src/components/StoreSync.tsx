"use client";

import { useEffect } from "react";
import { startCrossTabSync } from "@/store/crossTabSync";

/** Mounted once in the root layout: hydrates the store from localStorage and syncs tabs. */
export function StoreSync() {
  useEffect(() => startCrossTabSync(), []);
  return null;
}
