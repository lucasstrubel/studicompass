import type { Coursework, PersonalDeadline } from "@/domain/types";
import { parseWebUrl } from "@/lib/url";
import type { DemoState, SliceApi } from "../state";
import {
  LINK_LABEL_MAX_LENGTH,
  NOTE_MAX_LENGTH,
  validDueAt,
  validRevision,
  validTitle,
} from "../validation";

type OwnEntriesSlice = Pick<
  DemoState,
  | "setModuleNote"
  | "saveCourseLink"
  | "removeCourseLink"
  | "saveCoursework"
  | "removeCoursework"
  | "savePersonalDeadline"
  | "removePersonalDeadline"
  | "setMoodleUrl"
>;

type Revised = Pick<PersonalDeadline, "title" | "revision"> & {
  dueAt?: string;
};
/**
 * Counts a change of title or date, the parts a calendar shows, so that a calendar app recognises a repeated
 * export as newer. An entry that comes back after deleting (undo) keeps the count it brings along.
 */
function withRevision<T extends Revised>(
  saved: T,
  previous: Revised | undefined,
  restored: number | undefined,
): T {
  const changed =
    previous !== undefined &&
    (previous.title !== saved.title || previous.dueAt !== saved.dueAt);
  const revision = previous
    ? (previous.revision ?? 0) + (changed ? 1 : 0)
    : restored;
  return validRevision(revision) ? { ...saved, revision } : saved;
}

/** Entries the student makes: notes, course links, Moodle addresses, Prüfungsvorleistungen and own dates. */
export function createOwnEntriesSlice({ set, get }: SliceApi): OwnEntriesSlice {
  return {
    setModuleNote(moduleId, text) {
      const notes = { ...get().moduleNotes };
      if (text.trim()) notes[moduleId] = text.slice(0, NOTE_MAX_LENGTH);
      else delete notes[moduleId];
      set({ moduleNotes: notes });
    },
    saveCourseLink(moduleId, link) {
      const url = parseWebUrl(link.url);
      const label = link.label.trim();
      if (!url || !label || label.length > LINK_LABEL_MAX_LENGTH) return false;
      const list = get().courseLinks[moduleId] ?? [];
      const saved = { id: link.id ?? crypto.randomUUID(), label, url };
      set({
        courseLinks: {
          ...get().courseLinks,
          [moduleId]: link.id
            ? list.map((item) => (item.id === link.id ? saved : item))
            : [...list, saved],
        },
      });
      return true;
    },
    removeCourseLink(moduleId, id) {
      const list = (get().courseLinks[moduleId] ?? []).filter(
        (item) => item.id !== id,
      );
      const links = { ...get().courseLinks, [moduleId]: list };
      if (list.length === 0) delete links[moduleId];
      set({ courseLinks: links });
    },
    saveCoursework(item) {
      if (
        !validTitle(item.title) ||
        (item.dueAt !== undefined && !validDueAt(item.dueAt, true))
      )
        return false;
      const list = get().coursework;
      const entry: Coursework = {
        id: item.id ?? crypto.randomUUID(),
        moduleId: item.moduleId,
        title: item.title.trim(),
        status: item.status,
        ...(item.dueAt ? { dueAt: item.dueAt } : {}),
      };
      const previous = list.find((other) => other.id === entry.id);
      const saved = withRevision(entry, previous, item.revision);
      // An unknown id (e.g. undo after deleting) adds the entry again.
      set({
        coursework: previous
          ? list.map((other) => (other === previous ? saved : other))
          : [...list, saved],
      });
      return true;
    },
    removeCoursework: (id) =>
      set({
        coursework: get().coursework.filter((item) => item.id !== id),
      }),
    savePersonalDeadline(entry) {
      if (!validTitle(entry.title) || !validDueAt(entry.dueAt)) return false;
      const list = get().personalDeadlines;
      const item: PersonalDeadline = {
        id: entry.id ?? crypto.randomUUID(),
        title: entry.title.trim(),
        dueAt: entry.dueAt,
        kind: entry.kind,
        ...(entry.moduleId ? { moduleId: entry.moduleId } : {}),
      };
      const previous = list.find((other) => other.id === item.id);
      const saved = withRevision(item, previous, entry.revision);
      // An unknown id (e.g. undo after deleting) adds the entry again.
      set({
        personalDeadlines: previous
          ? list.map((other) => (other === previous ? saved : other))
          : [...list, saved],
      });
      return true;
    },
    removePersonalDeadline: (id) =>
      set({
        personalDeadlines: get().personalDeadlines.filter(
          (item) => item.id !== id,
        ),
      }),
    setMoodleUrl(moduleId, input) {
      const urls = { ...get().moodleUrls };
      if (input === null) delete urls[moduleId];
      else {
        const url = parseWebUrl(input);
        if (!url) return false;
        urls[moduleId] = url;
      }
      set({ moodleUrls: urls });
      return true;
    },
  };
}
