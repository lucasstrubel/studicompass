import { memoize } from "./memoize";
import type { DemoState } from "./state";
import { DEMO_CURRENT_TERM } from "@/config/demo";
import { gradeAverage } from "@/domain/grades";
import {
  earnedEcts,
  openFoundationModules,
  targetEcts,
} from "@/domain/progress";
import { projectPlan } from "@/domain/projection";
import { trafficLight } from "@/domain/rules";
import { semesterNumber } from "@/domain/terms";
import type { AcademicState, Rule } from "@/domain/types";

function academicState(state: DemoState): AcademicState | null {
  const pos = state.resources.pos.data;
  if (!pos) return null;
  return {
    student: {
      ...pos.student,
      goalRegularTime: state.goalRegularTime,
      jobHoursPerWeek: state.jobHoursPerWeek,
    },
    modules: pos.modules,
    exams: pos.exams.map((exam) =>
      exam.status === "registered" && state.withdrawnExamIds.includes(exam.id)
        ? { ...exam, status: "withdrawn" }
        : exam,
    ),
    currentTerm: DEMO_CURRENT_TERM,
  };
}

function progress(state: DemoState) {
  const academic = selectAcademicState(state);
  if (!academic) return null;
  const earned = earnedEcts(academic.modules, academic.exams);
  const target = targetEcts(
    academic.modules,
    semesterNumber(academic.currentTerm, academic.student.startTerm) - 1,
  );
  return {
    earnedEcts: earned,
    targetEcts: target,
    trafficLight:
      projectPlan(academic).trafficLight === "critical"
        ? "critical"
        : trafficLight(earned, target),
    gradeAverage: gradeAverage(academic.modules, academic.exams),
    openFoundationModules: openFoundationModules(
      academic.modules,
      academic.exams,
    ),
  };
}

function plan(state: DemoState) {
  const academic = selectAcademicState(state);
  return academic ? projectPlan(academic, state.whatIf) : null;
}

/** Projection without what-if overrides: the real plan, also while the planner simulates. */
function basePlan(state: DemoState) {
  const academic = selectAcademicState(state);
  return academic ? projectPlan(academic) : null;
}

function rulesById(state: DemoState): Record<string, Rule> {
  return Object.fromEntries(
    (state.resources.rules.data?.rules ?? []).map((rule) => [rule.id, rule]),
  );
}

export const selectAcademicState = memoize(academicState);

/** Name for display only: a profile edit never rewrites POS data or academic input. */
export const selectProfileName = memoize((state: DemoState) => {
  if (state.profileName) return state.profileName;
  const student = state.resources.pos.data?.student;
  return student
    ? { firstName: student.firstName, lastName: student.lastName }
    : null;
});

export const selectProgress = memoize(progress);

export const selectPlan = memoize(plan);

export const selectBasePlan = memoize(basePlan);

export const selectRulesById = memoize(rulesById);
