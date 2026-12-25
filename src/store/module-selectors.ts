import { memoize } from "./memoize";
import { selectAcademicState } from "./selectors";
import type { DemoState } from "./state";
import { examAdmission } from "@/domain/coursework";
import { passedModuleRecords } from "@/domain/progress";
import { compare } from "@/domain/terms";
import type {
  ExamAdmission,
  ExamRecord,
  Module,
  MoodleProgress,
} from "@/domain/types";

export interface CurrentExam {
  exam: ExamRecord;
  module: Module;
  progress: MoodleProgress | null;
}

/** Exams of the current semester that are registered or (simulated) withdrawn, by exam date. */
function currentExams(state: DemoState): CurrentExam[] {
  const academic = selectAcademicState(state);
  if (!academic) return [];
  const progress = state.resources.moodle.data?.progress ?? [];
  return academic.exams
    .filter(
      (exam) =>
        compare(exam.term, academic.currentTerm) === 0 &&
        (exam.status === "registered" || exam.status === "withdrawn"),
    )
    .flatMap((exam) => {
      const module = academic.modules.find((item) => item.id === exam.moduleId);
      if (!module) return [];
      return [
        {
          exam,
          module,
          progress:
            progress.find((item) => item.moduleId === module.id) ?? null,
        },
      ];
    })
    .sort((left, right) =>
      (left.exam.date ?? "").localeCompare(right.exam.date ?? ""),
    );
}

export const selectCurrentExams = memoize(currentExams);

/** Admission to a module's exam from the entered Prüfungsvorleistungen (DR-13, P5-13). */
export function selectAdmission(
  state: DemoState,
  moduleId: string,
): ExamAdmission {
  return examAdmission(
    state.coursework.filter((item) => item.moduleId === moduleId),
  );
}

export function selectPassedModuleCount(state: DemoState) {
  return passedModuleRecords(selectAcademicState(state)?.exams ?? []).size;
}

/** The exam that describes a module: the passing one, otherwise the latest. */
export function moduleRecord(
  exams: ExamRecord[],
  module: Module,
): ExamRecord | null {
  const own = exams.filter((exam) => exam.moduleId === module.id);
  return passedModuleRecords(own).get(module.id) ?? own.at(-1) ?? null;
}

export function selectModuleRecord(state: DemoState, module: Module) {
  return moduleRecord(selectAcademicState(state)?.exams ?? [], module);
}
