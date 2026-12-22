import { describe, expect, it } from "vitest";
import { DEMO_NOW } from "@/config/demo";
import { academicFixture } from "@/test/academic-fixture";
import { compareDecision } from "./decision";
import { projectPlan } from "./projection";
import type {
  AcademicState,
  Consequence,
  DecisionOption,
  PlanOverride,
} from "./types";

/**
 * What the Folgen-Check states, consequence by consequence: severity, rule, title and detail, in the order
 * shown. Expected values come from the hand-calculated scenarios of the concept (Szenario A: project SS 2028
 * instead of SS 2027, graduation SS 2029 instead of WS 2028/29, 65 instead of 75 ECTS) and from the rule texts
 * in src/data/rules.ts. Added after the first Stryker run (docs/testkonzept.md, section 11): these lines were
 * executed by other tests, but no domain test checked what they say.
 */

const consequencesOf = (examId: string, option: DecisionOption) => {
  const outcome = compareDecision(academicFixture(), examId, DEMO_NOW).find(
    (entry) => entry.option === option,
  );
  if (!outcome) throw new Error(`Option ${option} missing for ${examId}`);
  return outcome.consequences;
};

const projectShift: Consequence = {
  id: "milestone-m-up",
  severity: "critical",
  title: "Unternehmensinformatikprojekt verschiebt sich",
  detail:
    "SS 2028 statt SS 2027: Es setzt die abgeschlossene Bachelorvorprüfung voraus und läuft nur im Sommersemester.",
  ruleId: "DR-11",
};
const thesisShift: Consequence = {
  id: "milestone-m-ba",
  severity: "critical",
  title: "Bachelorarbeit verschiebt sich",
  detail: "SS 2029 statt WS 2028/29.",
  ruleId: "DR-12",
};
const graduationAfterProject: Consequence = {
  id: "graduation-shift",
  severity: "critical",
  title: "Abschluss verschiebt sich",
  detail: "Voraussichtlich SS 2029 statt WS 2028/29.",
  ruleId: "DR-11",
};
const attemptUnchanged: Consequence = {
  id: "attempt-unchanged",
  severity: "info",
  title: "Kein Prüfungsversuch verbraucht",
  detail: "0 von 3 Versuchen genutzt. Eine Abmeldung zählt nicht als Versuch.",
  ruleId: "DR-5",
};
const lostEcts = (now: number, lost: number): Consequence => ({
  id: "ects-difference",
  severity: "info",
  title: "Weniger ECTS am Semesterende",
  detail: `${now} statt 75 ECTS: ${lost} ECTS werden später erreicht.`,
  ruleId: "DR-1",
});
const load = (id: string, term: string, ects: number): Consequence => ({
  id,
  severity: "tight",
  title: `Hohe Belastung im ${term}`,
  detail: `${term}: ${ects} ECTS geplant, bei 15 Stunden Nebenjob pro Woche.`,
  ruleId: "DR-10",
});

describe("consequences of a decision (Folgen-Check)", () => {
  it("Szenario A: withdrawing from Programmierung 2 names project, thesis and graduation first, then ECTS, next date and attempts", () => {
    expect(consequencesOf("e-pr2-ws26", "withdraw")).toEqual([
      projectShift,
      thesisShift,
      graduationAfterProject,
      lostEcts(65, 10),
      {
        id: "offering-m-pr2",
        severity: "info",
        title: "Programmierung 2: nächster Termin",
        detail: "SS 2027; Angebot: jedes Semester.",
        ruleId: "DR-4",
      },
      attemptUnchanged,
    ]);
  });

  it("Szenario B: passing changes nothing compared with the plan, so nothing is listed", () => {
    expect(consequencesOf("e-pr2-ws26", "attendPass")).toEqual([]);
  });

  it("DR-15: failing the retake of Betriebswirtschaftslehre 2 names the summer-only offering and the second attempt", () => {
    expect(consequencesOf("e-bwl2-ws26", "attendFail")).toEqual([
      projectShift,
      thesisShift,
      graduationAfterProject,
      lostEcts(70, 5),
      {
        id: "offering-m-bwl2",
        severity: "info",
        title: "Betriebswirtschaftslehre 2: nächster Termin",
        detail: "SS 2027; Angebot: nur Sommersemester.",
        ruleId: "DR-4",
      },
      {
        id: "attempt-used",
        severity: "info",
        title: "Prüfungsversuch zählt",
        detail: "2 von 3 Versuchen genutzt.",
        ruleId: "DR-8",
      },
    ]);
  });

  it("Szenario D: withdrawing from Wirtschaftsinformatik 3 shifts no milestone; the heavier summer comes first", () => {
    expect(consequencesOf("e-wi3-ws26", "withdraw")).toEqual([
      load("load-SS-2027", "SS 2027", 45),
      lostEcts(70, 5),
      {
        id: "offering-m-wi3",
        severity: "info",
        title: "Wirtschaftsinformatik 3: nächster Termin",
        detail: "SS 2027; Angebot: jedes Semester.",
        ruleId: "DR-4",
      },
      attemptUnchanged,
    ]);
  });
});

