import { describe, expect, it } from "vitest";
import { rules } from "@/data/rules";
import { academicFixture } from "@/test/academic-fixture";
import { compareDecision } from "./decision";
import { trafficLight } from "./rules";
import type { ExamRecord } from "./types";

/**
 * Equivalence classes and boundary values of the traffic light (DR-3, DR-7), derived from the rule texts,
 * not from the code (docs/testkonzept.md, section „Testentwurf“; exercise Qualität I). The class names
 * (g1, u1 …) refer to the table in docs/uebungen/qualitaet.md.
 */
describe("trafficLight: equivalence classes and boundaries (DR-3, DR-7)", () => {
  const target = 90;
  const withDeficit = (deficit: number) =>
    trafficLight(target - deficit, target);

  it.each([
    // g1 ahead of plan (negative deficit): on track, also far ahead
    [-30, "onTrack"],
    [-1, "onTrack"],
    // g2 0 to 6 ECTS behind: on track; boundaries 0 and 6
    [0, "onTrack"],
    [6, "onTrack"],
    // g3 7 to 23 behind: tight; boundaries 7 and 23
    [7, "tight"],
    [23, "tight"],
    // g4 from 24 behind: critical; boundary 24 and a large value
    [24, "critical"],
    [210, "critical"],
  ] as const)("deficit %i ECTS → %s", (deficit, expected) => {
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

  it.todo(
    "u1: invalid input (NaN, negative ECTS) – behaviour not specified; decision open (docs/uebungen/qualitaet.md, T-3)",
  );
});

describe("rule parameters match the calculation (finding A-1)", () => {
  const params = (id: string) => {
    const rule = rules.find((entry) => entry.id === id);
    if (!rule) throw new Error(`Rule ${id} missing`);
    return rule.params;
  };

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
    expect(() => compareDecision(lastAllowed, "e-bwl2-ws26")).not.toThrow();
    const exhausted = structuredClone(state);
    exhausted.exams.push(failed(maxAttempts));
    expect(() => compareDecision(exhausted, "e-bwl2-ws26")).toThrow(RangeError);
  });
});
