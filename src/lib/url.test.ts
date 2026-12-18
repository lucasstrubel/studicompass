import { describe, expect, it } from "vitest";
import { parseWebUrl } from "./url";

describe("parseWebUrl", () => {
  it("accepts http and https addresses", () => {
    expect(parseWebUrl(" https://www.hs-mannheim.de/ ")).toBe(
      "https://www.hs-mannheim.de/",
    );
    expect(parseWebUrl("http://example.org/kurs?id=7")).toBe(
      "http://example.org/kurs?id=7",
    );
  });

  it("rejects empty input, other protocols and text without a scheme", () => {
    expect(parseWebUrl("")).toBeNull();
    expect(parseWebUrl("javascript:alert(1)")).toBeNull();
    expect(parseWebUrl("mailto:pruefungsamt@hochschule.example")).toBeNull();
    expect(parseWebUrl("moodle.hs-mannheim.de")).toBeNull();
  });

  // Negative criteria (docs/testkonzept.md, section 5.4): no spelling of another scheme gets through.
  it.each([
    ["upper and lower case", "JaVaScRiPt:alert(1)"],
    ["leading spaces", "  javascript:alert(1)"],
    ["tab inside the scheme", "java\tscript:alert(1)"],
    ["line break inside the scheme", "java\nscript:alert(1)"],
    ["control character in front", "\u0001javascript:alert(1)"],
    [
      "comment that looks like an address",
      "javascript://example.org/%0Aalert(1)",
    ],
    ["markup as data", "data:text/html,<script>alert(1)</script>"],
    ["old script scheme", "vbscript:msgbox(1)"],
    ["local file", "file:///C:/Windows/win.ini"],
    ["blob of this origin", "blob:https://example.org/1"],
    ["scheme without a colon slash", "//example.org/kurs"],
  ])("rejects %s", (_name, input) => {
    expect(parseWebUrl(input)).toBeNull();
  });
});
