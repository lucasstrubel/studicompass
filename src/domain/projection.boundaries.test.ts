import { describe, expect, it } from "vitest";
import { academicFixture } from "@/test/academic-fixture";
import { projectPlan } from "./projection";
import type { AcademicState, PlanOverride, Term } from "./types";

/**
 * projectPlan checks the overrides it gets (moves in the Studienverlauf, simulated outcomes). Equivalence
 * classes from DR-4 (a module only in a term that offers it, not before its place in the curriculum) and from
 * the plan itself (a passed module stays where it is). Added after the first Stryker run (docs/testkonzept.md,
 * section 11): the classes were covered, but a mutant that accepted a move before the curriculum slot survived.
 * The class table is in docs/testkonzept.md, section 5.3.
 */
const notMovable = "Das Modul kann nicht verschoben werden.";
const tooEarly =
  "Das Modul wird in diesem Semester nicht angeboten oder der Termin liegt zu früh.";

// Allgemeiner Wahlpflichtbereich 3: semester 7, offered every term; Niklas started in WS 2025/26.
const moveElective = (season: "WS" | "SS", year: number): PlanOverride[] => [
  { moduleId: "m-wpa3", action: "move", term: { season, year } },
];

const lights = (plan: ReturnType<typeof projectPlan>) =>
  plan.terms.map(
    (term) => `${term.term.season} ${term.term.year}: ${term.trafficLight}`,
  );

/** Betriebswirtschaftslehre 2 on its last attempt: two attempts used, the registration is the third (DR-8). */
function lastAttemptOfBwl2(): AcademicState {
  const state = academicFixture();
  for (const exam of state.exams)
    if (exam.moduleId === "m-bwl2")
      exam.attempt = exam.status === "registered" ? 3 : 2;
  return state;
}

/** Three failed attempts of Betriebswirtschaftslehre 2: the prognosis is blocked (DR-8). */
function exhaustedBwl2(): AcademicState {
  const state = academicFixture();
  for (let attempt = 1; attempt <= 3; attempt += 1)
    state.exams.push({
      id: `e-bwl2-failed-${attempt}`,
      moduleId: "m-bwl2",
      term: { season: "WS", year: 2025 },
      status: "failed",
      grade: 5,
      attempt,
    });
  return state;
}

describe("projectPlan: valid moves", () => {
  it("g1 (boundary): a move to the module's own slot in the curriculum is valid and changes nothing", () => {
    const plan = projectPlan(academicFixture(), moveElective("WS", 2028));
    expect(plan.status).toBe("projected");
    expect(plan.consequences).toEqual([]);
  });

  it("g2: a move to a later term offered by the module is valid", () => {
    expect(
      projectPlan(academicFixture(), moveElective("SS", 2029)).graduationTerm,
    ).toEqual({ season: "SS", year: 2029 });
  });
});

describe("projectPlan: invalid overrides are rejected (ADR 0008)", () => {
  it("u1 (boundary): one term before the curriculum slot", () => {
    expect(() =>
      projectPlan(academicFixture(), moveElective("SS", 2028)),
    ).toThrow(new RangeError(tooEarly));
  });

  it("u2: the current term", () => {
    expect(() =>
      projectPlan(academicFixture(), moveElective("WS", 2026)),
    ).toThrow(new RangeError(tooEarly));
  });

  it("u3: a term that does not offer the module (Betriebswirtschaftslehre 2 only in summer)", () => {
    expect(() =>
      projectPlan(academicFixture(), [
        {
          moduleId: "m-bwl2",
          action: "move",
          term: { season: "WS", year: 2027 },
        },
      ]),
    ).toThrow(new RangeError(tooEarly));
  });

  it.each([
    ["an unknown module", [{ moduleId: "missing", action: "withdraw" }]],
    ["a passed module", [{ moduleId: "m-ei", action: "withdraw" }]],
    [
      "two overrides for one module",
      [
        { moduleId: "m-pr2", action: "withdraw" },
        { moduleId: "m-pr2", action: "fail" },
      ],
    ],
  ] as [string, PlanOverride[]][])("u4: %s", (_label, overrides) => {
    expect(() => projectPlan(academicFixture(), overrides)).toThrow(
      new RangeError(notMovable),
    );
  });

  it("u5: a curriculum without internship cannot be projected (DR-6 needs it)", () => {
    const state = academicFixture();
    state.modules = state.modules.filter(
      (module) => module.isMilestone !== "internship",
    );
    expect(() => projectPlan(state)).toThrow(
      new RangeError("Der Studienverlaufsplan braucht ein Praxissemester."),
    );
  });

  it("u6: a move is checked even when another module already blocks the prognosis (DR-8)", () => {
    expect(() =>
      projectPlan(exhaustedBwl2(), moveElective("SS", 2028)),
    ).toThrow(new RangeError(tooEarly));
  });
});

