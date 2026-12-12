import { describe, expect, it } from "vitest";
import { DEMO_NOW } from "@/config/demo";
import { createMockServices } from "@/services/mock";
import type { PosData } from "@/services/types";
import { createDemoStore } from "./demo-store";

/**
 * withdrawExam checks its input before it simulates a withdrawal (ADR 0006). Boundary values of the
 * withdrawal deadline relative to DEMO_NOW (25.01.2027, 19:30 CET), derived from StuPO § 7 Abs. 2 and the
 * rule „Abmeldung bis zum Ende der Frist“. The POS service is replaced through dependency injection
 * (ADR 0001), so every case gets its own deadline without changing the dummy data.
 */
const EXAM_ID = "e-pr2-ws26";

async function storeWithDeadline(deadline: string | undefined) {
  const services = createMockServices({ latencyMs: 0 });
  const load = services.pos.load;
  services.pos = {
    async load(): Promise<PosData> {
      const data = await load();
      const exam = data.exams.find((entry) => entry.id === EXAM_ID);
      if (!exam) throw new Error("Fixture exam missing");
      if (deadline === undefined) delete exam.withdrawalDeadline;
      else exam.withdrawalDeadline = deadline;
      return data;
    },
  };
  const store = createDemoStore(services);
  await store.getState().hydrate();
  return store;
}

const offset = (minutes: number) =>
  new Date(DEMO_NOW.getTime() + minutes * 60_000).toISOString();

describe("withdrawExam: boundaries of the withdrawal deadline", () => {
  it.each([
    ["one day after now", offset(24 * 60), true],
    ["one minute after now", offset(1), true],
    ["exactly now (the deadline is still open)", DEMO_NOW.toISOString(), true],
    ["one minute before now (expired)", offset(-1), false],
    ["one day before now", offset(-24 * 60), false],
  ])("deadline %s → %s", async (_label, deadline, expected) => {
    const store = await storeWithDeadline(deadline);
    expect(store.getState().withdrawExam(EXAM_ID)).toBe(expected);
    expect(store.getState().withdrawnExamIds.includes(EXAM_ID)).toBe(expected);
    expect(store.getState().snapshot !== null).toBe(expected);
  });

  it.each([
    ["missing (retake by office, DR-15)", undefined],
    ["not a date", "Ende Januar"],
    ["an impossible date", "2027-13-45T23:59:00+01:00"],
  ])("deadline %s → rejected", async (_label, deadline) => {
    const store = await storeWithDeadline(deadline);
    expect(store.getState().withdrawExam(EXAM_ID)).toBe(false);
    expect(store.getState().snapshot).toBeNull();
  });
});

describe("withdrawExam: invalid exams", () => {
  it("rejects an unknown exam, an exam that is not registered and a second withdrawal", async () => {
    const store = await storeWithDeadline(offset(60));
    expect(store.getState().withdrawExam("e-unknown")).toBe(false);
    expect(store.getState().withdrawExam("e-ei-ws25")).toBe(false);
    expect(store.getState().withdrawExam(EXAM_ID)).toBe(true);
    expect(store.getState().withdrawExam(EXAM_ID)).toBe(false);
  });

  it("rejects every withdrawal before the POS data has loaded", () => {
    const store = createDemoStore(createMockServices({ latencyMs: 0 }));
    expect(store.getState().withdrawExam(EXAM_ID)).toBe(false);
  });
});
