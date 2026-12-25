import {
  overrideConsequences,
  planConsequences,
  severityOrder,
} from "./plan-consequences";
import { scheduleMilestones, termIn } from "./plan-milestones";
import { placeModules } from "./plan-placement";
import { curriculumTerm, isOfferedIn, latest } from "./plan-terms";
import { passedModuleRecords, targetEcts, usedAttempts } from "./progress";
import { ATTEMPT_RULE, trafficLight } from "./rules";
import { compare, next, semesterNumber } from "./terms";
import type {
  AcademicState,
  Module,
  PlanOverride,
  PlanProjection,
  PlannedModule,
  ProjectedPlan,
  Term,
  TermProjection,
} from "./types";

/** ECTS of the planned modules whose semester matches. */
function ectsWhere(
  planned: PlannedModule[],
  modules: Module[],
  matches: (term: Term) => boolean,
): number {
  const ects = new Map(modules.map((module) => [module.id, module.ects]));
  return planned.reduce(
    (sum, entry) =>
      sum + (matches(entry.term) ? (ects.get(entry.moduleId) ?? 0) : 0),
    0,
  );
}

/** Every semester from the start to graduation with ECTS, target and traffic light. */
function termTable(
  state: AcademicState,
  planned: PlannedModule[],
  graduationTerm: Term,
  milestoneShift: number,
  openFoundationAfterTerm: number,
): TermProjection[] {
  const { modules, student, currentTerm } = state;
  const terms: TermProjection[] = [];
  for (
    let term = { ...student.startTerm };
    compare(term, graduationTerm) <= 0;
    term = next(term)
  ) {
    const row = term;
    const cumulativeEcts = ectsWhere(
      planned,
      modules,
      (item) => compare(item, row) <= 0,
    );
    const target = targetEcts(modules, semesterNumber(row, student.startTerm));
    // DR-7 concerns eligibility for the semester following the current term, not past terms.
    const isCurrent = compare(row, currentTerm) === 0;
    terms.push({
      term: row,
      ects: ectsWhere(planned, modules, (item) => compare(item, row) === 0),
      cumulativeEcts,
      targetEcts: target,
      trafficLight: trafficLight(
        cumulativeEcts,
        target,
        compare(row, currentTerm) >= 0 ? milestoneShift : 0,
        isCurrent ? openFoundationAfterTerm : 0,
      ),
    });
  }
  return terms;
}

/** The plan when no module is out of attempts: place the modules, move the milestones, then sum up. */
function calculate(
  state: AcademicState,
  overrides: PlanOverride[],
): ProjectedPlan {
  const { modules, student, currentTerm } = state;
  const internship = modules.find(
    (module) => module.isMilestone === "internship",
  );
  if (!internship || modules.length === 0)
    throw new RangeError("Der Studienverlaufsplan braucht ein Praxissemester.");
  const milestones = scheduleMilestones(
    state,
    placeModules(state, overrides),
    internship,
  );
  const planned = milestones.modules;
  const graduationTerm = latest(
    planned.map((entry) => entry.term),
    student.startTerm,
  );
  const byId = new Map(modules.map((module) => [module.id, module]));
  const openFoundationAfterTerm = planned.filter(
    (entry) =>
      byId.get(entry.moduleId)?.phase === "foundation" &&
      compare(entry.term, currentTerm) > 0,
  ).length;
  const regularGraduation = curriculumTerm(
    student.startTerm,
    Math.max(...modules.map((module) => module.plannedSemester)),
  );
  const milestoneShift =
    modules.some(
      (module) =>
        module.isMilestone &&
        compare(
          termIn(planned, module.id),
          curriculumTerm(student.startTerm, module.plannedSemester),
        ) > 0,
    ) || compare(graduationTerm, regularGraduation) > 0
      ? 1
      : 0;
  const ectsEndOfTerm = ectsWhere(
    planned,
    modules,
    (term) => compare(term, currentTerm) <= 0,
  );
  const targetEndOfTerm = targetEcts(
    modules,
    semesterNumber(currentTerm, student.startTerm),
  );
  const terms = termTable(
    state,
    planned,
    graduationTerm,
    milestoneShift,
    openFoundationAfterTerm,
  );
  return {
    status: "projected",
    blockedModuleIds: [],
    modules: planned,
    terms,
    foundationCompletionTerm: milestones.foundationCompletionTerm,
    internshipTerm: milestones.internshipTerm,
    internshipShift: milestones.internshipShift,
    projectTerm: milestones.projectTerm,
    projectShift: milestones.projectShift,
    graduationTerm,
    ectsEndOfTerm,
    targetEndOfTerm,
    trafficLight: trafficLight(
      ectsEndOfTerm,
      targetEndOfTerm,
      milestoneShift,
      openFoundationAfterTerm,
    ),
    openFoundationAfterTerm,
    consequences: planConsequences(state, {
      milestones,
      terms,
      graduationTerm,
      regularGraduation,
      openFoundationAfterTerm,
    }),
  };
}

