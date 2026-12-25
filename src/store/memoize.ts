import type { DemoState } from "./state";

/** Stable snapshots for React's external-store subscription, scoped to each immutable store state. */
export function memoize<T>(selector: (state: DemoState) => T) {
  const cache = new WeakMap<DemoState, { value: T }>();
  return (state: DemoState): T => {
    const cached = cache.get(state);
    if (cached) return cached.value;
    const value = selector(state);
    cache.set(state, { value });
    return value;
  };
}
