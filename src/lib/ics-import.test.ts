import ICAL from "ical.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { deadlines } from "@/data/deadlines";
import type { AgendaItem } from "@/domain/types";
import { toDueAt } from "@/features/deadlines/deadline-input";
import { deadlinesToIcs } from "./ics";

/**
 * Reads the export back the way a calendar app does. The parser is ical.js, which Thunderbird uses, so a
 * mistake in our own reading of RFC 5545 cannot hide in both the writer and the test.
 */
function importIcs(ics: string) {
  return ICAL.Component.fromString(ics)
    .getAllSubcomponents("vevent")
    .map((component) => new ICAL.Event(component));
}
function importOne(item: Partial<AgendaItem>) {
  const events = importIcs(
    deadlinesToIcs([
      {
        id: "own-1",
        title: "Abgabe",
        dueAt: "2027-02-15",
        type: "Abgabe",
        origin: "personal",
        ...item,
      },
    ]),
  );
  expect(events).toHaveLength(1);
  return events[0];
}
/** What a calendar app shows on a device in Germany. */
function germanTime(time: ICAL.Time) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Berlin",
    dateStyle: "short",
    timeStyle: "short",
  }).format(time.toJSDate());
}

afterEach(() => vi.unstubAllEnvs());

describe("ICS read back by a calendar parser: all deadlines of the demo", () => {
  const events = importIcs(deadlinesToIcs(deadlines));

  it("finds every deadline once, with its title and a unique UID", () => {
    expect(events.map((event) => event.summary)).toEqual(
      deadlines.map((deadline) => deadline.title),
    );
    expect(new Set(events.map((event) => event.uid)).size).toBe(
      deadlines.length,
    );
  });
  it.each(deadlines.map((deadline, index) => ({ deadline, index })))(
    "$deadline.id keeps its due date",
    ({ deadline, index }) => {
      const event = events[index];
      if (deadline.dueAt.length === 10) {
        expect(event.startDate.isDate).toBe(true);
        expect(event.startDate.toString()).toBe(
          deadline.startsAt ?? deadline.dueAt,
        );
        // DTEND is exclusive: the last day shown is the due date.
        const lastDay = event.endDate.clone();
        lastDay.adjust(-1, 0, 0, 0);
        expect(lastDay.toString()).toBe(deadline.dueAt);
      } else {
        expect(event.startDate.isDate).toBe(false);
        expect(germanTime(event.endDate)).toBe(
          deadline.dueAt.slice(0, 16).replace("T", " "),
        );
      }
    },
  );
  it("contains single events only, the app knows no recurring deadlines", () => {
    expect(events.some((event) => event.isRecurring())).toBe(false);
  });
  it("gives a deadline the same UID alone and in the full export, so apps can recognise it", () => {
    const [single] = importIcs(deadlinesToIcs([deadlines[3]]));
    expect(single.uid).toBe(events[3].uid);
  });
});

describe("ICS read back: time zones", () => {
  it.each([
    ["winter", "2027-01-26", "23:59", "2027-01-26T22:59:00Z"],
    ["summer", "2027-07-01", "23:59", "2027-07-01T21:59:00Z"],
    [
      "last minute before the spring change",
      "2027-03-28",
      "01:59",
      "2027-03-28T00:59:00Z",
    ],
    [
      "first minute after the spring change",
      "2027-03-28",
      "03:00",
      "2027-03-28T01:00:00Z",
    ],
    [
      "evening of the autumn change",
      "2027-10-31",
      "23:59",
      "2027-10-31T22:59:00Z",
    ],
    [
      "just after midnight, still the day before in UTC",
      "2027-07-01",
      "00:30",
      "2027-06-30T22:30:00Z",
    ],
    ["New Year's Eve", "2027-12-31", "23:59", "2027-12-31T22:59:00Z"],
  ])("own entry, %s: %s %s", (_name, date, time, instant) => {
    const event = importOne({ dueAt: toDueAt(date, time)! });
    expect(event.startDate.toJSDate()).toEqual(new Date(instant));
    expect(germanTime(event.startDate)).toBe(`${date} ${time}`);
  });
  it.each(["Pacific/Kiritimati", "America/Los_Angeles"])(
    "writes the same file on a device in %s",
    (timeZone) => {
      const items = [
        ...deadlines,
        { ...deadlines[0], startsAt: "2027-01-25" },
        { ...deadlines[6], startsAt: "2027-02-14T08:00:00+01:00" },
      ];
      const expected = deadlinesToIcs(items);
      const before = new Date(0).getTimezoneOffset();
      vi.stubEnv("TZ", timeZone);
      // Guard: without a real change of the zone the comparison would prove nothing.
      expect(new Date(0).getTimezoneOffset()).not.toBe(before);
      expect(deadlinesToIcs(items)).toBe(expected);
    },
  );
});

