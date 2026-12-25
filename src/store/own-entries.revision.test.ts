import ICAL from "ical.js";
import { beforeEach, describe, expect, it } from "vitest";
import { DATA_VERSION, DEMO_STORAGE_KEY } from "@/config/demo";
import { deadlinesToIcs } from "@/lib/ics";
import { createMockServices } from "@/services/mock";
import { createDemoStore } from "./demo-store";
import { selectAgenda } from "./deadline-selectors";

/**
 * An edited own date must reach the calendar as newer than the version imported before. The oracle is
 * RFC 5546 §2.1.5: same UID, higher SEQUENCE; a missing SEQUENCE means 0 (RFC 5545 §3.8.7.4).
 */
const makeStore = () => createDemoStore(createMockServices({ latencyMs: 0 }));
type Store = ReturnType<typeof makeStore>;

/** The own entry as a calendar app reads it from the export of the Fristen page. */
function exported(store: Store) {
  const [event] = ICAL.Component.fromString(
    deadlinesToIcs(
      selectAgenda(store.getState()).filter(
        (item) => item.origin !== "channel",
      ),
    ),
  )
    .getAllSubcomponents("vevent")
    .map((component) => new ICAL.Event(component));
  return {
    uid: event.uid,
    sequence: event.sequence ?? 0,
    date: event.startDate.toString(),
  };
}
function restore(state: Record<string, unknown>) {
  localStorage.setItem(
    DEMO_STORAGE_KEY,
    JSON.stringify({ version: DATA_VERSION, state }),
  );
  return makeStore();
}
/** An own date as stored before revisions existed. */
const OLD_ENTRY = {
  id: "a",
  title: "Abgabe",
  dueAt: "2027-02-01",
  kind: "submission",
} as const;

beforeEach(() => localStorage.clear());

describe("revision of an own date", () => {
  it("a new date exports 0, each change of date or title one more, with the same UID", () => {
    const store = makeStore();
    const input = {
      title: "Abgabe",
      dueAt: "2027-02-01",
      kind: "submission",
    } as const;
    store.getState().savePersonalDeadline(input);
    const first = exported(store);
    expect(first).toMatchObject({ sequence: 0, date: "2027-02-01" });

    const [entry] = store.getState().personalDeadlines;
    store.getState().savePersonalDeadline({ ...entry, dueAt: "2027-02-03" });
    expect(exported(store)).toEqual({
      uid: first.uid,
      sequence: 1,
      date: "2027-02-03",
    });
    // The form does not know the revision; the count must not depend on the caller.
    store
      .getState()
      .savePersonalDeadline({ ...input, id: entry.id, title: "Neu" });
    expect(exported(store)).toMatchObject({ uid: first.uid, sequence: 2 });
  });
  it("saving without a change, or changing only the kind, does not count", () => {
    const store = restore({ personalDeadlines: [OLD_ENTRY] });
    store.getState().savePersonalDeadline(OLD_ENTRY);
    store.getState().savePersonalDeadline({ ...OLD_ENTRY, kind: "other" });
    expect(exported(store).sequence).toBe(0);
  });
  it("undo after deleting keeps the count, so the next change is still newer", () => {
    const store = restore({
      personalDeadlines: [{ ...OLD_ENTRY, revision: 4 }],
    });
    const [entry] = store.getState().personalDeadlines;
    store.getState().removePersonalDeadline(entry.id);
    store.getState().savePersonalDeadline(entry);
    expect(exported(store).sequence).toBe(4);
    store.getState().savePersonalDeadline({ ...entry, dueAt: "2027-02-04" });
    expect(exported(store).sequence).toBe(5);
  });
});

describe("revision of a Prüfungsvorleistung", () => {
  it("counts a new date, not a new status", () => {
    const store = restore({
      coursework: [
        {
          id: "c",
          moduleId: "m-pr2",
          title: "Testat",
          status: "open",
          dueAt: "2027-02-01",
        },
      ],
    });
    const item = () => store.getState().coursework[0];
    store.getState().saveCoursework({ ...item(), status: "done" });
    store.getState().saveCoursework({ ...item(), status: "open" });
    expect(exported(store).sequence).toBe(0);
    store.getState().saveCoursework({ ...item(), dueAt: "2027-02-05" });
    expect(exported(store)).toMatchObject({ sequence: 1, date: "2027-02-05" });
    expect(makeStore().getState().coursework[0].revision).toBe(1);
  });
});

describe("revision in the stored state", () => {
  it("an entry stored before revisions existed stays and counts from its next change", () => {
    const store = restore({ personalDeadlines: [OLD_ENTRY] });
    expect(store.getState().personalDeadlines).toEqual([OLD_ENTRY]);
    store
      .getState()
      .savePersonalDeadline({ ...OLD_ENTRY, dueAt: "2027-02-02" });
    expect(exported(store).sequence).toBe(1);
    expect(exported(makeStore()).sequence).toBe(1);
  });
  it.each([
    ["1", 1, 1],
    ["largest INTEGER of RFC 5545", 2_147_483_647, 2_147_483_647],
    ["above it", 2_147_483_648, undefined],
    ["0", 0, undefined],
    ["negative", -1, undefined],
    ["fraction", 1.5, undefined],
    ["text with a line break", "1\r\nSUMMARY:Falsch", undefined],
  ])(
    "%s: the entry stays, an invalid count is dropped",
    (_name, value, kept) => {
      const [entry] = restore({
        personalDeadlines: [{ ...OLD_ENTRY, revision: value }],
      }).getState().personalDeadlines;
      expect(entry).toMatchObject(OLD_ENTRY);
      expect(entry.revision).toBe(kept);
    },
  );
});
