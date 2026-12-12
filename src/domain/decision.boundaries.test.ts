import { describe, expect, it } from "vitest";
import { academicFixture } from "@/test/academic-fixture";
import { compareDecision } from "./decision";
import type { AcademicState, ExamRecord } from "./types";

/**
 * compareDecision checks its input: equivalence classes of the exam (exercise Qualität I, „a function
 * from your project that checks its input“). Class names refer to docs/uebungen/qualitaet.md.
 * Valid: g1 first attempt with withdrawal deadline, g2 retake without deadline, g3 last attempt.
 * Invalid: u1 unknown exam, u2 not registered, u3 other term, u4 attempts exhausted, u5 module missing.
 */
function withExams(
  state: AcademicState,
  ...extra: ExamRecord[]
): AcademicState {
  const copy = structuredClone(state);
  copy.exams.push(...extra);
  return copy;
}

const failedBwl2 = (attempt: number): ExamRecord => ({
  id: `e-bwl2-failed-${attempt}`,
  moduleId: "m-bwl2",
  term: { season: "WS", year: 2025 },
  status: "failed",
  grade: 5,
  attempt,
});

describe("compareDecision: valid classes", () => {
  it("g1: a first attempt with a running withdrawal deadline offers three options", () => {
    const outcomes = compareDecision(academicFixture(), "e-pr2-ws26");
    expect(outcomes.map((outcome) => outcome.option)).toEqual([
      "attendPass",
      "attendFail",
      "withdraw",
    ]);
    const withdraw = outcomes.find((outcome) => outcome.option === "withdraw");
    expect(withdraw?.attemptsUsed).toBe(0);
    expect(withdraw?.consequences.map((item) => item.id)).toContain(
      "attempt-unchanged",
    );
  });

  it("g2: a retake without deadline (DR-15) offers no withdrawal; failing uses the second attempt as info", () => {
    const outcomes = compareDecision(academicFixture(), "e-bwl2-ws26");
    expect(outcomes.map((outcome) => outcome.option)).toEqual([
      "attendPass",
      "attendFail",
    ]);
    const fail = outcomes.find((outcome) => outcome.option === "attendFail");
    expect(fail?.attemptsUsed).toBe(2);
    expect(
      fail?.consequences.find((item) => item.id === "attempt-used")?.severity,
    ).toBe("info");
    expect(fail?.nextAttemptTerm).toBeDefined();
  });

  it("g3 (boundary): two attempts used → the third is the last; failing it is critical and offers no further attempt", () => {
    const state = withExams(academicFixture(), failedBwl2(2));
    const fail = compareDecision(state, "e-bwl2-ws26").find(
      (outcome) => outcome.option === "attendFail",
    );
    expect(fail?.attemptsUsed).toBe(3);
    expect(
      fail?.consequences.find((item) => item.id === "attempt-used")?.severity,
    ).toBe("critical");
    expect(fail?.nextAttemptTerm).toBeUndefined();
  });
});

describe("compareDecision: invalid classes are rejected with a German message", () => {
  it("u1: unknown exam", () => {
    expect(() => compareDecision(academicFixture(), "e-unknown")).toThrow(
      "Die Prüfung ist in diesem Semester nicht angemeldet.",
    );
  });

  it.each([
    ["passed", "e-ei-ws25"],
    ["withdrawn", "e-pr2-ss26"],
    ["failed", "e-bwl2-ss26"],
  ])("u2: exam with status %s", (_status, examId) => {
    expect(() => compareDecision(academicFixture(), examId)).toThrow(
      RangeError,
    );
  });

  it("u3: registered exam of another term", () => {
    const state = academicFixture();
    const exam = state.exams.find((entry) => entry.id === "e-dm-ws26");
    if (!exam) throw new Error("Fixture exam missing");
    exam.term = { season: "SS", year: 2027 };
    expect(() => compareDecision(state, "e-dm-ws26")).toThrow(RangeError);
  });

  it("u4 (boundary): three attempts used", () => {
    const state = withExams(academicFixture(), failedBwl2(3));
    expect(() => compareDecision(state, "e-bwl2-ws26")).toThrow(
      "Es sind bereits drei Prüfungsversuche genutzt.",
    );
  });

  it("u5: the exam's module is missing from the state", () => {
    const state = academicFixture();
    state.modules = state.modules.filter((module) => module.id !== "m-pr2");
    expect(() => compareDecision(state, "e-pr2-ws26")).toThrow(RangeError);
  });
});
