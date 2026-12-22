import { useStore } from "zustand";
import { createMockServices } from "@/services/mock";
import { createDemoStore } from "@/store/demo-store";
import type { DemoState } from "@/store/state";

/**
 * Composition root: the only place that decides which services the app runs on (ADR 0001). The store knows
 * just the interfaces; connecting a real channel changes this file, not the store.
 */
export const demoStore = createDemoStore(createMockServices());

export function useDemoStore<T>(selector: (state: DemoState) => T): T {
  return useStore(demoStore, selector);
}
