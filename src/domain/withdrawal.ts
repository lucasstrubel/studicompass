import type { ExamRecord } from "./types";

/**
 * DR-5, StuPO § 7 Abs. 2: a registered exam can be withdrawn from until its deadline, the deadline itself
 * included. Without a deadline (retake registered by the office, DR-15) or with one that is not a date,
 * withdrawing is not possible. The single place of this rule; "now" is a parameter, so the domain stays free
 * of the clock (ADR 0003, ADR 0005).
 */
export function canWithdraw(
  exam: Pick<ExamRecord, "status" | "withdrawalDeadline">,
  now: Date,
): boolean {
  if (exam.status !== "registered" || !exam.withdrawalDeadline) return false;
  const deadline = Date.parse(exam.withdrawalDeadline);
  return Number.isFinite(deadline) && deadline >= now.getTime();
}
