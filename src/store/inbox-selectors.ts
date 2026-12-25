import { selectDeadlines } from "./deadline-selectors";
import { memoize } from "./memoize";
import { selectAcademicState } from "./selectors";
import type { DemoState } from "./state";
import { DEMO_NOW } from "@/config/demo";
import { CHANNELS } from "@/domain/channels";
import type { InboxItem } from "@/domain/types";
import { formatShortDateTime } from "@/lib/format";

function inbox(state: DemoState): InboxItem[] {
  return CHANNELS.flatMap(
    (channel) => state.resources[channel].data?.inbox ?? [],
  )
    .map((item) => ({
      ...item,
      read: item.read || state.readInboxIds.includes(item.id),
    }))
    .sort((left, right) => right.receivedAt.localeCompare(left.receivedAt));
}

export const selectInbox = memoize(inbox);

export function selectInboxReason(state: DemoState, item: InboxItem): string {
  if (item.relevance !== "high") return "";
  const upcoming = (date: string) =>
    Date.parse(date) >= DEMO_NOW.getTime() &&
    Date.parse(date) <= DEMO_NOW.getTime() + 7 * 86400000;
  const exam = selectAcademicState(state)?.exams.find(
    (exam) =>
      exam.moduleId === item.moduleId &&
      exam.status === "registered" &&
      exam.date &&
      upcoming(exam.date),
  );
  if (exam?.date)
    return `Wichtig, weil: Prüfung am ${formatShortDateTime(new Date(exam.date))}.`;
  const deadline = selectDeadlines(state).find(
    (deadline) =>
      deadline.moduleId === item.moduleId &&
      item.moduleId &&
      upcoming(deadline.dueAt),
  );
  if (deadline)
    return `Wichtig, weil: ${deadline.title} bis ${formatShortDateTime(new Date(deadline.dueAt))}.`;
  return item.moduleId
    ? "Wichtig, weil: Diese Nachricht betrifft deine anstehende Prüfung oder Abgabe."
    : "Wichtig, weil: Diese Nachricht betrifft dein Praxissemester als nächsten Meilenstein.";
}
