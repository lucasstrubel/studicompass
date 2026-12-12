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

/** Specifiers of imports that bring in values at run time: everything except `import type` and `export type`. */
function valueImportsOf(source: string): string[] {
  const specifiers: string[] = [];
  const pattern =
    /(?:import|export)\s+(?!type\s)(?:[^'"]*?\s+from\s+)?["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g;
  for (const match of source.matchAll(pattern))
    specifiers.push(match[1] ?? match[2]);
  return specifiers;
}

/** Resolves a specifier of a file to the key of another source file, or null for packages. */
function resolve(from: string, specifier: string): string | null {
  let base: string;
  if (specifier.startsWith("@/")) base = `./${specifier.slice(2)}`;
  else if (specifier.startsWith(".")) {
    const parts = from.split("/").slice(0, -1);
    for (const part of specifier.split("/")) {
      if (part === "..") parts.pop();
      else if (part !== ".") parts.push(part);
    }
    base = parts.join("/");
  } else return null;
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}/index.ts`,
    `${base}/index.tsx`,
  ];
  return candidates.find((candidate) => candidate in sources) ?? null;
}

/** Every import cycle among the given files, type imports included, as "a → b → a". */
function cycles(files: [string, string][]): string[] {
  const keys = new Set(files.map(([path]) => path));
  const graph = new Map(
    files.map(([path, source]) => [
      path,
      [...new Set(importsOf(source).map((s) => resolve(path, s)))].filter(
        (target): target is string => target !== null && keys.has(target),
      ),
    ]),
  );
  const found = new Set<string>();
  const done = new Set<string>();
  const visit = (path: string, trail: string[]) => {
    if (trail.includes(path)) {
      const loop = trail.slice(trail.indexOf(path));
      // Rotate so the same cycle is reported once, starting at its smallest file.
      const start = loop.indexOf([...loop].sort()[0]);
      const ordered = [...loop.slice(start), ...loop.slice(0, start)];
      found.add([...ordered, ordered[0]].join(" → "));
      return;
    }
    if (done.has(path)) return;
    for (const target of graph.get(path) ?? []) visit(target, [...trail, path]);
    done.add(path);
  };
  for (const path of keys) visit(path, []);
  return [...found].sort();
}

/**
 * Known violations, accepted until they are resolved. Each entry names its finding; remove the entry
 * together with the fix. A new violation fails the test, an entry that no longer occurs fails as well.
 * Empty since finding T-1 (lib/ics.ts read the channel labels of the UI) was resolved.
 */
const KNOWN_VIOLATIONS = new Set<string>([]);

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

  it("lets the UI use only the type module of the services (finding A-5)", () => {
    const ui = filesIn("features", "components", "app");
    expect(
      violations(
        ui,
        (s) => s.startsWith("@/services") && s !== "@/services/types",
      ),
    ).toEqual([]);
  });

  it("lets the UI take only types from the services, never values (finding A-5: the channel list is domain knowledge)", () => {
    const ui = filesIn("features", "components", "app");
    const offenders = ui.flatMap(([path, source]) =>
      valueImportsOf(source)
        .filter((specifier) => specifier.startsWith("@/services"))
        .map((specifier) => `${path} → ${specifier}`),
    );
    expect(offenders).toEqual([]);
  });

  it("has no import cycles, type imports included (finding A-4)", () => {
    const production = Object.entries(sources).filter(
      ([path]) => !isTest(path),
    );
    expect(cycles(production)).toEqual([]);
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
      valueImportsOf(
        'import type { A } from "@/services/types";\nimport { B } from "@/services/types";\nexport type { C } from "./c";',
      ),
    ).toEqual(["@/services/types"]);
    expect(resolve("./store/slices/assistant.ts", "../state")).toBe(
      "./store/state.ts",
    );
    expect(resolve("./store/selectors.ts", "@/domain/rules")).toBe(
      "./domain/rules.ts",
    );
    expect(resolve("./store/selectors.ts", "zustand")).toBeNull();
    expect(
      cycles([
        ["./domain/rules.ts", 'import type { A } from "./terms";'],
        ["./domain/terms.ts", 'import { b } from "@/domain/rules";'],
        ["./domain/load.ts", 'import { c } from "./rules";'],
      ]),
    ).toEqual(["./domain/rules.ts → ./domain/terms.ts → ./domain/rules.ts"]);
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
