import { describe, expect, it } from "vitest";
import { CHANNELS } from "@/domain/channels";
import { createMockServices } from "@/services/mock";
import { SERVICE_KEYS } from "@/services/types";
import { createDemoStore } from "./demo-store";

/**
 * The store derives keys, counters and empty resources from SERVICE_KEYS (finding A-3). TypeScript checks that
 * the list holds only service keys; these tests check that it holds all of them.
 */
describe("SERVICE_KEYS", () => {
  it("lists every service that Services defines, channels first", () => {
    expect([...SERVICE_KEYS].sort()).toEqual(
      Object.keys(createMockServices()).sort(),
    );
    expect(SERVICE_KEYS.slice(0, CHANNELS.length)).toEqual([...CHANNELS]);
  });

  it("gives the store one resource per service and one connection per channel", () => {
    const state = createDemoStore(
      createMockServices({ latencyMs: 0 }),
    ).getState();
    expect(Object.keys(state.resources)).toEqual([...SERVICE_KEYS]);
    expect(Object.keys(state.connectedChannels)).toEqual([...CHANNELS]);
  });
});
