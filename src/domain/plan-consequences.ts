import { loadLimit } from "./load";
import { MIN_MAIN_ECTS, termIn, type MilestonePlan } from "./plan-milestones";
import { curriculumTerm } from "./plan-terms";
import { FOUNDATION_RULE } from "./rules";
import { compare, format } from "./terms";
import type {
  AcademicState,
  Consequence,
  PlanOverride,
  ProjectedPlan,
  Term,
  TermProjection,
} from "./types";

interface PlanFacts {
  milestones: MilestonePlan;
  terms: TermProjection[];
  graduationTerm: Term;
  regularGraduation: Term;
  openFoundationAfterTerm: number;
}

/** What a plan means for the student: later milestones, open foundation exams (DR-7) and heavy semesters (DR-10). */
export function planConsequences(
  state: AcademicState,
  facts: PlanFacts,
): Consequence[] {
  const { modules, student, currentTerm } = state;
  const {
    milestones,
    terms,
    graduationTerm,
    regularGraduation,
    openFoundationAfterTerm,
  } = facts;
  const consequences: Consequence[] = [];
  if (milestones.internshipShift > 0)
    consequences.push({
      id: "internship-shift",
      severity: "critical",
      title: "Praxissemester verschiebt sich",
      detail: `Frühestens ${format(milestones.internshipTerm)} statt ${format(milestones.regularInternship)}: Vorher müssen die Bachelorvorprüfung abgeschlossen und ${MIN_MAIN_ECTS} ECTS aus dem Hauptstudium erreicht sein.`,
      ruleId: "DR-6",
    });
  for (const module of modules) {
    if (!module.isMilestone || module.isMilestone === "internship") continue;
    const regular = curriculumTerm(student.startTerm, module.plannedSemester);
    const actual = termIn(milestones.modules, module.id);
    if (compare(actual, regular) > 0)
      consequences.push({
        id: `milestone-${module.id}`,
        severity: "critical",
        title: `${module.title} verschiebt sich`,
        detail:
          module.isMilestone === "project"
            ? `${format(actual)} statt ${format(regular)}: Es setzt die abgeschlossene Bachelorvorprüfung voraus und läuft nur im ${module.offering === "SS" ? "Sommersemester" : "Wintersemester"}.`
            : `${format(actual)} statt ${format(regular)}.`,
        ruleId: module.isMilestone === "project" ? "DR-11" : "DR-12",
      });
  }
  if (compare(graduationTerm, regularGraduation) > 0)
    consequences.push({
      id: "graduation-shift",
      severity: "critical",
      title: "Abschluss verschiebt sich",
      detail: `Voraussichtlich ${format(graduationTerm)} statt ${format(regularGraduation)}.`,
      ruleId:
        (milestones.projectShift ?? 0) > 0
          ? "DR-11"
          : milestones.internshipShift > 0
            ? "DR-6"
            : "DR-4",
    });
  const { maxOpenFoundation } = FOUNDATION_RULE;
  if (openFoundationAfterTerm >= maxOpenFoundation)
    consequences.push({
      id: "foundation-limit",
      severity:
        openFoundationAfterTerm > maxOpenFoundation ? "critical" : "tight",
      title:
        openFoundationAfterTerm > maxOpenFoundation
          ? "Grenze überschritten"
          : "Grenze erreicht",
      detail: `${openFoundationAfterTerm} Prüfungen der Bachelorvorprüfung sind nach diesem Semester offen. Für Prüfungen des Hauptstudiums dürfen höchstens drei fehlen.`,
      ruleId: "DR-7",
    });
  const heavyFrom = loadLimit(student.jobHoursPerWeek);
  for (const term of terms) {
    if (compare(term.term, currentTerm) <= 0 || term.ects <= heavyFrom)
      continue;
    consequences.push({
      id: `load-${term.term.season}-${term.term.year}`,
      severity: "tight",
      // Several semesters can be heavy at once; the title says which one.
      title: `Hohe Belastung im ${format(term.term)}`,
      detail: `${format(term.term)}: ${term.ects} ECTS geplant, bei ${student.jobHoursPerWeek} Stunden Nebenjob pro Woche.`,
      ruleId: "DR-10",
    });
  }
  return consequences;
}

/** What the overrides change against the plan without them, plus lost ECTS and the next date of each module. */
export function overrideConsequences(
  state: AcademicState,
  overrides: PlanOverride[],
  plan: ProjectedPlan,
  baseline: ProjectedPlan,
): Consequence[] {
  const consequences = plan.consequences.filter(
    (item) =>
      !baseline.consequences.some(
        (previous) =>
          previous.id === item.id &&
          previous.detail === item.detail &&
          previous.severity === item.severity,
      ),
  );
  const lostEcts = baseline.ectsEndOfTerm - plan.ectsEndOfTerm;
  if (lostEcts > 0)
    consequences.push({
      id: "ects-difference",
      severity: "info",
      title: "Weniger ECTS am Semesterende",
      detail: `${plan.ectsEndOfTerm} statt ${baseline.ectsEndOfTerm} ECTS: ${lostEcts} ECTS werden später erreicht.`,
      ruleId: "DR-1",
    });
  for (const override of overrides) {
    const item = plan.modules.find(
      (entry) => entry.moduleId === override.moduleId,
    );
    const original = baseline.modules.find(
      (entry) => entry.moduleId === override.moduleId,
    );
    const module = state.modules.find(
      (entry) => entry.id === override.moduleId,
    );
    if (item && original && module && compare(item.term, original.term) !== 0)
      consequences.push({
        id: `offering-${module.id}`,
        severity: "info",
        title: `${module.title}: nächster Termin`,
        detail: `${format(item.term)}; Angebot: ${module.offering === "BOTH" ? "jedes Semester" : module.offering === "WS" ? "nur Wintersemester" : "nur Sommersemester"}.`,
        ruleId: "DR-4",
      });
  }
  return consequences;
}

export function severityOrder(consequences: Consequence[]): Consequence[] {
  const priority = { critical: 0, tight: 1, info: 2 };
  return consequences.sort(
    (left, right) => priority[left.severity] - priority[right.severity],
  );
}
