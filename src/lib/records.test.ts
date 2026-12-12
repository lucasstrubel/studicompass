import { describe, expect, it } from "vitest";
import { fromKeys } from "./records";

describe("fromKeys", () => {
  it("sets every key once, in the given order", () => {
    const record = fromKeys(["pos", "moodle", "mail"] as const, (key) =>
      key.toUpperCase(),
    );
    expect(record).toEqual({ pos: "POS", moodle: "MOODLE", mail: "MAIL" });
    expect(Object.keys(record)).toEqual(["pos", "moodle", "mail"]);
  });

  it("returns an empty record for no keys", () => {
    expect(fromKeys([], () => 0)).toEqual({});
  });
});
