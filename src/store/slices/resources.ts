import { DEMO_NOW } from "@/config/demo";
import { isChannel } from "@/domain/channels";
import { fromKeys } from "@/lib/records";
import {
  SERVICE_KEYS,
  type ServiceData,
  type ServiceKey,
  type Services,
} from "@/services/types";
import type { DemoState, LoadState, Resources, SliceApi } from "../state";

/** Loading state before the first request; `never` keeps it assignable to every resource. */
function emptyResource(): LoadState<never> {
  return { status: "idle", data: null, updatedAt: null, error: null };
}
export function emptyResources(): Resources {
  return fromKeys(SERVICE_KEYS, emptyResource);
}

type ResourceSlice = Pick<
  DemoState,
  "resources" | "hydrate" | "retry" | "setChannelConnected"
>;

/** Loading the services: loading state, retry, protection against races, connecting and disconnecting channels. */
export function createResourceSlice(
  { set, get }: SliceApi,
  services: Services,
): { slice: ResourceSlice; cancelAll: () => void } {
  // A reset invalidates in-flight requests; a retry supersedes older requests for the same resource.
  const requests = fromKeys(SERVICE_KEYS, () => 0);
  const pending = new Map<ServiceKey, Promise<void>>();
  async function load<K extends ServiceKey>(
    key: K,
    force = false,
  ): Promise<void> {
    if (isChannel(key) && !get().connectedChannels[key]) return;
    const active = pending.get(key);
    if (!force && active) return active;
    const request = ++requests[key];
    const update = (value: LoadState<ServiceData[K]>) =>
      set((state) => ({
        resources: { ...state.resources, [key]: value },
      }));
    update({ ...get().resources[key], status: "loading", error: null });
    const task = (async () => {
      try {
        // Keep the key/payload relationship explicit without casting a union result.
        const loaders: {
          [P in ServiceKey]: () => Promise<ServiceData[P]>;
        } = {
          pos: () => services.pos.load(),
          moodle: () => services.moodle.load(),
          mail: () => services.mail.load(),
          website: () => services.website.load(),
          rules: () => services.rules.load(),
          assistant: () => services.assistant.load(),
        };
        const data = await loaders[key]();
        if (requests[key] !== request) return;
        update({
          status: "ready",
          data,
          updatedAt: DEMO_NOW.toISOString(),
          error: null,
        });
      } catch {
        if (requests[key] === request)
          update({
            ...get().resources[key],
            status: "error",
            error:
              "Die Beispieldaten konnten nicht geladen werden. Versuch es erneut.",
          });
      } finally {
        if (requests[key] === request) pending.delete(key);
      }
    })();
    pending.set(key, task);
    return task;
  }
  return {
    slice: {
      resources: emptyResources(),
      hydrate: async () => {
        await Promise.all(SERVICE_KEYS.map((key) => load(key)));
      },
      retry: (key) => load(key, true),
      async setChannelConnected(channel, connected) {
        if (!connected) {
          requests[channel]++;
          pending.delete(channel);
          set((state) => ({
            connectedChannels: {
              ...state.connectedChannels,
              [channel]: false,
            },
            resources: {
              ...state.resources,
              [channel]: {
                ...state.resources[channel],
                status: state.resources[channel].data ? "ready" : "idle",
                error: null,
              },
            },
          }));
          return;
        }
        set((state) => ({
          connectedChannels: {
            ...state.connectedChannels,
            [channel]: true,
          },
        }));
        await load(channel, true);
      },
    },
    cancelAll() {
      for (const key of SERVICE_KEYS) requests[key]++;
      pending.clear();
    },
  };
}