describe("ICS read back: all-day entries", () => {
  it.each([
    ["ordinary day", "2027-02-15", "2027-02-16"],
    ["leap day", "2028-02-29", "2028-03-01"],
    ["28 February without a leap day", "2027-02-28", "2027-03-01"],
    ["year end", "2027-12-31", "2028-01-01"],
    ["spring change (23 hours)", "2027-03-28", "2027-03-29"],
    ["autumn change (25 hours)", "2027-10-31", "2027-11-01"],
  ])("%s: %s", (_name, dueAt, end) => {
    const event = importOne({ dueAt });
    expect(event.startDate.isDate).toBe(true);
    expect(event.startDate.toString()).toBe(dueAt);
    expect(event.endDate.toString()).toBe(end);
  });
});

describe("ICS read back: periods that mix a day and a time", () => {
  it("starts with a time, ends with a day: all-day from the first to the last day", () => {
    const item = {
      startsAt: "2027-01-26T08:00:00+01:00",
      dueAt: "2027-01-28",
    };
    const event = importOne(item);
    expect(event.startDate.isDate).toBe(true);
    expect(event.startDate.toString()).toBe("2027-01-26");
    expect(event.endDate.toString()).toBe("2027-01-29");
    // ical.js forgives a time in a DATE value, RFC 5545 §3.3.4 does not.
    expect(deadlinesToIcs([{ ...deadlines[0], ...item }])).toContain(
      "DTSTART;VALUE=DATE:20270126\r\n",
    );
  });
  it("starts with a day, ends with a time: from German midnight to the deadline", () => {
    const event = importOne({
      startsAt: "2027-05-10",
      dueAt: "2027-05-24T12:00:00+02:00",
    });
    expect(germanTime(event.startDate)).toBe("2027-05-10 00:00");
    expect(germanTime(event.endDate)).toBe("2027-05-24 12:00");
  });
});

describe("ICS read back: titles that could break the file", () => {
  it.each([
    ["separators", "Abgabe; Teil 1, 2: \\n ist kein Umbruch"],
    ["quotes and a property name", 'DTSTART:20200101 "alt"'],
    ["long, folded inside umlauts and emoji", "Prüfungsübung 😀 ".repeat(20)],
  ])("%s: the title arrives unchanged, the date too", (_name, title) => {
    const event = importOne({ title });
    expect(event.summary).toBe(title);
    expect(event.startDate.toString()).toBe("2027-02-15");
  });
  it("drops control characters, which RFC 5545 forbids in text, and keeps the tab", () => {
    const title = "Ab\u0000ga\u0007be\u007f\tBlatt\u000b 5";
    const ics = deadlinesToIcs([{ ...deadlines[0], title }]);
    expect(ics.replaceAll("\r\n", "")).not.toMatch(/[^\P{Cc}\t]/u);
    expect(importOne({ title }).summary).toBe("Abgabe\tBlatt 5");
  });
});
