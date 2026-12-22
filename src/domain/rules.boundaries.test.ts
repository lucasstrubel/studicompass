import { describe, expect, it } from "vitest";
import { DEMO_NOW } from "@/config/demo";
import { rules } from "@/data/rules";
import { academicFixture } from "@/test/academic-fixture";
import { compareDecision } from "./decision";
import { projectPlan } from "./projection";
import {
  ATTEMPT_RULE,
  FOUNDATION_RULE,
  TRAFFIC_LIGHT_RULE,
  trafficLight,
} from "./rules";
import type { ExamRecord } from "./types";

/**
 * Equivalence classes and boundary values of the traffic light (DR-3, DR-7), derived from the rule texts,
 * not from the code (docs/testkonzept.md, section „Testentwurf“; exercise Qualität I). The class names
 * (g1, u1 …) refer to the table in docs/uebungen/qualitaet.md. The target is the 210 ECTS of the degree, so
 * every deficit from 60 ahead to 210 behind stays within valid, non-negative ECTS.
 */
describe("trafficLight: equivalence classes and boundaries (DR-3, DR-7)", () => {
  const target = 210;
  const withDeficit = (deficit: number) =>
    trafficLight(target - deficit, target);

  it.each([
    // g1 ahead of plan (negative deficit): on track, also far ahead
    [-30, "onTrack"],
    [-1, "onTrack"],
    // g2 0 to 6 ECTS behind: on track; boundaries 0 and 6
    [0, "onTrack"],
    [6, "onTrack"],
    // g3 more than 6 and less than 24 behind: tight; boundaries 7 and 23 in whole ECTS
    [7, "tight"],
    [23, "tight"],
    // g3 between the whole numbers: half ECTS are valid input (ADR 0008), so no deficit may fall between two classes
    [6.5, "tight"],
    [23.5, "tight"],
    // g4 from 24 behind: critical; boundary 24 and a large value
    [24, "critical"],
    [210, "critical"],
  ] as const)("deficit %s ECTS → %s", (deficit, expected) => {
    expect(withDeficit(deficit)).toBe(expected);
  });

  it("g1: being far ahead of plan never counts as tight (kills the mutant |target − earned| ≤ 6)", () => {
    expect(trafficLight(120, 90)).toBe("onTrack");
  });

  it("g5: a shifted milestone is critical regardless of a small deficit; boundary shift 1", () => {
    expect(trafficLight(90, 90, 1)).toBe("critical");
    expect(trafficLight(100, 90, 2)).toBe("critical");
  });

  it("g5: no shift (0) and a negative value do not count as a shift (kills the mutant shift ≠ 0)", () => {
    expect(trafficLight(90, 90, 0)).toBe("onTrack");
    expect(trafficLight(90, 90, -1)).toBe("onTrack");
  });

  it("g6: up to three open foundation exams are permitted, from four critical (DR-7)", () => {
    expect(trafficLight(90, 90, 0, 0)).toBe("onTrack");
    expect(trafficLight(90, 90, 0, 3)).toBe("onTrack");
    expect(trafficLight(90, 90, 0, 4)).toBe("critical");
  });

  it("combines the classes: the most severe criterion decides", () => {
    // tight by ECTS, but four open foundation exams → critical
    expect(trafficLight(80, 90, 0, 4)).toBe("critical");
    // tight by ECTS, three open exams, no shift → stays tight
    expect(trafficLight(80, 90, 0, 3)).toBe("tight");
  });

  it("property: a larger deficit never gives a better status (exhaustive from 60 ahead to 210 behind)", () => {
    // Property-based in the sense of Qualität II, without a generator library: the valid input range is
    // small enough to check every integer deficit instead of random samples.
    const rank = { onTrack: 0, tight: 1, critical: 2 } as const;
    let previous = rank[withDeficit(-60)];
    for (let deficit = -59; deficit <= 210; deficit += 1) {
      const current = rank[withDeficit(deficit)];
      expect(current, `deficit ${deficit}`).toBeGreaterThanOrEqual(previous);
      previous = current;
    }
  });

  it("property: any positive shift and more than three open foundation exams are critical for every deficit", () => {
    for (let deficit = -60; deficit <= 210; deficit += 1) {
      expect(trafficLight(target - deficit, target, 1)).toBe("critical");
      expect(trafficLight(target - deficit, target, 0, 4)).toBe("critical");
    }
  });

  it("boundary of the valid range: 0 earned of 0 target is on track", () => {
    expect(trafficLight(0, 0)).toBe("onTrack");
  });
});

const ruleById = (id: string) => {
  const rule = rules.find((entry) => entry.id === id);
  if (!rule) throw new Error(`Rule ${id} missing`);
  return rule;
};
const params = (id: string) => ruleById(id).params;
const summary = (id: string) => ruleById(id).citation.summary;

