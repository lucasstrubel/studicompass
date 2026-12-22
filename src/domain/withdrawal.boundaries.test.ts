import { describe, expect, it } from "vitest";
import { DEMO_NOW } from "@/config/demo";
import { academicFixture } from "@/test/academic-fixture";
import { compareDecision } from "./decision";
import type { ExamStatus } from "./types";
import { canWithdraw } from "./withdrawal";

/** Boundary values of the withdrawal deadline from StuPO § 7 Abs. 2 (DR-5): open up to and including the deadline. */
const offset = (minutes: number) =>
  new Date(DEMO_NOW.getTime() + minutes * 60_000).toISOString();

describe("canWithdraw: boundaries of the deadline", () => {
  it.each([
    ["one minute after now", offset(1), true],
    ["exactly now (still open)", offset(0), true],
    ["one minute before now (expired)", offset(-1), false],
    ["missing (DR-15)", undefined, false],
    ["not a date", "Ende Januar", false],
  ])("deadline %s → %s", (_label, withdrawalDeadline, expected) => {
    expect(
      canWithdraw({ status: "registered", withdrawalDeadline }, DEMO_NOW),
    ).toBe(expected);
  });

  it.each<ExamStatus>(["passed", "failed", "withdrawn"])(
    "status %s → not possible, even before the deadline",
    (status) => {
      expect(
        canWithdraw({ status, withdrawalDeadline: offset(60) }, DEMO_NOW),
      ).toBe(false);
    },
  );
});

describe("compareDecision offers withdrawing only while the deadline is open", () => {
  it.each([
    ["exactly now", 0, ["attendPass", "attendFail", "withdraw"]],
    ["one minute before now", -1, ["attendPass", "attendFail"]],
  ])("deadline %s", (_label, minutes, expected) => {
    const state = structuredClone(academicFixture());
    const exam = state.exams.find((entry) => entry.id === "e-pr2-ws26");
    if (!exam) throw new Error("Fixture exam missing");
    exam.withdrawalDeadline = offset(minutes);
    const options = compareDecision(state, exam.id, DEMO_NOW).map(
      (outcome) => outcome.option,
    );
    expect(options).toEqual(expected);
  });
});
