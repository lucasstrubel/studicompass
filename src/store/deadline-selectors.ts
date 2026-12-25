import { selectImportantDecisions } from "./decision-selectors";
import { memoize } from "./memoize";
import { selectAcademicState } from "./selectors";
import type { DemoState } from "./state";
import { DEMO_NOW } from "@/config/demo";
import { CHANNELS } from "@/domain/channels";
import type {
  AgendaItem,
  Deadline,
  PersonalDeadlineKind,
} from "@/domain/types";
import { deadlineInstant } from "@/lib/zoned-time";

function deadlines(state: DemoState): Deadline[] {
  return CHANNELS.flatMap(
    (channel) => state.resources[channel].data?.deadlines ?? [],
  ).sort((left, right) => left.dueAt.localeCompare(right.dueAt));
}

export const selectDeadlines = memoize(deadlines);

/** Once withdrawn, the corresponding withdrawal deadline no longer requires an action. */
export const selectActionableDeadlines = memoize((state: DemoState) => {
  const academic = selectAcademicState(state);
  return selectDeadlines(state).filter(
    (deadline) =>
      !deadline.examId ||
      !academic ||
      academic.exams.some(
        (exam) => exam.id === deadline.examId && exam.status === "registered",
      ),
  );
});

/** Labels of own dates (P5-13, US-21). */
export const PERSONAL_KIND_LABELS: Record<PersonalDeadlineKind, string> = {
  submission: "Abgabe",
  coursework: "Studienleistung",
  appointment: "Termin",
  other: "Sonstiges",
};

/**
 * Every date of the deadline list (P5-13): channel deadlines that still need an action, own dates and
 * open Prüfungsvorleistungen with a due date, ordered like the channel deadlines.
 */
function agenda(state: DemoState): AgendaItem[] {
  const channel: AgendaItem[] = selectActionableDeadlines(state).map(
    (deadline) => ({ ...deadline, origin: "channel" }),
  );
  const personal: AgendaItem[] = state.personalDeadlines.map((entry) => ({
    id: `own-${entry.id}`,
    title: entry.title,
    dueAt: entry.dueAt,
    type: PERSONAL_KIND_LABELS[entry.kind],
    origin: "personal",
    moduleId: entry.moduleId,
    sourceId: entry.id,
    revision: entry.revision,
  }));
  const coursework: AgendaItem[] = state.coursework.flatMap((item) =>
    item.dueAt && item.status === "open"
      ? [
          {
            id: `pvl-${item.id}`,
            title: `Prüfungsvorleistung: ${item.title}`,
            dueAt: item.dueAt,
            type: "Prüfungsvorleistung",
            origin: "coursework" as const,
            moduleId: item.moduleId,
            sourceId: item.id,
            revision: item.revision,
          },
        ]
      : [],
  );
  // A date-only entry counts until the end of its day (P5-13 review).
  return [...channel, ...personal, ...coursework].sort(
    (left, right) =>
      Date.parse(deadlineInstant(left.dueAt)) -
      Date.parse(deadlineInstant(right.dueAt)),
  );
}

export const selectAgenda = memoize(agenda);

/** The first date after DEMO_NOW that belongs neither to a settled exam nor to one of the skipped ones. */
function upcomingDeadline(
  state: DemoState,
  skippedExamIds: ReadonlySet<string>,
): AgendaItem | null {
  const settled = new Set(
    (selectAcademicState(state)?.exams ?? [])
      .filter((exam) => exam.status !== "registered")
      .map((exam) => exam.id),
  );
  return (
    selectAgenda(state).find(
      (deadline) =>
        Date.parse(deadlineInstant(deadline.dueAt)) > DEMO_NOW.getTime() &&
        !(
          deadline.examId &&
          (settled.has(deadline.examId) || skippedExamIds.has(deadline.examId))
        ),
    ) ?? null
  );
}

/** The first date after DEMO_NOW (US-05), own entries included (P5-13); a withdrawal deadline ends with the (simulated) withdrawal. */
function nextDeadline(state: DemoState): AgendaItem | null {
  return upcomingDeadline(state, new Set());
}

export const selectNextDeadline = memoize(nextDeadline);

export interface OverviewDeadline {
  deadline: AgendaItem | null;
  /** True when "Jetzt wichtig" already shows an earlier deadline. */
  afterImportant: boolean;
}

/**
 * "Nächste Frist" on the overview: the withdrawal deadlines that "Jetzt wichtig" raises on the same page
 * are left out, so the card adds the date after them instead of repeating one.
 */
function overviewDeadline(state: DemoState): OverviewDeadline {
  const raised = new Set(
    selectImportantDecisions(state).map((decision) => decision.exam.id),
  );
  return {
    deadline: upcomingDeadline(state, raised),
    afterImportant: raised.size > 0,
  };
}

export const selectOverviewDeadline = memoize(overviewDeadline);
