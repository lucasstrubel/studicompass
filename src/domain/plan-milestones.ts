import type { AcademicState, Module, PlannedModule, Term } from "./types";
import { curriculumTerm, latest, offeredAtOrAfter } from "./plan-terms";
import { compare, next, semesterNumber } from "./terms";

/** DR-6: ECTS from the main phase that the internship requires. */
export const MIN_MAIN_ECTS = 30;

export interface MilestonePlan {
  /** Every module in its final semester. */
  modules: PlannedModule[];
  foundationCompletionTerm: Term;
  internshipTerm: Term;
  /** The internship's curriculum slot. */
  regularInternship: Term;
  /** Semesters after the curriculum slot; 0 when on time. */
  internshipShift: number;
  /** Null for a curriculum without a project. */
  projectTerm: Term | null;
  projectShift: number | null;
}

/** Semester of a module in the plan. */
export function termIn(planned: PlannedModule[], moduleId: string): Term {
  const item = planned.find((entry) => entry.moduleId === moduleId);
  if (!item) throw new RangeError("Modul fehlt im Studienverlaufsplan.");
  return item.term;
}

function withTerm(
  planned: PlannedModule[],
  moduleId: string,
  term: Term,
): PlannedModule[] {
  return planned.map((entry) =>
    entry.moduleId === moduleId ? { ...entry, term: { ...term } } : entry,
  );
}

/** Semesters that term lies after the regular one; 0 when it is on time or early. */
function shiftBetween(term: Term, regular: Term): number {
  return Math.max(0, semesterNumber(term, regular) - 1);
}

/** Earliest semester that satisfies curriculum slot, finished foundation phase, own placement and offering. */
function afterFoundation(
  milestone: Module,
  regular: Term,
  foundationCompletionTerm: Term,
  placed: Term,
): Term {
  return offeredAtOrAfter(
    milestone,
    latest([regular, next(foundationCompletionTerm), placed], regular),
  );
}

/** ECTS of the main phase planned before a semester, the internship itself excluded. */
function mainEctsBefore(
  term: Term,
  planned: PlannedModule[],
  modules: Module[],
  internship: Module,
): number {
  const byId = new Map(modules.map((module) => [module.id, module]));
  return planned.reduce((sum, entry) => {
    const module = byId.get(entry.moduleId);
    return module?.phase === "main" &&
      module.id !== internship.id &&
      compare(entry.term, term) < 0
      ? sum + module.ects
      : sum;
  }, 0);
}

/** DR-6: the internship needs the finished foundation phase and enough ECTS from the main phase. */
function scheduleInternship(
  internship: Module,
  regular: Term,
  foundationCompletionTerm: Term,
  planned: PlannedModule[],
  modules: Module[],
): Term {
  let term = afterFoundation(
    internship,
    regular,
    foundationCompletionTerm,
    termIn(planned, internship.id),
  );
  for (
    let guard = 0;
    guard < modules.length &&
    mainEctsBefore(term, planned, modules, internship) < MIN_MAIN_ECTS;
    guard++
  )
    term = offeredAtOrAfter(internship, next(term));
  return term;
}

/** Everything planned after project and internship moves by gateShift semesters, then DR-4 applies again. */
function scheduleFollowers(
  planned: PlannedModule[],
  modules: Module[],
  startTerm: Term,
  lastGate: number,
  gateShift: number,
): PlannedModule[] {
  const byId = new Map(modules.map((module) => [module.id, module]));
  return planned.map((entry) => {
    const module = byId.get(entry.moduleId);
    if (!module || entry.passed || module.plannedSemester <= lastGate)
      return entry;
    const shifted = curriculumTerm(
      startTerm,
      module.plannedSemester + gateShift,
    );
    return {
      ...entry,
      term: offeredAtOrAfter(module, latest([shifted, entry.term], shifted)),
    };
  });
}

/** Moves project, internship and everything after them to the semesters their requirements allow. */
export function scheduleMilestones(
  state: AcademicState,
  placed: PlannedModule[],
  internship: Module,
): MilestonePlan {
  const { modules, student } = state;
  const { startTerm } = student;
  const project = modules.find((module) => module.isMilestone === "project");
  const isPassed = (module: Module) =>
    placed.some((entry) => entry.moduleId === module.id && entry.passed);
  let planned = placed;

  const foundationCompletionTerm = latest(
    modules
      .filter((module) => module.phase === "foundation")
      .map((module) => termIn(placed, module.id)),
    startTerm,
  );

  // DR-11: the project needs the finished foundation phase and runs in its offered season only.
  let projectTerm: Term | null = null;
  let projectShift: number | null = null;
  if (project) {
    const regular = curriculumTerm(startTerm, project.plannedSemester);
    const own = termIn(planned, project.id);
    projectTerm = isPassed(project)
      ? own
      : afterFoundation(project, regular, foundationCompletionTerm, own);
    projectShift = shiftBetween(projectTerm, regular);
    planned = withTerm(planned, project.id, projectTerm);
  }

  const regularInternship = curriculumTerm(
    startTerm,
    internship.plannedSemester,
  );
  const internshipTerm = isPassed(internship)
    ? termIn(planned, internship.id)
    : scheduleInternship(
        internship,
        regularInternship,
        foundationCompletionTerm,
        planned,
        modules,
      );
  planned = withTerm(planned, internship.id, internshipTerm);

  // The later of the two milestones decides how far the rest of the plan moves.
  const lastGate = Math.max(
    internship.plannedSemester,
    project?.plannedSemester ?? 0,
  );
  const gateShift = shiftBetween(
    latest([projectTerm ?? internshipTerm], internshipTerm),
    curriculumTerm(startTerm, lastGate),
  );

  return {
    modules: scheduleFollowers(
      planned,
      modules,
      startTerm,
      lastGate,
      gateShift,
    ),
    foundationCompletionTerm,
    internshipTerm,
    regularInternship,
    internshipShift: shiftBetween(internshipTerm, regularInternship),
    projectTerm,
    projectShift,
  };
}