/**
 * The StuPO applies to every bachelor programme; UIB is one curriculum. Two classes of curricula that the
 * fixture of Niklas does not contain: one without a project (DR-11 does not apply) and one whose project
 * runs only in winter (the text of DR-11 names the season).
 */
describe("projectPlan: curricula other than UIB", () => {
  it("without a project: no project term and no project shift; internship and graduation stay as planned", () => {
    const state = academicFixture();
    state.modules = state.modules.filter(
      (module) => module.isMilestone !== "project",
    );
    const plan = projectPlan(state);
    expect(plan.status).toBe("projected");
    expect(plan.projectTerm).toBeNull();
    expect(plan.projectShift).toBeNull();
    expect(plan.internshipTerm).toEqual({ season: "WS", year: 2027 });
    expect(plan.internshipShift).toBe(0);
    expect(plan.graduationTerm).toEqual({ season: "WS", year: 2028 });
    expect(
      plan.consequences.filter((item) => item.severity === "critical"),
    ).toEqual([]);
  });

  describe("a project offered only in winter (semester 4 of the curriculum is a summer)", () => {
    const winterProject = () => {
      const state = academicFixture();
      const project = state.modules.find((module) => module.id === "m-up");
      if (!project) throw new Error("Fixture module missing");
      project.offering = "WS";
      return projectPlan(state);
    };

    it("DR-11: the project moves to the next winter and the text names the winter semester", () => {
      const plan = winterProject();
      expect(plan.projectTerm).toEqual({ season: "WS", year: 2027 });
      expect(plan.projectShift).toBe(1);
      expect(
        plan.consequences.find((item) => item.id === "milestone-m-up"),
      ).toEqual({
        id: "milestone-m-up",
        severity: "critical",
        title: "Unternehmensinformatikprojekt verschiebt sich",
        detail:
          "WS 2027/28 statt SS 2027: Es setzt die abgeschlossene Bachelorvorprüfung voraus und läuft nur im Wintersemester.",
        ruleId: "DR-11",
      });
    });

    it("DR-3: a shifted project makes the current and later semesters critical even when the graduation stays", () => {
      const plan = winterProject();
      expect(plan.graduationTerm).toEqual({ season: "WS", year: 2028 });
      expect(lights(plan)).toEqual([
        "WS 2025: onTrack",
        "SS 2026: tight",
        "WS 2026: critical",
        "SS 2027: critical",
        "WS 2027: critical",
        "SS 2028: critical",
        "WS 2028: critical",
      ]);
    });
  });
});

