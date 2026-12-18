import { beforeEach, describe, expect, it } from "vitest";
import { DATA_VERSION, DEMO_STORAGE_KEY } from "@/config/demo";
import { createMockServices } from "@/services/mock";
import { createDemoStore } from "./demo-store";

/**
 * Own entries cross a trust boundary twice: through a form and through localStorage, which anybody with
 * access to the device can change. Both ways must apply the same rules. The oracle is the list of inputs
 * in docs/sicherheit/sicherheitskonzept.md (section 3): note up to 2000 characters, link label 1 to 60,
 * title 1 to 80, existing dates in a fixed format, kind and status from a list.
 */
const MODULE = "m-pr2";
const makeStore = () => createDemoStore(createMockServices({ latencyMs: 0 }));

/** The state of a store that starts with these values in localStorage. */
function restored(state: Record<string, unknown>) {
  localStorage.setItem(
    DEMO_STORAGE_KEY,
    JSON.stringify({ version: DATA_VERSION, state }),
  );
  return makeStore().getState();
}

beforeEach(() => localStorage.clear());

describe("notes: up to 2000 characters", () => {
  it.each([
    ["at the limit", 2000, 2000],
    ["one above the limit", 2001, 2000],
  ])("%s", (_name, length, kept) => {
    const note = "x".repeat(length);
    const store = makeStore();
    store.getState().setModuleNote(MODULE, note);
    expect(store.getState().moduleNotes[MODULE]).toHaveLength(kept);
    localStorage.clear();
    expect(
      restored({ moduleNotes: { [MODULE]: note } }).moduleNotes[MODULE],
    ).toHaveLength(kept);
  });
});

describe("link label: 1 to 60 characters", () => {
  it.each([
    ["empty", "", false],
    ["only spaces", "   ", false],
    ["one character", "x", true],
    ["at the limit", "x".repeat(60), true],
    ["one above the limit", "x".repeat(61), false],
  ])("form: %s", (_name, label, accepted) => {
    const store = makeStore();
    expect(
      store
        .getState()
        .saveCourseLink(MODULE, { label, url: "https://example.org" }),
    ).toBe(accepted);
    expect(store.getState().courseLinks[MODULE] ?? []).toHaveLength(
      accepted ? 1 : 0,
    );
  });

  it("storage: shortens a label above the limit and drops an empty one", () => {
    const links = restored({
      courseLinks: {
        [MODULE]: [
          { id: "a", label: "x".repeat(61), url: "https://example.org" },
          { id: "b", label: "  ", url: "https://example.org" },
        ],
      },
    }).courseLinks[MODULE];
    expect(links).toHaveLength(1);
    expect(links[0].label).toHaveLength(60);
  });
});

describe("own dates: title 1 to 80 characters, existing date, known kind", () => {
  const valid = { title: "Abgabe", dueAt: "2027-01-31", kind: "submission" };

  it.each([
    ["one character", { title: "x" }, 1],
    ["title at the limit", { title: "x".repeat(80) }, 1],
    ["title one above the limit", { title: "x".repeat(81) }, 0],
    ["empty title", { title: "  " }, 0],
    ["title that is not text", { title: 7 }, 0],
    ["last day of February", { dueAt: "2027-02-28" }, 1],
    ["day that does not exist", { dueAt: "2027-02-29" }, 0],
    ["month that does not exist", { dueAt: "2027-13-01" }, 0],
    ["German date format", { dueAt: "31.01.2027" }, 0],
    ["date with markup behind it", { dueAt: "2027-01-31<b>" }, 0],
    ["unknown kind", { kind: "exam" }, 0],
  ])("storage: %s", (_name, change, kept) => {
    const state = restored({
      personalDeadlines: [{ id: "p", ...valid, ...change }],
    });
    expect(state.personalDeadlines).toHaveLength(kept);
  });

  it.each([
    ["at the limit", 80, true],
    ["one above the limit", 81, false],
  ])("form: title %s", (_name, length, accepted) => {
    const store = makeStore();
    expect(
      store.getState().savePersonalDeadline({
        title: "x".repeat(length),
        dueAt: "2027-01-31",
        kind: "submission",
      }),
    ).toBe(accepted);
    expect(store.getState().personalDeadlines).toHaveLength(accepted ? 1 : 0);
  });
});

describe("Prüfungsvorleistung: known status only", () => {
  it.each([
    ["open", 1],
    ["done", 1],
    ["failed", 1],
    ["passed-by-hand", 0],
  ])("storage: status %s", (status, kept) => {
    const state = restored({
      coursework: [{ id: "c", moduleId: MODULE, title: "Testat", status }],
    });
    expect(state.coursework).toHaveLength(kept);
  });
});
