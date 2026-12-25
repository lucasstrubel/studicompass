import { memoize } from "./memoize";
import { selectAcademicState } from "./selectors";
import type { DemoState } from "./state";
import { projectPlan } from "@/domain/projection";
import { compare } from "@/domain/terms";
import type { Term } from "@/domain/types";

function sameTerm(left: Term | null, right: Term | null) {
  return left && right ? compare(left, right) === 0 : left === right;
}

/** Whether simulated withdrawals move the internship or graduation term against the POS state. */
function milestonesMoved(state: DemoState): boolean {
  const academic = selectAcademicState(state);
  const pos = state.resources.pos.data;
  if (!academic || !pos || state.withdrawnExamIds.length === 0) return false;
  const before = projectPlan({ ...academic, exams: pos.exams });
  const after = projectPlan(academic);
  return (
    !sameTerm(before.internshipTerm, after.internshipTerm) ||
    !sameTerm(before.graduationTerm, after.graduationTerm)
  );
}

function notifications(state: DemoState) {
  const exams = selectAcademicState(state)?.exams ?? [];
  const moved = milestonesMoved(state);
  return (state.resources.website.data?.notifications ?? []).map((item) => {
    const settled =
      (item.type === "decision" &&
        exams.some(
          (exam) =>
            item.href === `/entscheidung/${exam.id}` &&
            exam.status === "withdrawn",
        )) ||
      (item.type === "milestone" && moved);
    return {
      ...item,
      read: item.read || state.readNotificationIds.includes(item.id),
      message: (settled && item.simulatedText ? item.simulatedText : item.text)[
        state.hintTone
      ],
    };
  });
}

export const selectNotifications = memoize(notifications);