describe("projectPlan: what a plan records", () => {
  it("a normal plan is projected and blocks no module", () => {
    const plan = projectPlan(academicFixture());
    expect(plan.status).toBe("projected");
    expect(plan.blockedModuleIds).toEqual([]);
  });

  it("passed modules keep their term and count as passed; a withdrawn module is planned anew, not passed", () => {
    const plan = projectPlan(academicFixture(), [
      { moduleId: "m-pr2", action: "withdraw" },
    ]);
    expect(plan.modules.find((entry) => entry.moduleId === "m-ei")).toEqual({
      moduleId: "m-ei",
      term: { season: "WS", year: 2025 },
      passed: true,
    });
    expect(plan.modules.find((entry) => entry.moduleId === "m-pr2")).toEqual({
      moduleId: "m-pr2",
      term: { season: "SS", year: 2027 },
      passed: false,
    });
  });

  it("DR-8: failing one module uses no attempt of another (Betriebswirtschaftslehre 2 on its last attempt)", () => {
    const state: AcademicState = academicFixture();
    state.exams.push({
      id: "e-bwl2-failed-2",
      moduleId: "m-bwl2",
      term: { season: "WS", year: 2025 },
      status: "failed",
      grade: 5,
      attempt: 2,
    });
    const plan = projectPlan(state, [{ moduleId: "m-pr2", action: "fail" }]);
    expect(plan.status).toBe("projected");
    expect(plan.blockedModuleIds).toEqual([]);
  });

  it("a student in semester 6 keeps the passed project and internship in their terms; nothing shifts", () => {
    // Niklas three terms on: every module of semesters 1 to 5 passed in its place in the curriculum, which
    // the UIB curriculum offers in that season.
    const semesters: Term[] = [
      { season: "WS", year: 2025 },
      { season: "SS", year: 2026 },
      { season: "WS", year: 2026 },
      { season: "SS", year: 2027 },
      { season: "WS", year: 2027 },
    ];
    const state = academicFixture();
    state.currentTerm = { season: "SS", year: 2028 };
    const passed = new Set(
      state.exams
        .filter((exam) => exam.status === "passed")
        .map((exam) => exam.moduleId),
    );
    state.exams = state.exams.filter((exam) => exam.status !== "registered");
    for (const module of state.modules)
      if (module.plannedSemester <= 5 && !passed.has(module.id))
        state.exams.push({
          id: `e-${module.id}-passed`,
          moduleId: module.id,
          term: semesters[module.plannedSemester - 1],
          status: "passed",
          grade: 2,
          attempt: 1,
        });
    const plan = projectPlan(state);
    expect(plan.projectTerm).toEqual({ season: "SS", year: 2027 });
    expect(plan.projectShift).toBe(0);
    expect(plan.internshipTerm).toEqual({ season: "WS", year: 2027 });
    expect(plan.internshipShift).toBe(0);
    expect(plan.graduationTerm).toEqual({ season: "WS", year: 2028 });
    expect(
      plan.consequences.filter((item) => item.severity === "critical"),
    ).toEqual([]);
  });

  it.each([
    ["m-up", "projectTerm", "projectShift"],
    ["m-ps", "internshipTerm", "internshipShift"],
  ] as const)(
    "%s passed ahead of the curriculum stays in its term, although the foundation phase is still open",
    (moduleId, term, shift) => {
      const state = academicFixture();
      const early: Term = { season: "SS", year: 2026 };
      state.exams.push({
        id: `e-${moduleId}-early`,
        moduleId,
        term: early,
        status: "passed",
        grade: 2,
        attempt: 1,
      });
      const plan = projectPlan(state);
      expect(plan[term]).toEqual(early);
      expect(plan[shift]).toBe(0);
    },
  );

  it("DR-8 (boundary): the last attempt blocks nothing until it is used; moving it uses none", () => {
    expect(projectPlan(lastAttemptOfBwl2()).status).toBe("projected");
    expect(
      projectPlan(lastAttemptOfBwl2(), [
        {
          moduleId: "m-bwl2",
          action: "move",
          term: { season: "SS", year: 2027 },
        },
      ]).status,
    ).toBe("projected");
    expect(
      projectPlan(lastAttemptOfBwl2(), [{ moduleId: "m-bwl2", action: "fail" }])
        .blockedModuleIds,
    ).toEqual(["m-bwl2"]);
  });

  it("DR-8: a blocked plan lists only what is certain: passed modules in their term and the registrations that stay", () => {
    const state = lastAttemptOfBwl2();
    const withdrawn = state.exams.find((exam) => exam.id === "e-pr2-ws26");
    if (!withdrawn) throw new Error("Fixture exam missing");
    withdrawn.status = "withdrawn";
    // Blocked: Betriebswirtschaftslehre 2 (third attempt failed). Not listed: Programmierung 2 (withdrawn in
    // the store) and Wirtschaftsinformatik 3 (withdrawn in the Folgen-Check).
    const plan = projectPlan(state, [
      { moduleId: "m-bwl2", action: "fail" },
      { moduleId: "m-wi3", action: "withdraw" },
    ]);
    const passed = (moduleId: string, season: "WS" | "SS", year: number) => ({
      moduleId,
      term: { season, year },
      passed: true,
    });
    const registered = (moduleId: string) => ({
      moduleId,
      term: { season: "WS", year: 2026 },
      passed: false,
    });
    expect(plan.status).toBe("blocked");
    expect(plan.blockedModuleIds).toEqual(["m-bwl2"]);
    expect(plan.modules).toEqual([
      passed("m-ei", "WS", 2025),
      passed("m-pr1", "WS", 2025),
      passed("m-ma1", "WS", 2025),
      passed("m-wi1", "WS", 2025),
      passed("m-bwl1", "WS", 2025),
      passed("m-se1", "SS", 2026),
      passed("m-ma2", "SS", 2026),
      passed("m-wi2", "SS", 2026),
      registered("m-dm"),
      registered("m-web"),
    ]);
    // 45 ECTS passed plus Datenmanagement and Web-Programmierung; open: Programmierung 2 and BWL 2.
    expect(plan.ectsEndOfTerm).toBe(55);
    expect(plan.openFoundationAfterTerm).toBe(2);
  });
});

