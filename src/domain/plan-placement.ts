import type { AcademicState, PlanOverride, PlannedModule } from "./types";
import { curriculumTerm, isOfferedIn, retakeTerm } from "./plan-terms";
import { passedModuleRecords } from "./progress";
import { nextOfferingTerm } from "./rules";
import { compare } from "./terms";

/** The overrides by module; rejects unknown, passed or repeated modules and moves DR-4 does not allow. */
function validatedOverrides(
  state: AcademicState,
  overrides: PlanOverride[],
): Map<string, PlanOverride> {
  const { modules, exams, student, currentTerm } = state;
  const passed = passedModuleRecords(exams);
  const byId = new Map(modules.map((module) => [module.id, module]));
  const changes = new Map<string, PlanOverride>();
  for (const override of overrides) {
    const module = byId.get(override.moduleId);
    if (!module || passed.has(module.id) || changes.has(module.id))
      throw new RangeError("Das Modul kann nicht verschoben werden.");
    if (
      override.action === "move" &&
      (compare(override.term, currentTerm) <= 0 ||
        compare(
          override.term,
          curriculumTerm(student.startTerm, module.plannedSemester),
        ) < 0 ||
        !isOfferedIn(module, override.term))
    )
      throw new RangeError(
        "Das Modul wird in diesem Semester nicht angeboten oder der Termin liegt zu früh.",
      );
    changes.set(module.id, override);
  }
  return changes;
}

/**
 * First placement of every module, before the milestones move anything: passed modules stay where they were
 * passed, overrides apply as given, registered exams count for the current semester and the rest follows
 * the curriculum.
 */
export function placeModules(
  state: AcademicState,
  overrides: PlanOverride[],
): PlannedModule[] {
  const { modules, exams, student, currentTerm } = state;
  const passed = passedModuleRecords(exams);
  const changes = validatedOverrides(state, overrides);
  return modules.map((module) => {
    const successful = passed.get(module.id);
    if (successful)
      return {
        moduleId: module.id,
        term: { ...successful.term },
        passed: true,
      };
    const override = changes.get(module.id);
    if (override)
      return {
        moduleId: module.id,
        term:
          override.action === "move"
            ? { ...override.term }
            : override.action === "fail"
              ? retakeTerm(currentTerm)
              : nextOfferingTerm(module, currentTerm),
        passed: false,
      };
    const history = exams.filter((exam) => exam.moduleId === module.id);
    const registered = history.some(
      (exam) =>
        exam.status === "registered" && compare(exam.term, currentTerm) === 0,
    );
    const curriculum = curriculumTerm(
      student.startTerm,
      module.plannedSemester,
    );
    // A retake follows in the next exam period (DR-15); a curriculum slot that has passed without an
    // attempt is caught up in the next offering (DR-4).
    const term = registered
      ? { ...currentTerm }
      : history.some((exam) => exam.status === "failed")
        ? retakeTerm(currentTerm)
        : history.length > 0 || compare(curriculum, currentTerm) <= 0
          ? nextOfferingTerm(module, currentTerm)
          : curriculum;
    return { moduleId: module.id, term, passed: false };
  });
}
