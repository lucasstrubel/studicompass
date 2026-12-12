import type { Module, Term, TrafficLight } from "./types";
import { nextOffering } from "./terms";

/**
 * DR-3, an example rule of the app: ECTS deficit up to which a student is on track and from which the status
 * is critical. The rule text in src/data/rules.ts is built from these values (ADR 0007).
 */
export const TRAFFIC_LIGHT_RULE = {
  onTrackMaxDeficit: 6,
  criticalMinDeficit: 24,
} as const;

/** DR-7, StuPO § 24 Abs. 1: at most this many foundation exams may be open before main-study exams. */
export const FOUNDATION_RULE = { maxOpenFoundation: 3 } as const;

/** DR-8, StuPO § 14 Abs. 2 und 6: an exam may be taken at most this many times. */
export const ATTEMPT_RULE = { maxAttempts: 3 } as const;

/**
 * DR-3 and DR-7: milestone shifts and more than the permitted open foundation exams override the ECTS status.
 * A deficit below zero (ahead of plan) is on track; a shift of zero or less is no delay.
 * Rejects input that no valid study state produces (ADR 0008): ECTS must be finite and not negative,
 * shift and open exams whole numbers, open exams not negative.
 */
export function trafficLight(
  earned: number,
  target: number,
  milestoneShift = 0,
  openFoundation = 0,
): TrafficLight {
  if (
    !Number.isFinite(earned) ||
    !Number.isFinite(target) ||
    earned < 0 ||
    target < 0 ||
    !Number.isInteger(milestoneShift) ||
    !Number.isInteger(openFoundation) ||
    openFoundation < 0
  )
    throw new RangeError(
      "Die Ampel braucht ECTS ab 0 sowie ganze Zahlen für Verschiebung und offene Prüfungen.",
    );
  const deficit = target - earned;
  if (
    milestoneShift > 0 ||
    openFoundation > FOUNDATION_RULE.maxOpenFoundation ||
    deficit >= TRAFFIC_LIGHT_RULE.criticalMinDeficit
  )
    return "critical";
  return deficit <= TRAFFIC_LIGHT_RULE.onTrackMaxDeficit ? "onTrack" : "tight";
}

/** DR-4: earliest offering strictly after the supplied term. */
export function nextOfferingTerm(module: Module, after: Term): Term {
  return nextOffering(after, module.offering);
}
