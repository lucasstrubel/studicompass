/** Working title of the app. The name is defined only here (see CLAUDE.md). */
export const APP_NAME = "StudiCompass";

/**
 * Fixed "now" of the prototype: Monday, 25.01.2027, 19:30 CET. Components and the
 * domain take the current time only from here – never from new Date() or Date.now().
 */
export const DEMO_NOW = new Date("2027-01-25T19:30:00+01:00");

/** Time zone of the demo (TH Mannheim): dates and times appear as in Germany on every device. */
export const DEMO_TIME_ZONE = "Europe/Berlin";

/** Semester containing DEMO_NOW. */
export const DEMO_CURRENT_TERM = { season: "WS", year: 2026 } as const;

/** Observable mock-service latency, within the specified 300–700 ms range. */
export const LATENCY_MS = 500;

/** Development switch; mocks read this on each request. No external requests are made. */
export const FLAGS = { simulateErrors: false };

/** Increment whenever the dummy data changes to discard older persisted demo states. */
// P5-15 adds approved office responsibilities and A-09; preferences from versions 2/3 migrate additively.
// Version 6: DR-10 depends on the job hours (30 ECTS from 15 hours a week).
// Version 7: corrected sign-off of the room-change mail (Ihre Zentrale Prüfungsverwaltung).
// Version 8: the text of DR-3 leaves no gap between the levels (more than 6 and less than 24 ECTS is tight).
export const DATA_VERSION = 8;
export const DEMO_STORAGE_KEY = `${APP_NAME.toLowerCase()}:demo`;
