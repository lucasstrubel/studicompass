import { memoize } from "./memoize";
import { selectNotifications } from "./notification-selectors";
import { selectAcademicState, selectBasePlan } from "./selectors";
import type { DemoState } from "./state";
import { DEMO_NOW } from "@/config/demo";
import { compareDecision, hasSpecialRuleImpact } from "@/domain/decision";
import { compare, next } from "@/domain/terms";
import type {
  Consequence,
  DecisionOutcome,
  ExamRecord,
  Module,
  Term,
} from "@/domain/types";
import { canWithdraw } from "@/domain/withdrawal";

export interface ImportantDecision {
  notificationId: string;
  message: string;
  exam: ExamRecord;
  module: Module;
  ruleIds: string[];
}

/**
 * "Jetzt wichtig": decision notifications whose exam is still registered, whose withdrawal
 * deadline is still open and where a special rule applies; at most two.
 */
function importantDecisions(state: DemoState): ImportantDecision[] {
  const academic = selectAcademicState(state);
  if (!academic) return [];
  return selectNotifications(state)
    .filter((item) => item.type === "decision")
    .flatMap((item) => {
      const examId = /^\/entscheidung\/([^/?#]+)$/.exec(item.href)?.[1];
      const exam = academic.exams.find((entry) => entry.id === examId);
      const module = academic.modules.find(
        (entry) => entry.id === exam?.moduleId,
      );
      if (!exam || !module || !canWithdraw(exam, DEMO_NOW)) return [];
      try {
        if (!hasSpecialRuleImpact(compareDecision(academic, exam.id, DEMO_NOW)))
          return [];
      } catch {
        return [];
      }
      return [
        {
          notificationId: item.id,
          message: item.message,
          exam,
          module,
          ruleIds: item.ruleIds,
        },
      ];
    })
    .slice(0, 2);
}

export const selectImportantDecisions = memoize(importantDecisions);

export type DecisionView =
  | { kind: "unknown" }
  | { kind: "settled"; exam: ExamRecord; module: Module }
  | { kind: "blocked"; exam: ExamRecord; module: Module; reason: string }
  | {
      kind: "ready";
      exam: ExamRecord;
      module: Module;
      outcomes: DecisionOutcome[];
      /** Hints of the current plan that apply whatever Niklas decides (e.g. DR-10 load). */
      baseHints: Consequence[];
      hint: string | null;
      regularGraduationTerm: Term;
      confirmed: boolean;
    };

function decisionView(state: DemoState, examId: string): DecisionView {
  const academic = selectAcademicState(state);
  const program = state.resources.pos.data?.program;
  const plan = selectBasePlan(state);
  if (!academic || !program || !plan) return { kind: "unknown" };
  const exam = academic.exams.find((entry) => entry.id === examId);
  const module = academic.modules.find((entry) => entry.id === exam?.moduleId);
  if (!exam || !module) return { kind: "unknown" };
  if (
    exam.status !== "registered" ||
    compare(exam.term, academic.currentTerm) !== 0
  )
    return { kind: "settled", exam, module };
  let outcomes: DecisionOutcome[];
  try {
    outcomes = compareDecision(academic, exam.id, DEMO_NOW);
  } catch (error) {
    return {
      kind: "blocked",
      exam,
      module,
      reason: error instanceof Error ? error.message : String(error),
    };
  }
  let regularGraduationTerm = academic.student.startTerm;
  for (let semester = 1; semester < program.regularSemesters; semester++)
    regularGraduationTerm = next(regularGraduationTerm);
  const hint = state.resources.rules.data?.decisionHints.find(
    (item) => item.examId === exam.id,
  );
  return {
    kind: "ready",
    exam,
    module,
    outcomes,
    // Only hints that no option changes; e.g. the DR-10 load differs when withdrawing Wirtschaftsinformatik 3 (48 vs. 42).
    baseHints: plan.consequences.filter(
      (hint) =>
        !outcomes.some((outcome) =>
          outcome.consequences.some((item) => item.id === hint.id),
        ),
    ),
    hint: hint ? hint.text[state.hintTone] : null,
    regularGraduationTerm,
    confirmed: state.confirmedExamIds.includes(exam.id),
  };
}

const decisionCache = new WeakMap<DemoState, Map<string, DecisionView>>();

/** Folgen-Check of one exam; cached per store state and exam, like the other selectors. */
export function selectDecision(state: DemoState, examId: string): DecisionView {
  let byExam = decisionCache.get(state);
  if (!byExam) {
    byExam = new Map();
    decisionCache.set(state, byExam);
  }
  let view = byExam.get(examId);
  if (!view) {
    view = decisionView(state, examId);
    byExam.set(examId, view);
  }
  return view;
}

/**
 * The exam whose simulated decision "Rückgängig" would reverse: the one decision between the snapshot and
 * the current state. Undo controls of other exams must not call undo (P3-03 review).
 */
export function selectUndoableExamId(state: DemoState): string | null {
  const saved = state.snapshot;
  if (!saved) return null;
  const changed = [
    ...state.withdrawnExamIds.filter(
      (id) => !saved.withdrawnExamIds.includes(id),
    ),
    ...state.confirmedExamIds.filter(
      (id) => !saved.confirmedExamIds.includes(id),
    ),
  ];
  return changed.length === 1 ? changed[0] : null;
}
