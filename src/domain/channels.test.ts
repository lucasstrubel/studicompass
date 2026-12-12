import { describe, expect, it } from "vitest";
import { CHANNEL_LABELS, CHANNELS, isChannel } from "./channels";

describe("channels (finding A-3: one list)", () => {
  it("lists every channel once", () => {
    expect(new Set(CHANNELS).size).toBe(CHANNELS.length);
  });

  it("names every channel of the list, in the same order", () => {
    expect(Object.keys(CHANNEL_LABELS)).toEqual([...CHANNELS]);
  });

  it("uses the names of the university's systems that students know", () => {
    expect(CHANNEL_LABELS).toEqual({
      pos: "POS",
      moodle: "Moodle",
      mail: "Mail",
      website: "Website",
    });
  });

  it.each(CHANNELS)("recognises %s as a channel", (channel) => {
    expect(isChannel(channel)).toBe(true);
  });

  it.each(["rules", "assistant", "", "POS"])(
    "does not take %j for a channel",
    (key) => {
      expect(isChannel(key)).toBe(false);
    },
  );
});