describe("projectPlan: where an open module is planned (DR-4, DR-15)", () => {
  it("an exam withdrawn in the current term (the store's simulated withdrawal) plans the module like a withdraw override", () => {
    const state = academicFixture();
    const exam = state.exams.find((entry) => entry.id === "e-pr2-ws26");
    if (!exam) throw new Error("Fixture exam missing");
    exam.status = "withdrawn";
    const fromStatus = projectPlan(state);
    const fromOverride = projectPlan(academicFixture(), [
      { moduleId: "m-pr2", action: "withdraw" },
    ]);
    expect(
      fromStatus.modules.find((entry) => entry.moduleId === "m-pr2"),
    ).toEqual({
      moduleId: "m-pr2",
      term: { season: "SS", year: 2027 },
      passed: false,
    });
    expect(fromStatus.projectTerm).toEqual({ season: "SS", year: 2028 });
    expect(lights(fromStatus)).toEqual(lights(fromOverride));
  });

  it("a shifted milestone makes the current and later semesters critical, never the past ones (DR-3)", () => {
    const plan = projectPlan(academicFixture(), [
      { moduleId: "m-pr2", action: "withdraw" },
    ]);
    expect(lights(plan)).toEqual([
      "WS 2025: onTrack",
      "SS 2026: tight",
      "WS 2026: critical",
      "SS 2027: critical",
      "WS 2027: critical",
      "SS 2028: critical",
      "WS 2028: critical",
      "SS 2029: critical",
    ]);
  });

  it("DR-4: a withdrawn exam of a module offered once a year is planned at the next offering, not in the next term", () => {
    const state = academicFixture();
    const module = state.modules.find((entry) => entry.id === "m-wi3");
    const exam = state.exams.find((entry) => entry.id === "e-wi3-ws26");
    if (!module || !exam) throw new Error("Fixture data missing");
    module.offering = "WS";
    exam.status = "withdrawn";
    expect(
      projectPlan(state).modules.find((entry) => entry.moduleId === "m-wi3"),
    ).toEqual({
      moduleId: "m-wi3",
      term: { season: "WS", year: 2027 },
      passed: false,
    });
  });

  it("a passed elective of semester 7 stays in its term when the milestones shift", () => {
    const state = academicFixture();
    state.exams.push({
      id: "e-wpa3-ss26",
      moduleId: "m-wpa3",
      term: { season: "SS", year: 2026 },
      status: "passed",
      grade: 2,
      attempt: 1,
    });
    const plan = projectPlan(state, [
      { moduleId: "m-pr2", action: "withdraw" },
    ]);
    expect(plan.projectTerm).toEqual({ season: "SS", year: 2028 });
    expect(plan.modules.find((entry) => entry.moduleId === "m-wpa3")).toEqual({
      moduleId: "m-wpa3",
      term: { season: "SS", year: 2026 },
      passed: true,
    });
  });

  it("DR-3: a later graduation alone (elective moved, DR-4) also makes the current semester critical, not the past ones", () => {
    expect(
      lights(projectPlan(academicFixture(), moveElective("WS", 2029))),
    ).toEqual([
      "WS 2025: onTrack",
      "SS 2026: tight",
      "WS 2026: critical",
      "SS 2027: critical",
      "WS 2027: critical",
      "SS 2028: critical",
      "WS 2028: critical",
      "SS 2029: critical",
      "WS 2029: critical",
    ]);
  });

  it("DR-7: open foundation exams count for the light of the current semester only, not for past ones", () => {
    const state = academicFixture();
    const reopened = ["m-ma2", "m-wi2", "m-se1", "m-bwl1"];
    state.exams = state.exams.filter(
      (exam) => !(reopened.includes(exam.moduleId) && exam.status === "passed"),
    );
    const plan = projectPlan(state);
    expect(plan.openFoundationAfterTerm).toBe(4);
    // WS 2025/26: 25 of 30 ECTS, in the plan by DR-3, although four foundation exams are open today.
    expect(lights(plan).slice(0, 3)).toEqual([
      "WS 2025: onTrack",
      "SS 2026: critical",
      "WS 2026: critical",
    ]);
  });

  it("DR-15: a failed winter-only module without a registration returns in the next exam period, not at the next winter", () => {
    const state = academicFixture();
    const exam = state.exams.find((entry) => entry.moduleId === "m-wi1");
    if (!exam) throw new Error("Fixture exam missing");
    exam.status = "failed";
    exam.grade = 5;
    expect(
      projectPlan(state).modules.find((entry) => entry.moduleId === "m-wi1"),
    ).toEqual({
      moduleId: "m-wi1",
      term: { season: "SS", year: 2027 },
      passed: false,
    });
  });
});
