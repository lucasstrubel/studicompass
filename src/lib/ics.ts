import { APP_NAME, DEMO_NOW } from "@/config/demo";
import type { AgendaItem, Deadline } from "@/domain/types";
import { CHANNEL_LABELS } from "@/domain/channels";
import { zonedInstant } from "./zoned-time";

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/** RFC 5545 §3.3.11: escapes separators and line breaks; other control characters except tab are not allowed. */
function escapeText(value: string) {
  return value
    .replaceAll("\\", "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/[^\P{Cc}\t]/gu, "")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,");
}
function utc(value: string | Date) {
  return new Date(value)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}
/** RFC 5545 §3.1: 75 octets per physical line; never split a UTF-8 character. */
function fold(value: string) {
  let line = "";
  let bytes = 0;
  const lines: string[] = [];
  const encoder = new TextEncoder();
  for (const character of value) {
    const size = encoder.encode(character).length;
    if (bytes + size > 75) {
      lines.push(line);
      line = " ";
      bytes = 1;
    }
    line += character;
    bytes += size;
  }
  return [...lines, line].join("\r\n");
}
/** A start without a time begins at German midnight, not at midnight UTC. */
function startInstant(value: string) {
  return DATE_ONLY.test(value)
    ? (zonedInstant(value, "00:00") ?? value)
    : value;
}
function followingDay(value: string) {
  return new Date(Date.parse(`${value}T00:00:00Z`) + 86400000)
    .toISOString()
    .slice(0, 10)
    .replaceAll("-", "");
}

/**
 * RFC 5545: timed deadlines are UTC instants; date-only deadlines are inclusive all-day events. The due date
 * decides which of the two, and the start follows, because DTSTART and DTEND must have the same type.
 */
export function deadlinesToIcs(deadlines: (Deadline | AgendaItem)[]): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${escapeText(APP_NAME)}//Demo//DE`,
    "CALSCALE:GREGORIAN",
  ];
  for (const deadline of deadlines) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${encodeURIComponent(deadline.id)}@studicompass.example`,
      `DTSTAMP:${utc(DEMO_NOW)}`,
    );
    // RFC 5546 §2.1.5: a higher SEQUENCE marks the newer version of the same UID; missing means 0.
    if ("revision" in deadline && deadline.revision)
      lines.push(`SEQUENCE:${deadline.revision}`);
    if (DATE_ONLY.test(deadline.dueAt)) {
      lines.push(
        `DTSTART;VALUE=DATE:${(deadline.startsAt ?? deadline.dueAt).slice(0, 10).replaceAll("-", "")}`,
        `DTEND;VALUE=DATE:${followingDay(deadline.dueAt)}`,
      );
    } else if (deadline.startsAt)
      lines.push(
        `DTSTART:${utc(startInstant(deadline.startsAt))}`,
        `DTEND:${utc(deadline.dueAt)}`,
      );
    else lines.push(`DTSTART:${utc(deadline.dueAt)}`);
    lines.push(
      `SUMMARY:${escapeText(deadline.title)}`,
      `DESCRIPTION:${escapeText(
        deadline.channel
          ? `Beispiel – ${APP_NAME} Demo. Kanal: ${CHANNEL_LABELS[deadline.channel]}. Verbindlich sind die Angaben im Originalsystem.`
          : `Eigener Eintrag in ${APP_NAME} (Demo).`,
      )}`,
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
  }
  return [...lines, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}

export function downloadDeadlines(
  deadlines: (Deadline | AgendaItem)[],
  filename = "studienfristen.ics",
) {
  const url = URL.createObjectURL(
    new Blob([deadlinesToIcs(deadlines)], {
      type: "text/calendar;charset=utf-8",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
