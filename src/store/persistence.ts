import type { StateStorage } from "zustand/middleware";
import { CHANNELS } from "@/domain/channels";
import type {
  CourseLink,
  Coursework,
  CourseworkStatus,
  PersonalDeadline,
  PersonalDeadlineKind,
} from "@/domain/types";
import { parseProfileName } from "@/lib/profile";
import { fromKeys } from "@/lib/records";
import { parseWebUrl } from "@/lib/url";
import type { Preferences, SimulationSnapshot } from "./state";
import {
  COURSEWORK_STATUSES,
  LINK_LABEL_MAX_LENGTH,
  NOTE_MAX_LENGTH,
  PERSONAL_KINDS,
  validDueAt,
  validJobHours,
  validRevision,
  validTitle,
} from "./validation";

/** What the store writes to storage and reads back: user changes and the undo point. */
export type PersistedState = Preferences & {
  snapshot: SimulationSnapshot | null;
};

export function defaultPreferences(): Preferences {
  return {
    profileName: null,
    connectedChannels: fromKeys(CHANNELS, () => true),
    notificationTypes: {
      decision: true,
      inbox: true,
      milestone: true,
      deadline: true,
    },
    readInboxIds: [],
    readNotificationIds: [],
    withdrawnExamIds: [],
    confirmedExamIds: [],
    hintTone: "direct",
    onboardingComplete: false,
    goalRegularTime: true,
    jobHoursPerWeek: 15,
    assistantHintSeen: false,
    plannerHideCompleted: false,
    moduleNotes: {},
    courseLinks: {},
    moodleUrls: {},
    coursework: [],
    personalDeadlines: [],
  };
}

/** Defensive access also supports browser privacy settings that disable storage. */
export const safeStorage: StateStorage = {
  getItem(name) {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem(name, value) {
    try {
      localStorage.setItem(name, value);
    } catch {
      /* Session state remains usable. */
    }
  },
  removeItem(name) {
    try {
      localStorage.removeItem(name);
    } catch {
      /* Session state remains usable. */
    }
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item: unknown): item is string => typeof item === "string")
    : [];
}

function readPreferences(value: unknown): Preferences {
  const defaults = defaultPreferences();
  if (!isRecord(value)) return defaults;
  return {
    profileName: parseProfileName(value.profileName),
    connectedChannels: fromKeys(
      CHANNELS,
      (channel) =>
        !isRecord(value.connectedChannels) ||
        value.connectedChannels[channel] !== false,
    ),
    notificationTypes: {
      decision:
        !isRecord(value.notificationTypes) ||
        value.notificationTypes.decision !== false,
      inbox:
        !isRecord(value.notificationTypes) ||
        value.notificationTypes.inbox !== false,
      milestone:
        !isRecord(value.notificationTypes) ||
        value.notificationTypes.milestone !== false,
      deadline:
        !isRecord(value.notificationTypes) ||
        value.notificationTypes.deadline !== false,
    },
    readInboxIds: stringArray(value.readInboxIds),
    readNotificationIds: stringArray(value.readNotificationIds),
    withdrawnExamIds: stringArray(value.withdrawnExamIds),
    confirmedExamIds: stringArray(value.confirmedExamIds),
    hintTone: value.hintTone === "neutral" ? "neutral" : "direct",
    onboardingComplete: value.onboardingComplete === true,
    goalRegularTime:
      typeof value.goalRegularTime === "boolean"
        ? value.goalRegularTime
        : defaults.goalRegularTime,
    jobHoursPerWeek: validJobHours(value.jobHoursPerWeek)
      ? value.jobHoursPerWeek
      : defaults.jobHoursPerWeek,
    assistantHintSeen: value.assistantHintSeen === true,
    plannerHideCompleted: value.plannerHideCompleted === true,
    ...readOwnEntries(value),
  };
}

/** A course link as stored; anything else (old shapes, unsafe addresses) is dropped. */
function readCourseLink(value: unknown): CourseLink | null {
  if (!isRecord(value)) return null;
  const { id, label, url } = value;
  if (typeof id !== "string" || typeof label !== "string") return null;
  const safe = typeof url === "string" ? parseWebUrl(url) : null;
  const text = label.trim().slice(0, LINK_LABEL_MAX_LENGTH);
  return safe && text ? { id, label: text, url: safe } : null;
}

function readOwnEntries(value: Record<string, unknown>) {
  const notes: Record<string, string> = {};
  if (isRecord(value.moduleNotes))
    for (const [id, text] of Object.entries(value.moduleNotes))
      if (typeof text === "string" && text.trim())
        notes[id] = text.slice(0, NOTE_MAX_LENGTH);
  const links: Record<string, CourseLink[]> = {};
  if (isRecord(value.courseLinks))
    for (const [id, list] of Object.entries(value.courseLinks)) {
      const valid = Array.isArray(list)
        ? list.flatMap((item) => readCourseLink(item) ?? [])
        : [];
      if (valid.length > 0) links[id] = valid;
    }
  const moodle: Record<string, string> = {};
  if (isRecord(value.moodleUrls))
    for (const [id, url] of Object.entries(value.moodleUrls)) {
      const safe = typeof url === "string" ? parseWebUrl(url) : null;
      if (safe) moodle[id] = safe;
    }
  const coursework = Array.isArray(value.coursework)
    ? value.coursework.flatMap((item: unknown): Coursework[] => {
        if (!isRecord(item)) return [];
        const { id, moduleId, title, dueAt, status, revision } = item;
        if (
          typeof id !== "string" ||
          typeof moduleId !== "string" ||
          !validTitle(title) ||
          !COURSEWORK_STATUSES.includes(status as CourseworkStatus) ||
          (dueAt !== undefined && !validDueAt(dueAt, true))
        )
          return [];
        return [
          {
            id,
            moduleId,
            title: title.trim(),
            status: status as CourseworkStatus,
            ...(dueAt ? { dueAt } : {}),
            ...(validRevision(revision) ? { revision } : {}),
          },
        ];
      })
    : [];
  const personal = Array.isArray(value.personalDeadlines)
    ? value.personalDeadlines.flatMap((item: unknown): PersonalDeadline[] => {
        if (!isRecord(item)) return [];
        const { id, title, dueAt, kind, moduleId, revision } = item;
        if (
          typeof id !== "string" ||
          !validTitle(title) ||
          !validDueAt(dueAt) ||
          !PERSONAL_KINDS.includes(kind as PersonalDeadlineKind)
        )
          return [];
        return [
          {
            id,
            title: title.trim(),
            dueAt,
            kind: kind as PersonalDeadlineKind,
            ...(typeof moduleId === "string" ? { moduleId } : {}),
            ...(validRevision(revision) ? { revision } : {}),
          },
        ];
      })
    : [];
  return {
    moduleNotes: notes,
    courseLinks: links,
    moodleUrls: moodle,
    coursework,
    personalDeadlines: personal,
  };
}

function readSnapshot(value: unknown): SimulationSnapshot | null {
  if (!isRecord(value)) return null;
  return {
    withdrawnExamIds: stringArray(value.withdrawnExamIds),
    confirmedExamIds: stringArray(value.confirmedExamIds),
  };
}

/** Persist user changes and the undo point, never fixture copies, loading state, what-if, or the assistant conversation. */
export function readPersisted(value: unknown): PersistedState {
  return {
    ...readPreferences(value),
    snapshot: readSnapshot(isRecord(value) ? value.snapshot : null),
  };
}
