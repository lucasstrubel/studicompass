import { describe, expect, it } from "vitest";
import { academicFixture } from "@/test/academic-fixture";
import {
  earnedEcts,
  openFoundationModules,
  passedModuleRecords,
  usedAttempts,
} from "./progress";
import type { ExamRecord } from "./types";
import { gradeAverage } from "./grades";

describe("progress input edge cases", () => {
  it("handles an empty performance history without inventing a grade", () => {
    expect(earnedEcts([], [])).toBe(0);
    expect(gradeAverage([], [])).toBeNull();
    expect(openFoundationModules([], [])).toEqual([]);
  });
  it("counts a passed module once and excludes failed or missing grades", () => {
    const { modules, exams } = academicFixture();
    const successful = exams.find((exam) => exam.id === "e-ei-ws25");
    if (!successful) throw new Error("Missing exam");
    expect(
      earnedEcts(modules, [...exams, { ...successful, id: "duplicate" }]),
    ).toBe(45);
    expect(earnedEcts(modules, [{ ...successful, grade: undefined }])).toBe(0);
    expect(
      earnedEcts(modules, [{ ...successful, grade: 2, status: "failed" }]),
    ).toBe(0);
    expect(gradeAverage([modules[0]], [{ ...successful, grade: 2.4 }])).toBe(
      2.4,
    );
    expect(gradeAverage([modules[0]], [{ ...successful, grade: 2.46 }])).toBe(
      2.4,
    );
  });
});

/** Added after the first Stryker run (docs/testkonzept.md, section 11): executed, but not checked before. */
describe("attempts and passing records (DR-1, DR-5, DR-8)", () => {
  const record = (
    id: string,
    term: ExamRecord["term"],
    status: ExamRecord["status"],
    grade?: number,
    attempt?: number,
  ): ExamRecord => ({ id, moduleId: "m-x", term, status, grade, attempt });
  const ws25 = { season: "WS", year: 2025 } as const;
  const ss26 = { season: "SS", year: 2026 } as const;

  it("a passed exam is an attempt, like a failed one (DR-8)", () => {
    const exams = [
      record("fail-1", ws25, "failed", 5, 1),
      record("pass-2", ss26, "passed", 3.0, 2),
    ];
    expect(usedAttempts(exams, "m-x")).toBe(2);
    expect(usedAttempts([record("pass", ws25, "passed", 2.0)], "m-x")).toBe(1);
  });

  it("registrations and withdrawals use no attempt (DR-5)", () => {
    const exams = [
      record("withdrawn", ws25, "withdrawn"),
      record("registered", ss26, "registered", undefined, 1),
    ];
    expect(usedAttempts(exams, "m-x")).toBe(0);
  });

  it("of two passing records of one module, the earliest counts, in either order (DR-1)", () => {
    const earlier = record("earlier", ws25, "passed", 2.0);
    const later = record("later", ss26, "passed", 1.3);
    expect(passedModuleRecords([later, earlier]).get("m-x")).toBe(earlier);
    expect(passedModuleRecords([earlier, later]).get("m-x")).toBe(earlier);
  });
});
