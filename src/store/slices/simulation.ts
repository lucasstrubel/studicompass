import { DEMO_NOW } from "@/config/demo";
import { projectPlan } from "@/domain/projection";
import { selectAcademicState } from "../selectors";
import type { DemoState, SimulationSnapshot, SliceApi } from "../state";

type SimulationSlice = Pick<
  DemoState,
  | "snapshot"
  | "whatIf"
  | "withdrawExam"
  | "undo"
  | "confirmAttend"
  | "setWhatIf"
  | "clearWhatIf"
>;

/** Simulated actions with an undo point (ADR 0006) and the what-if plan; nothing leaves the store. */
export function createSimulationSlice({ set, get }: SliceApi): SimulationSlice {
  const snapshot = (): SimulationSnapshot => ({
    withdrawnExamIds: [...get().withdrawnExamIds],
    confirmedExamIds: [...get().confirmedExamIds],
  });
  return {
    snapshot: null,
    whatIf: [],
    withdrawExam(id) {
      const exam = get().resources.pos.data?.exams.find(
        (item) => item.id === id,
      );
      const deadline = exam?.withdrawalDeadline
        ? Date.parse(exam.withdrawalDeadline)
        : NaN;
      if (
        !exam ||
        exam.status !== "registered" ||
        get().withdrawnExamIds.includes(id) ||
        !Number.isFinite(deadline) ||
        deadline < DEMO_NOW.getTime()
      )
        return false;
      set({
        snapshot: snapshot(),
        withdrawnExamIds: [...get().withdrawnExamIds, id],
        confirmedExamIds: get().confirmedExamIds.filter((item) => item !== id),
        whatIf: [],
      });
      return true;
    },
    undo() {
      const saved = get().snapshot;
      if (saved) set({ ...saved, snapshot: null, whatIf: [] });
    },
    confirmAttend(id) {
      const exam = get().resources.pos.data?.exams.find(
        (item) => item.id === id,
      );
      if (
        !exam ||
        exam.status !== "registered" ||
        get().withdrawnExamIds.includes(id)
      )
        return false;
      set({
        snapshot: snapshot(),
        confirmedExamIds: [...new Set([...get().confirmedExamIds, id])],
      });
      return true;
    },
    setWhatIf(overrides) {
      const state = selectAcademicState(get());
      if (!state) throw new Error("Lade zuerst die Beispieldaten.");
      projectPlan(state, overrides);
      set({ whatIf: structuredClone(overrides) });
    },
    clearWhatIf: () => set({ whatIf: [] }),
  };
}
