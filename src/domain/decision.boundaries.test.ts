import { describe, expect, it } from "vitest";
import { DEMO_NOW } from "@/config/demo";
import { academicFixture } from "@/test/academic-fixture";
import { compareDecision, hasSpecialRuleImpact } from "./decision";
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
    const outcomes = compareDecision(academicFixture(), "e-pr2-ws26", DEMO_NOW);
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
    const outcomes = compareDecision(
      academicFixture(),
      "e-bwl2-ws26",
      DEMO_NOW,
    );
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
    const fail = compareDecision(state, "e-bwl2-ws26", DEMO_NOW).find(
      (outcome) => outcome.option === "attendFail",
    );
    expect(fail?.attemptsUsed).toBe(3);
    expect(
      fail?.consequences.find((item) => item.id === "attempt-used")?.severity,
    ).toBe("critical");
    expect(fail?.nextAttemptTerm).toBeUndefined();
  });
});

/**
 * What each option says about attempts and the next attempt, from the rules rather than the code. Added after
 * the first Stryker run (docs/testkonzept.md, section 11): these statements were executed but not checked.
 */
describe("compareDecision: attempts and next attempt per option (DR-4, DR-5, DR-8, DR-15)", () => {
  const outcome = (
    outcomes: ReturnType<typeof compareDecision>,
    option: string,
  ) => {
    const found = outcomes.find((entry) => entry.option === option);
    if (!found) throw new Error(`Option ${option} missing`);
    return found;
  };

  it("passing uses the attempt and ends the module: no next attempt (DR-8)", () => {
    const pass = outcome(
      compareDecision(academicFixture(), "e-pr2-ws26", DEMO_NOW),
      "attendPass",
    );
    expect(pass.attemptsUsed).toBe(1);
    expect(pass.nextAttemptTerm).toBeUndefined();
  });

  it("failing counts the attempt and says how many of three are used (DR-8)", () => {
    const fail = outcome(
      compareDecision(academicFixture(), "e-pr2-ws26", DEMO_NOW),
      "attendFail",
    );
    expect(fail.consequences).toContainEqual({
      id: "attempt-used",
      severity: "info",
      title: "Prüfungsversuch zählt",
      detail: "1 von 3 Versuchen genutzt.",
      ruleId: "DR-8",
    });
  });

  it("withdrawing uses no attempt and says so (DR-5)", () => {
    const withdraw = outcome(
      compareDecision(academicFixture(), "e-pr2-ws26", DEMO_NOW),
      "withdraw",
    );
    expect(withdraw.consequences).toContainEqual({
      id: "attempt-unchanged",
      severity: "info",
      title: "Kein Prüfungsversuch verbraucht",
      detail:
        "0 von 3 Versuchen genutzt. Eine Abmeldung zählt nicht als Versuch.",
      ruleId: "DR-5",
    });
  });

  it("after failing, the retake is in the following exam period (DR-15); after withdrawing, at the next offering (DR-4)", () => {
    // Wirtschaftsinformatik 3 as a winter-only module: the two rules then give different terms.
    const state = academicFixture();
    const module = state.modules.find((entry) => entry.id === "m-wi3");
    if (!module) throw new Error("Fixture module missing");
    module.offering = "WS";
    const outcomes = compareDecision(state, "e-wi3-ws26", DEMO_NOW);

    const fail = outcome(outcomes, "attendFail");
    expect(fail.nextAttemptTerm).toEqual({ season: "SS", year: 2027 });
    expect(
      fail.consequences.find((item) => item.id === "offering-m-wi3")?.detail,
    ).toBe("SS 2027; Angebot: nur Wintersemester.");

    const withdraw = outcome(outcomes, "withdraw");
    expect(withdraw.nextAttemptTerm).toEqual({ season: "WS", year: 2027 });
    expect(
      withdraw.consequences.find((item) => item.id === "offering-m-wi3")
        ?.detail,
    ).toBe("WS 2027/28; Angebot: nur Wintersemester.");
  });
});

describe("hasSpecialRuleImpact: when the overview raises a decision", () => {
  const withdrawOf = (examId: string) => {
    const found = compareDecision(academicFixture(), examId, DEMO_NOW).find(
      (entry) => entry.option === "withdraw",
    );
    if (!found) throw new Error("Withdraw option missing");
    return found;
  };

  it("raises a withdrawal that delays a milestone (Programmierung 2)", () => {
    expect(hasSpecialRuleImpact([withdrawOf("e-pr2-ws26")])).toBe(true);
  });

  it("does not raise a withdrawal with only hints (Datenmanagement)", () => {
    expect(hasSpecialRuleImpact([withdrawOf("e-dm-ws26")])).toBe(false);
  });

  it("raises a withdrawal that leaves the plan blocked, even without a critical consequence", () => {
    const blocked = {
      ...withdrawOf("e-dm-ws26"),
      status: "blocked" as const,
      consequences: [],
    };
    expect(hasSpecialRuleImpact([blocked])).toBe(true);
  });

  it("ignores the other options and an empty list", () => {
    const outcomes = compareDecision(
      academicFixture(),
      "e-pr2-ws26",
      DEMO_NOW,
    ).filter((entry) => entry.option !== "withdraw");
    expect(hasSpecialRuleImpact(outcomes)).toBe(false);
    expect(hasSpecialRuleImpact([])).toBe(false);
  });
});

describe("compareDecision: invalid classes are rejected with a German message (ADR 0008)", () => {
  it("u1: unknown exam", () => {
    expect(() =>
      compareDecision(academicFixture(), "e-unknown", DEMO_NOW),
    ).toThrow("Die Prüfung ist in diesem Semester nicht angemeldet.");
  });

  it.each([
    ["passed", "e-ei-ws25"],
    ["withdrawn", "e-pr2-ss26"],
    ["failed", "e-bwl2-ss26"],
  ])("u2: exam with status %s", (_status, examId) => {
    expect(() => compareDecision(academicFixture(), examId, DEMO_NOW)).toThrow(
      RangeError,
    );
  });

  it("u2 (current term): an exam of this term that is already withdrawn, e.g. after a simulated withdrawal", () => {
    const state = academicFixture();
    const exam = state.exams.find((entry) => entry.id === "e-pr2-ws26");
    if (!exam) throw new Error("Fixture exam missing");
    exam.status = "withdrawn";
    expect(() => compareDecision(state, "e-pr2-ws26", DEMO_NOW)).toThrow(
      "Die Prüfung ist in diesem Semester nicht angemeldet.",
    );
  });

  it("u3: registered exam of another term", () => {
    const state = academicFixture();
    const exam = state.exams.find((entry) => entry.id === "e-dm-ws26");
    if (!exam) throw new Error("Fixture exam missing");
    exam.term = { season: "SS", year: 2027 };
    expect(() => compareDecision(state, "e-dm-ws26", DEMO_NOW)).toThrow(
      RangeError,
    );
  });

  it("u4 (boundary): three attempts used", () => {
    const state = withExams(academicFixture(), failedBwl2(3));
    expect(() => compareDecision(state, "e-bwl2-ws26", DEMO_NOW)).toThrow(
      "Es sind bereits drei Prüfungsversuche genutzt.",
    );
  });

  it("u5: the exam's module is missing from the state (own message, finding T-5)", () => {
    const state = academicFixture();
    state.modules = state.modules.filter((module) => module.id !== "m-pr2");
    expect(() => compareDecision(state, "e-pr2-ws26", DEMO_NOW)).toThrow(
      new RangeError("Zu dieser Prüfung fehlt das Modul im Studienstand."),
    );
  });
});