/** Invalid classes, specified by ADR 0008 (finding T-3): rejected with a RangeError, one class per test. */
describe("trafficLight: invalid input is rejected (ADR 0008)", () => {
  it.each([
    ["u1 earned not a number", NaN, 90, 0, 0],
    ["u1 target infinite", 90, Infinity, 0, 0],
    ["u2 earned negative (boundary −1)", -1, 90, 0, 0],
    ["u2 target negative (boundary −0.5)", 90, -0.5, 0, 0],
    ["u3 shift not a whole number", 90, 90, 0.5, 0],
    ["u3 shift not a number", 90, 90, NaN, 0],
    ["u4 open exams not a whole number", 90, 90, 0, 1.5],
    ["u4 open exams negative (boundary −1)", 90, 90, 0, -1],
  ])("%s", (_label, earned, target, shift, open) => {
    expect(() => trafficLight(earned, target, shift, open)).toThrow(RangeError);
  });

  it("names what a valid input needs in German (ADR 0008)", () => {
    expect(() => trafficLight(-1, 90)).toThrow(/ECTS ab 0/);
  });
});

describe("rule parameters come from the domain (finding A-1, ADR 0007)", () => {
  // Number words as the StuPO paraphrases spell them out.
  const word: Record<number, string> = { 2: "zwei", 3: "drei", 4: "vier" };

  it("DR-3, DR-7 and DR-8 display exactly the constants of the domain", () => {
    expect(params("DR-3")).toEqual(TRAFFIC_LIGHT_RULE);
    expect(params("DR-7")).toEqual(FOUNDATION_RULE);
    expect(params("DR-8")).toEqual(ATTEMPT_RULE);
  });

  it("the DR-3 text names the thresholds of the calculation", () => {
    const { onTrackMaxDeficit, criticalMinDeficit } = TRAFFIC_LIGHT_RULE;
    expect(summary("DR-3")).toContain(
      `Bis ${onTrackMaxDeficit} ECTS Rückstand im Plan, mehr als ${onTrackMaxDeficit} und weniger als ${criticalMinDeficit} knapp, ab ${criticalMinDeficit} kritisch`,
    );
  });

  it("texts that spell out a number use the number of the constant", () => {
    expect(summary("DR-7")).toContain(
      `höchstens ${word[FOUNDATION_RULE.maxOpenFoundation]} Prüfungsleistungen`,
    );
    expect(summary("DR-8")).toContain(
      `höchstens ${word[ATTEMPT_RULE.maxAttempts]}mal`,
    );
    const exhausted = structuredClone(academicFixture());
    for (let attempt = 1; attempt <= ATTEMPT_RULE.maxAttempts; attempt += 1)
      exhausted.exams.push({
        id: `e-bwl2-word-${attempt}`,
        moduleId: "m-bwl2",
        term: { season: "WS", year: 2025 },
        status: "failed",
        grade: 5,
        attempt,
      });
    expect(() => compareDecision(exhausted, "e-bwl2-ws26", DEMO_NOW)).toThrow(
      `bereits ${word[ATTEMPT_RULE.maxAttempts]} Prüfungsversuche`,
    );
    const capitalised = word[ATTEMPT_RULE.maxAttempts].replace(/^./, (first) =>
      first.toUpperCase(),
    );
    expect(projectPlan(exhausted).consequences[0]?.detail).toContain(
      `${capitalised} Prüfungsversuche sind genutzt`,
    );
  });

  it("DR-3: the displayed thresholds are the ones trafficLight uses", () => {
    const { onTrackMaxDeficit, criticalMinDeficit } = params("DR-3");
    if (
      typeof onTrackMaxDeficit !== "number" ||
      typeof criticalMinDeficit !== "number"
    )
      throw new Error("DR-3 parameters missing");
    expect(trafficLight(90 - onTrackMaxDeficit, 90)).toBe("onTrack");
    expect(trafficLight(90 - onTrackMaxDeficit - 1, 90)).toBe("tight");
    expect(trafficLight(90 - criticalMinDeficit + 1, 90)).toBe("tight");
    expect(trafficLight(90 - criticalMinDeficit, 90)).toBe("critical");
  });

  it("DR-7: the displayed maximum of open foundation exams is the one trafficLight uses", () => {
    const { maxOpenFoundation } = params("DR-7");
    if (typeof maxOpenFoundation !== "number")
      throw new Error("DR-7 parameter missing");
    expect(trafficLight(90, 90, 0, maxOpenFoundation)).toBe("onTrack");
    expect(trafficLight(90, 90, 0, maxOpenFoundation + 1)).toBe("critical");
  });

  it("DR-8: the displayed maximum of attempts is the one compareDecision enforces", () => {
    const { maxAttempts } = params("DR-8");
    if (typeof maxAttempts !== "number")
      throw new Error("DR-8 parameter missing");
    const state = academicFixture();
    // BWL 2: failed once (SS 2026), registered retake in WS 2026. Add earlier failed attempts.
    const failed = (attempt: number): ExamRecord => ({
      id: `e-bwl2-extra-${attempt}`,
      moduleId: "m-bwl2",
      term: { season: "WS", year: 2025 },
      status: "failed",
      grade: 5,
      attempt,
    });
    const lastAllowed = structuredClone(state);
    lastAllowed.exams.push(failed(maxAttempts - 1));
    expect(() =>
      compareDecision(lastAllowed, "e-bwl2-ws26", DEMO_NOW),
    ).not.toThrow();
    const exhausted = structuredClone(state);
    exhausted.exams.push(failed(maxAttempts));
    expect(() => compareDecision(exhausted, "e-bwl2-ws26", DEMO_NOW)).toThrow(
      RangeError,
    );
  });
});
