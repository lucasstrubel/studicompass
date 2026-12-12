import { describe, expect, it } from "vitest";

/**
 * Architecture rules as tests (SE2 Architektur II/III; ADR 0003, ADR 0005; docs/testkonzept.md).
 * The source files are read as text through Vite's glob import, so the rules hold for every
 * contribution, whoever or whatever wrote it.
 */
const sources = import.meta.glob<string>("./**/*.{ts,tsx}", {
  query: "?raw",
  import: "default",
  eager: true,
});

const isTest = (path: string) =>
  /\.(test|spec)\.tsx?$/.test(path) ||
  path === "./setupTests.ts" ||
  path.startsWith("./test/");

/** Production files of one area, keyed by path relative to src (e.g. "./domain/rules.ts"). */
function filesIn(...areas: string[]): [string, string][] {
  return Object.entries(sources).filter(
    ([path]) =>
      !isTest(path) && areas.some((area) => path.startsWith(`./${area}/`)),
  );
}

/** Module specifiers of all static and dynamic imports and re-exports in a file. */
function importsOf(source: string): string[] {
  const specifiers: string[] = [];
  const pattern =
    /(?:import|export)\s+(?:type\s+)?(?:[^'"]*?\s+from\s+)?["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;
  for (const match of source.matchAll(pattern))
    specifiers.push(match[1] ?? match[2]);
  return specifiers;
}

/**
 * Known violations, accepted until they are resolved. Each entry names its finding; remove the entry
 * together with the fix. A new violation fails the test, an entry that no longer occurs fails as well.
 */
const KNOWN_VIOLATIONS = new Set([
  // Finding T-1 (docs/testkonzept.md, arc42 11.2): the ICS export reads the channel labels of the UI.
  "./lib/ics.ts → @/components/common/labels",
]);

/** Violations as "file → import" so a failing test names every offending line. */
function violations(
  files: [string, string][],
  forbidden: (specifier: string) => boolean,
): string[] {
  return files
    .flatMap(([path, source]) =>
      importsOf(source)
        .filter(forbidden)
        .map((specifier) => `${path} → ${specifier}`),
    )
    .filter((violation) => !KNOWN_VIOLATIONS.has(violation));
}

/** Source without comments and string contents, so documentation of a rule does not violate it. */
function code(source: string): string {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:"'`])\/\/.*$/gm, "$1")
    .replace(/(["'`])(?:\\.|(?!\1)[^\\])*\1/g, '""');
}

describe("architecture rules", () => {
  it("finds the source files it checks", () => {
    expect(filesIn("domain").length).toBeGreaterThan(5);
    expect(filesIn("features", "components", "app").length).toBeGreaterThan(20);
  });

  it("keeps the domain pure: no React, store, services, data, UI or libraries with side effects", () => {
    const allowed = (specifier: string) =>
      specifier.startsWith("./") || specifier.startsWith("@/domain/");
    expect(violations(filesIn("domain"), (s) => !allowed(s))).toEqual([]);
  });

  it("never lets the UI import dummy data or the mock implementations", () => {
    const ui = filesIn("features", "components", "app");
    expect(
      violations(
        ui,
        (s) => s.startsWith("@/data") || s.startsWith("@/services/mock"),
      ),
    ).toEqual([]);
  });

  it("lets the UI use only the type module of the services (known debt: CHANNELS, see arc42 11.2)", () => {
    const ui = filesIn("features", "components", "app");
    expect(
      violations(
        ui,
        (s) => s.startsWith("@/services") && s !== "@/services/types",
      ),
    ).toEqual([]);
  });

  it("keeps the dependency direction downwards: store, services and data never import the UI", () => {
    const lower = filesIn("store", "services", "data", "domain", "lib");
    expect(
      violations(lower, (s) =>
        ["@/features", "@/components", "@/app"].some((ui) => s.startsWith(ui)),
      ),
    ).toEqual([]);
  });

  it("lets data reach the store only through services", () => {
    expect(violations(filesIn("store"), (s) => s.startsWith("@/data"))).toEqual(
      [],
    );
  });

  it("never lets services or data depend on the store", () => {
    expect(
      violations(filesIn("services", "data"), (s) => s.startsWith("@/store")),
    ).toEqual([]);
  });

  it("reads the current time only from DEMO_NOW (ADR 0003)", () => {
    const systemTime = /\bnew\s+Date\s*\(\s*\)|\bDate\.now\s*\(/;
    const offenders = Object.entries(sources)
      .filter(([path]) => !isTest(path))
      .filter(([, source]) => systemTime.test(code(source)))
      .map(([path]) => path);
    expect(offenders).toEqual([]);
  });

  it("lists only known violations that still occur", () => {
    const all = Object.entries(sources)
      .filter(([path]) => !isTest(path))
      .flatMap(([path, source]) =>
        importsOf(source).map((specifier) => `${path} → ${specifier}`),
      );
    for (const known of KNOWN_VIOLATIONS) expect(all).toContain(known);
  });

  it("recognises the patterns it forbids (self-check of the helpers)", () => {
    expect(
      importsOf(
        'import { a } from "@/data/x";\nimport type { B } from "./b";\nexport { c } from "@/store/c";\nconst d = import("@/services/mock");',
      ),
    ).toEqual(["@/data/x", "./b", "@/store/c", "@/services/mock"]);
    expect(code("// new Date()\nconst a = 1;")).not.toMatch(/new Date/);
    expect(code('const s = "Date.now()";')).not.toMatch(/Date\.now/);
    expect(code("const t = new Date();")).toMatch(/new Date\(\)/);
  });
});