/** DR-8: without attempts left, only passed and registered modules are known; everything later stays open. */
function blockedPlan(
  state: AcademicState,
  overrides: PlanOverride[],
  blocked: Module[],
): PlanProjection {
  const passed = passedModuleRecords(state.exams);
  const changed = new Set(overrides.map((item) => item.moduleId));
  const knownModules = state.modules.flatMap<PlannedModule>((module) => {
    const successful = passed.get(module.id);
    if (successful)
      return [
        { moduleId: module.id, term: { ...successful.term }, passed: true },
      ];
    const registered = state.exams.some(
      (exam) =>
        exam.moduleId === module.id &&
        exam.status === "registered" &&
        compare(exam.term, state.currentTerm) === 0,
    );
    return registered &&
      !changed.has(module.id) &&
      !blocked.some((item) => item.id === module.id)
      ? [
          {
            moduleId: module.id,
            term: { ...state.currentTerm },
            passed: false,
          },
        ]
      : [];
  });
  const projectedIds = new Set(knownModules.map((module) => module.moduleId));
  const ectsEndOfTerm = state.modules
    .filter((module) => projectedIds.has(module.id))
    .reduce((sum, module) => sum + module.ects, 0);
  const openFoundationAfterTerm = state.modules.filter(
    (module) => module.phase === "foundation" && !projectedIds.has(module.id),
  ).length;
  return {
    status: "blocked",
    blockedModuleIds: blocked.map((module) => module.id),
    modules: knownModules,
    terms: [],
    foundationCompletionTerm: null,
    internshipTerm: null,
    internshipShift: null,
    projectTerm: null,
    projectShift: null,
    graduationTerm: null,
    ectsEndOfTerm,
    targetEndOfTerm: targetEcts(
      state.modules,
      semesterNumber(state.currentTerm, state.student.startTerm),
    ),
    trafficLight: "critical",
    openFoundationAfterTerm,
    consequences: blocked.map((module) => ({
      id: `attempts-exhausted-${module.id}`,
      severity: "critical",
      title: `${module.title}: Prüfungsversuche ausgeschöpft`,
      detail:
        "Drei Prüfungsversuche sind genutzt. Ein weiterer regulärer Versuch ist nicht vorgesehen. Praxis- und Abschlusstermin sind offen; kläre das weitere Vorgehen mit der Zentralen Prüfungsverwaltung.",
      ruleId: "DR-8",
    })),
  };
}

/** Pure projection under DR-1–DR-10; current registrations are assumed passed.
 * Overrides may fail, withdraw or move unpassed modules. Invalid moves throw a RangeError.
 */
export function projectPlan(
  state: AcademicState,
  overrides: PlanOverride[] = [],
): PlanProjection {
  const passed = passedModuleRecords(state.exams);
  const blocked = state.modules.filter(
    (module) =>
      !passed.has(module.id) &&
      usedAttempts(state.exams, module.id) +
        (overrides.some(
          (item) => item.moduleId === module.id && item.action === "fail",
        )
          ? 1
          : 0) >=
        ATTEMPT_RULE.maxAttempts,
  );
  if (blocked.length > 0) {
    // Validate moves even when an unrelated module already blocks the prognosis.
    calculate(state, overrides);
    return blockedPlan(state, overrides, blocked);
  }
  const plan = calculate(state, overrides);
  if (overrides.length > 0)
    plan.consequences = overrideConsequences(
      state,
      overrides,
      plan,
      calculate(state, []),
    );
  plan.consequences = severityOrder(plan.consequences);
  return plan;
}

/**
 * Terms a what-if may move an unpassed module to (US-10): after the current term, not before
 * its curriculum slot and only when the module is offered then (DR-4) – the same checks projectPlan applies.
 * Returns the first `count` such terms; passed modules cannot be moved.
 */
export function allowedMoveTerms(
  state: AcademicState,
  moduleId: string,
  count = 4,
): Term[] {
  const module = state.modules.find((item) => item.id === moduleId);
  if (!module || passedModuleRecords(state.exams).has(moduleId)) return [];
  const earliest = curriculumTerm(
    state.student.startTerm,
    module.plannedSemester,
  );
  const terms: Term[] = [];
  let term = next(state.currentTerm);
  while (terms.length < count) {
    if (compare(term, earliest) >= 0 && isOfferedIn(module, term))
      terms.push(term);
    term = next(term);
  }
  return terms;
}