describe("consequences of a plan (Studienverlauf)", () => {
  it("DR-10: the plan of Niklas flags exactly the two future semesters above 30 ECTS", () => {
    expect(projectPlan(academicFixture()).consequences).toEqual([
      load("load-SS-2027", "SS 2027", 40),
      load("load-WS-2027", "WS 2027/28", 35),
    ]);
  });

  it("DR-10: the current semester gets no load hint, even above 30 ECTS; its registrations are already made", () => {
    const state = academicFixture();
    state.exams.push({
      id: "e-bwl3-extra",
      moduleId: "m-bwl3",
      term: { season: "WS", year: 2026 },
      status: "registered",
      attempt: 1,
    });
    const plan = projectPlan(state);
    expect(
      plan.terms.find(
        (term) => term.term.season === "WS" && term.term.year === 2026,
      )?.ects,
    ).toBe(35);
    expect(plan.consequences.map((item) => item.id)).toEqual(["load-SS-2027"]);
  });

  it("DR-6: a later internship names its earliest term and both preconditions; the shifted project decides the graduation rule", () => {
    const plan = projectPlan(academicFixture(), [
      { moduleId: "m-pr2", action: "withdraw" },
      { moduleId: "m-dm", action: "move", term: { season: "WS", year: 2027 } },
    ]);
    expect(plan.consequences.slice(0, 4)).toEqual([
      {
        id: "internship-shift",
        severity: "critical",
        title: "Praxissemester verschiebt sich",
        detail:
          "Frühestens SS 2028 statt WS 2027/28: Vorher müssen die Bachelorvorprüfung abgeschlossen und 30 ECTS aus dem Hauptstudium erreicht sein.",
        ruleId: "DR-6",
      },
      projectShift,
      thesisShift,
      graduationAfterProject,
    ]);
    expect(plan.internshipTerm).toEqual({ season: "SS", year: 2028 });
    expect(plan.modules.find((entry) => entry.moduleId === "m-ps")).toEqual({
      moduleId: "m-ps",
      term: { season: "SS", year: 2028 },
      passed: false,
    });
  });

  it("DR-6 alone: the internship waits for 30 ECTS of the main phase without counting its own; the graduation follows DR-6", () => {
    // All main-phase modules of semesters 3 and 4 except the project are moved behind the internship. By SS 2028
    // only the project (25 ECTS) is done; the six modules moved to SS 2028 bring 55 ECTS before WS 2028/29.
    const move = (
      moduleId: string,
      season: "WS" | "SS",
      year: number,
    ): PlanOverride => ({ moduleId, action: "move", term: { season, year } });
    const plan = projectPlan(academicFixture(), [
      ...["m-se2", "m-dm", "m-web", "m-ma3", "m-wi3", "m-pwi"].map((id) =>
        move(id, "SS", 2028),
      ),
      move("m-bwl3", "WS", 2028),
    ]);
    expect(plan.projectTerm).toEqual({ season: "SS", year: 2027 });
    expect(plan.projectShift).toBe(0);
    expect(plan.internshipTerm).toEqual({ season: "WS", year: 2028 });
    expect(plan.internshipShift).toBe(2);
    expect(plan.consequences.slice(0, 3)).toEqual([
      {
        id: "internship-shift",
        severity: "critical",
        title: "Praxissemester verschiebt sich",
        detail:
          "Frühestens WS 2028/29 statt WS 2027/28: Vorher müssen die Bachelorvorprüfung abgeschlossen und 30 ECTS aus dem Hauptstudium erreicht sein.",
        ruleId: "DR-6",
      },
      {
        id: "milestone-m-ba",
        severity: "critical",
        title: "Bachelorarbeit verschiebt sich",
        detail: "WS 2029/30 statt WS 2028/29.",
        ruleId: "DR-12",
      },
      {
        id: "graduation-shift",
        severity: "critical",
        title: "Abschluss verschiebt sich",
        detail: "Voraussichtlich WS 2029/30 statt WS 2028/29.",
        ruleId: "DR-6",
      },
    ]);
  });

  it("DR-4: an elective moved by a year delays only the graduation", () => {
    const plan = projectPlan(academicFixture(), [
      {
        moduleId: "m-wpa3",
        action: "move",
        term: { season: "WS", year: 2029 },
      },
    ]);
    expect(plan.consequences).toEqual([
      {
        id: "graduation-shift",
        severity: "critical",
        title: "Abschluss verschiebt sich",
        detail: "Voraussichtlich WS 2029/30 statt WS 2028/29.",
        ruleId: "DR-4",
      },
      {
        id: "offering-m-wpa3",
        severity: "info",
        title: "Allgemeiner Wahlpflichtbereich 3: nächster Termin",
        detail: "WS 2029/30; Angebot: jedes Semester.",
        ruleId: "DR-4",
      },
    ]);
  });

  it("DR-8: exhausted attempts block the plan and point to the examination office", () => {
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
    expect(projectPlan(state).consequences).toEqual([
      {
        id: "attempts-exhausted-m-bwl2",
        severity: "critical",
        title: "Betriebswirtschaftslehre 2: Prüfungsversuche ausgeschöpft",
        detail:
          "Drei Prüfungsversuche sind genutzt. Ein weiterer regulärer Versuch ist nicht vorgesehen. Praxis- und Abschlusstermin sind offen; kläre das weitere Vorgehen mit der Zentralen Prüfungsverwaltung.",
        ruleId: "DR-8",
      },
    ]);
  });
});

