import { Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { focusMainContent } from "@/lib/focus";
import { selectUndoableExamId } from "@/store/decision-selectors";
import { selectCurrentExams } from "@/store/module-selectors";
import { useDemoStore } from "@/composition";
import { DemoBadge } from "./DemoBadge";

/**
 * Marks a simulated withdrawal wherever its effects show (overview, timeline) and offers to undo the latest
 * one.
 */
export function WithdrawalNotice() {
  const withdrawn = useDemoStore(selectCurrentExams).filter(
    (item) => item.exam.status === "withdrawn",
  );
  const undoableId = useDemoStore(selectUndoableExamId);
  const undoable = withdrawn.find((item) => item.exam.id === undoableId);
  const undo = useDemoStore((state) => state.undo);
  if (withdrawn.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl bg-status-info-soft p-3 text-status-info-foreground">
      <DemoBadge variant="simulation" className="bg-card" />
      <p className="flex-1 text-body">
        Simulierte Abmeldung:{" "}
        {withdrawn.map((item) => item.module.title).join(", ")}. Im echten
        Betrieb meldest du dich im POS ab.
      </p>
      {undoable && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            undo();
            toast.success(`${undoable.module.title}: Abmeldung zurückgenommen`);
            // The notice and its button disappear; keep the focus on the page.
            focusMainContent();
          }}
        >
          <Undo2 aria-hidden="true" />
          Rückgängig
          {withdrawn.length > 1 && `: ${undoable.module.title}`}
        </Button>
      )}
    </div>
  );
}
