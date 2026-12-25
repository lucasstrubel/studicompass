import { isValid, parseISO } from "date-fns";
import type { CourseworkStatus, PersonalDeadlineKind } from "@/domain/types";

/** Upper bounds for own entries, so the local demo state stays small. */
export const NOTE_MAX_LENGTH = 2000;
export const LINK_LABEL_MAX_LENGTH = 60;
export const ENTRY_TITLE_MAX_LENGTH = 80;

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/;
export const COURSEWORK_STATUSES: CourseworkStatus[] = [
  "open",
  "done",
  "failed",
];
export const PERSONAL_KINDS: PersonalDeadlineKind[] = [
  "submission",
  "coursework",
  "appointment",
  "other",
];

export function validTitle(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.trim().length <= ENTRY_TITLE_MAX_LENGTH
  );
}
/**
 * A date that exists. Date.parse is not enough: Chrome reads 2027-02-29 as 1 March, and a deadline that
 * moves silently is worse than one that is missing.
 */
export function validDueAt(value: unknown, dateOnly = false): value is string {
  return (
    typeof value === "string" &&
    (DATE_ONLY.test(value) || (!dateOnly && INSTANT.test(value))) &&
    isValid(parseISO(value))
  );
}
/** Revision of an own entry: a positive integer that fits the INTEGER of RFC 5545 (§3.3.8). */
export function validRevision(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= 2_147_483_647
  );
}
/** Weekly hours of a side job: a finite number from 0 to 168 (the hours of a week). */
export function validJobHours(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 168
  );
}