/**
 * DR-7 (StuPO § 24 Abs. 1): main-phase exams only while at most three foundation exams are open. Boundary
 * values 2, 3 and 4 open exams; the passed foundation exams of the fixture are removed one by one.
 */
describe("DR-7: limit of open foundation exams", () => {
  const withoutPassed = (moduleIds: string[]): AcademicState => {
    const state = academicFixture();
    state.exams = state.exams.filter(
      (exam) =>
        !(moduleIds.includes(exam.moduleId) && exam.status === "passed"),
    );
    return state;
  };
  const limitOf = (moduleIds: string[]) => {
    const plan = projectPlan(withoutPassed(moduleIds));
    return {
      open: plan.openFoundationAfterTerm,
      limit: plan.consequences.find((item) => item.id === "foundation-limit"),
    };
  };

  it("2 open: below the limit, no hint", () => {
    expect(limitOf(["m-ma2", "m-wi2"])).toEqual({ open: 2, limit: undefined });
  });

  it("3 open (boundary): limit reached, still allowed", () => {
    expect(limitOf(["m-ma2", "m-wi2", "m-se1"])).toEqual({
      open: 3,
      limit: {
        id: "foundation-limit",
        severity: "tight",
        title: "Grenze erreicht",
        detail:
          "3 Prüfungen der Bachelorvorprüfung sind nach diesem Semester offen. Für Prüfungen des Hauptstudiums dürfen höchstens drei fehlen.",
        ruleId: "DR-7",
      },
    });
  });

  it("4 open: limit exceeded, critical", () => {
    expect(limitOf(["m-ma2", "m-wi2", "m-se1", "m-bwl1"])).toEqual({
      open: 4,
      limit: {
        id: "foundation-limit",
        severity: "critical",
        title: "Grenze überschritten",
        detail:
          "4 Prüfungen der Bachelorvorprüfung sind nach diesem Semester offen. Für Prüfungen des Hauptstudiums dürfen höchstens drei fehlen.",
        ruleId: "DR-7",
      },
    });
  });
});
