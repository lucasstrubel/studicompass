import type { Module, Term } from "./types";
import { compare, next } from "./terms";

/** Return the calendar semester at a one-based curriculum position. */
export function curriculumTerm(start: Term, semester: number): Term {
  let term = { ...start };
  for (let index = 1; index < semester; index++) term = next(term);
  return term;
}

/** DR-15: a retake follows in the next exam period, whatever the lecture's offering. */
export function retakeTerm(after: Term): Term {
  return next(after);
}

export function latest(terms: Term[], fallback: Term): Term {
  return terms.reduce(
    (result, term) => (compare(term, result) > 0 ? term : result),
    fallback,
  );
}

/** DR-4: whether the module is offered in the season of this semester. */
export function isOfferedIn(module: Module, term: Term): boolean {
  return module.offering === "BOTH" || module.offering === term.season;
}

export function offeredAtOrAfter(module: Module, term: Term): Term {
  return isOfferedIn(module, term) ? term : next(term);
}
