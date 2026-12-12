import type { StoreApi } from "zustand/vanilla";
import type {
  Channel,
  CourseLink,
  Coursework,
  HintTone,
  Notification,
  PersonalDeadline,
  PlanOverride,
  ProfileName,
} from "@/domain/types";
import type { ServiceData, ServiceKey } from "@/services/types";

/**
 * Shape of the demo store. Kept apart from the store's construction so that selectors and slices depend on
 * the type alone, never on demo-store.ts: no import cycle between store and selectors.
 */
export interface LoadState<T> {
  status: "idle" | "loading" | "ready" | "error";
  data: T | null;
  updatedAt: string | null;
  error: string | null;
}
export type Resources = { [K in ServiceKey]: LoadState<ServiceData[K]> };

export interface SimulationSnapshot {
  withdrawnExamIds: string[];
  confirmedExamIds: string[];
}

/** Everything the store persists apart from the snapshot. */
export interface Preferences {
  /** Optional local display name; null uses the student's name from POS (P5-15). */
  profileName: ProfileName | null;
  connectedChannels: Record<Channel, boolean>;
  notificationTypes: Record<Notification["type"], boolean>;
  readInboxIds: string[];
  readNotificationIds: string[];
  withdrawnExamIds: string[];
  confirmedExamIds: string[];
  hintTone: HintTone;
  onboardingComplete: boolean;
  goalRegularTime: boolean;
  jobHoursPerWeek: number;
  /** The assistant's speech bubble was shown; it appears once per demo state (P5-07), a reset shows it again. */
  assistantHintSeen: boolean;
  /** Planner view: hide completed semesters and passed modules (P5-10). */
  plannerHideCompleted: boolean;
  /** Own notes per module id (P5-12, US-23). */
  moduleNotes: Record<string, string>;
  /** Own course links per module id (P5-12, US-24). */
  courseLinks: Record<string, CourseLink[]>;
  /** Own address that replaces the simulated Moodle link of a module (P5-12). */
  moodleUrls: Record<string, string>;
  /** Prüfungsvorleistungen Niklas enters for modules of the current semester (P5-13, US-25). */
  coursework: Coursework[];
  /** Dates Niklas enters himself (P5-13, US-21). */
  personalDeadlines: PersonalDeadline[];
}

/** One question in the assistant conversation; id = catalog entry, null = fallback. */
export interface AssistantMessage {
  question: string;
  id: string | null;
}

export interface DemoState extends Preferences {
  setChannelConnected: (channel: Channel, connected: boolean) => Promise<void>;
  setNotificationType: (type: Notification["type"], enabled: boolean) => void;
  resources: Resources;
  snapshot: SimulationSnapshot | null;
  whatIf: PlanOverride[];
  /** Shared by the assistant page and the assistant window; in memory only, never persisted. */
  assistantThread: AssistantMessage[];
  /** Question whose answer is being prepared; it survives closing the window or changing the page. */
  assistantPending: AssistantMessage | null;
  hydrate: () => Promise<void>;
  retry: (service: ServiceKey) => Promise<void>;
  markRead: (id: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  /**
   * Simulates a withdrawal (ADR 0006): saves a snapshot, then marks the exam as withdrawn. Returns false and
   * changes nothing if the POS data are not loaded, the exam is unknown, not registered or already withdrawn,
   * has no valid deadline or its deadline lies before DEMO_NOW (a deadline equal to DEMO_NOW is still open).
   */
  withdrawExam: (id: string) => boolean;
  /** Restores the snapshot of the last simulated action and clears it; does nothing without a snapshot. */
  undo: () => void;
  /**
   * Notes „Ich trete an“ with a snapshot. Returns false and changes nothing if the POS data are not loaded or
   * the exam is unknown, not registered or withdrawn.
   */
  confirmAttend: (id: string) => boolean;
  setWhatIf: (overrides: PlanOverride[]) => void;
  clearWhatIf: () => void;
  /** Asks a catalog question (id) or free text; ignored while another answer is pending. */
  askAssistant: (question: string, id?: string) => void;
  markAssistantHintSeen: () => void;
  setPlannerHideCompleted: (hide: boolean) => void;
  setModuleNote: (moduleId: string, text: string) => void;
  /** Adds or updates a course link; returns false for an invalid label or address. */
  saveCourseLink: (
    moduleId: string,
    link: { id?: string; label: string; url: string },
  ) => boolean;
  removeCourseLink: (moduleId: string, id: string) => void;
  /** Sets the own Moodle address (false if invalid); null returns to the simulated link. */
  setMoodleUrl: (moduleId: string, url: string | null) => boolean;
  /** Adds or updates a Prüfungsvorleistung; false for an invalid title or date. */
  saveCoursework: (item: Omit<Coursework, "id"> & { id?: string }) => boolean;
  removeCoursework: (id: string) => void;
  /** Adds or updates an own date; false for an invalid title or date (the form checks the demo time). */
  savePersonalDeadline: (
    entry: Omit<PersonalDeadline, "id"> & { id?: string },
  ) => boolean;
  removePersonalDeadline: (id: string) => void;
  setHintTone: (tone: HintTone) => void;
  /** Save all editable profile fields together; false leaves the current profile untouched. */
  saveProfile: (
    profile: ProfileName & {
      goalRegularTime: boolean;
      jobHoursPerWeek: number;
    },
  ) => boolean;
  completeOnboarding: (preferences?: {
    goalRegularTime: boolean;
    jobHoursPerWeek: number;
    profileName?: ProfileName | null;
  }) => void;
  resetDemo: () => Promise<void>;
}

/** What a slice receives from the store: read and write access to the whole state. */
export interface SliceApi {
  set: StoreApi<DemoState>["setState"];
  get: StoreApi<DemoState>["getState"];
}
