import { useStore } from "zustand";
import { demoStore } from "./demo-store";
import type { DemoState } from "./state";

export function useDemoStore<T>(selector: (state: DemoState) => T): T {
  return useStore(demoStore, selector);
}
