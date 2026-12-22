import type { AcademicState, DecisionOption, DecisionOutcome } from "./types";
import { compare } from "./terms";
import { next } from "./terms";
import { ATTEMPT_RULE, nextOfferingTerm } from "./rules";
import { projectPlan } from "./projection";
import { usedAttempts } from "./progress";
import { canWithdraw } from "./withdrawal";

/** AttendPass / attendFail / withdraw, with DR-5/DR-8 attempts. Withdrawing is only an option where it is
 * open to the student: until the deadline (DR-5); a retake without one only on application (DR-15).
 * Requires a registered current-term exam whose module is part of the state and whose attempts are not
 * exhausted; anything else is rejected with a RangeError and a German message, which the decision page shows
 * as the reason of a blocked decision (ADR 0008).
 */
export function compareDecision(
  state: AcademicState,
  examId: string,
  now: Date,
): DecisionOutcome[] {
  const exam = state.exams.find((entry) => entry.id === examId);
  const module = state.modules.find((entry) => entry.id === exam?.moduleId);
  if (
    !exam ||
    exam.status !== "registered" ||
    compare(exam.term, state.currentTerm) !== 0
  )
    throw new RangeError(
      "Die Prüfung ist in diesem Semester nicht angemeldet.",
    );
  if (!module)
    throw new RangeError("Zu dieser Prüfung fehlt das Modul im Studienstand.");
  const { maxAttempts } = ATTEMPT_RULE;
  const attemptsBefore = usedAttempts(state.exams, module.id);
  if (attemptsBefore >= maxAttempts)
    throw new RangeError("Es sind bereits drei Prüfungsversuche genutzt.");
  const options: DecisionOption[] = canWithdraw(exam, now)
    ? ["attendPass", "attendFail", "withdraw"]
    : ["attendPass", "attendFail"];
  // Every option lists only differences from the baseline, attendPass included.
  const baseline = projectPlan(state).consequences;
  return options.map((option) => {
    const projection = projectPlan(
      state,
      option === "attendPass"
        ? []
        : [
            {
              moduleId: module.id,
              action: option === "attendFail" ? "fail" : "withdraw",
            },
          ],
    );
    const attemptsUsed = attemptsBefore + (option === "withdraw" ? 0 : 1);
    const consequences = projection.consequences.filter(
      (item) =>
        !baseline.some(
          (previous) =>
            previous.id === item.id &&
            previous.detail === item.detail &&
            previous.severity === item.severity,
        ),
    );
    if (option === "attendFail")
      consequences.push({
        id: "attempt-used",
        severity: attemptsUsed === maxAttempts ? "critical" : "info",
        title: "Prüfungsversuch zählt",
        detail: `${attemptsUsed} von ${maxAttempts} Versuchen genutzt.`,
        ruleId: "DR-8",
      });
    if (option === "withdraw")
      consequences.push({
        id: "attempt-unchanged",
        severity: "info",
        title: "Kein Prüfungsversuch verbraucht",
        detail: `${attemptsUsed} von ${maxAttempts} Versuchen genutzt. Eine Abmeldung zählt nicht als Versuch.`,
        ruleId: "DR-5",
      });
    const priority = { critical: 0, tight: 1, info: 2 };
    consequences.sort(
      (left, right) => priority[left.severity] - priority[right.severity],
    );
    return {
      option,
      status: projection.status,
      blockedModuleIds: projection.blockedModuleIds,
      ...(option !== "attendPass" && attemptsUsed < maxAttempts
        ? {
            nextAttemptTerm:
              option === "attendFail"
                ? next(state.currentTerm)
                : nextOfferingTerm(module, state.currentTerm),
          }
        : {}),
      attemptsUsed,
      ectsEndOfTerm: projection.ectsEndOfTerm,
      targetEndOfTerm: projection.targetEndOfTerm,
      trafficLight: projection.trafficLight,
      internshipTerm: projection.internshipTerm,
      internshipShift: projection.internshipShift,
      projectTerm: projection.projectTerm,
      projectShift: projection.projectShift,
      graduationTerm: projection.graduationTerm,
      openFoundationAfterTerm: projection.openFoundationAfterTerm,
      consequences,
    };
  });
}

/**
 * True if withdrawing would trigger a special rule: a critical consequence such
 * as a delayed milestone (DR-6/DR-11), more than three open foundation exams (DR-7) or a blocked plan.
 * Only then does the overview raise the decision under "Jetzt wichtig".
 */
export function hasSpecialRuleImpact(outcomes: DecisionOutcome[]): boolean {
  const withdraw = outcomes.find((outcome) => outcome.option === "withdraw");
  return Boolean(
    withdraw &&
    (withdraw.status === "blocked" ||
      withdraw.consequences.some((item) => item.severity === "critical")),
  );
}
