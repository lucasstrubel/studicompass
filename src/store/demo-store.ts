import { createStore } from "zustand/vanilla";
import {
  createJSONStorage,
  persist,
  type StateStorage,
} from "zustand/middleware";
import { DATA_VERSION, DEMO_STORAGE_KEY } from "@/config/demo";
import { createMockServices } from "@/services/mock";
import type { Services } from "@/services/types";
import {
  defaultPreferences,
  readPersisted,
  safeStorage,
  type PersistedState,
} from "./persistence";
import { createAssistantSlice } from "./slices/assistant";
import { createOwnEntriesSlice } from "./slices/own-entries";
import { createPreferencesSlice } from "./slices/preferences";
import { createResourceSlice, emptyResources } from "./slices/resources";
import { createSimulationSlice } from "./slices/simulation";
import type { DemoState } from "./state";

/**
 * Composes the demo store from one slice per responsibility (Architektur II, finding A-2). Services and storage
 * are passed in (ADR 0001); "now" stays DEMO_NOW for store and selectors alike (ADR 0003).
 */
export function createDemoStore(
  services: Services = createMockServices(),
  storage: StateStorage = safeStorage,
) {
  return createStore<DemoState>()(
    persist<DemoState, [], [], PersistedState>(
      (set, get) => {
        const api = { set, get };
        const resources = createResourceSlice(api, services);
        const assistant = createAssistantSlice(api);
        return {
          ...defaultPreferences(),
          ...resources.slice,
          ...createSimulationSlice(api),
          ...assistant.slice,
          ...createPreferencesSlice(api),
          ...createOwnEntriesSlice(api),
          async resetDemo() {
            resources.cancelAll();
            assistant.cancel();
            set({
              ...defaultPreferences(),
              resources: emptyResources(),
              snapshot: null,
              whatIf: [],
              assistantThread: [],
              assistantPending: null,
            });
            await get().hydrate();
          },
        };
      },
      {
        name: DEMO_STORAGE_KEY,
        version: DATA_VERSION,
        storage: createJSONStorage(() => storage),
        partialize: (state) => readPersisted(state),
        migrate: (persisted, version) =>
          version === 2 || version === 3
            ? readPersisted(persisted)
            : { ...defaultPreferences(), snapshot: null },
        merge: (persisted, current) => ({
          ...current,
          ...readPersisted(persisted),
        }),
      },
    ),
  );
}

export const demoStore = createDemoStore();
