import { selectAssistantMatch } from "../assistant-selectors";
import type { DemoState, SliceApi } from "../state";

/** Typing indicator of the assistant (0.6–1.2 s). */
export const ASSISTANT_DELAY_MS = 800;

type AssistantSlice = Pick<
  DemoState,
  | "assistantThread"
  | "assistantPending"
  | "askAssistant"
  | "markAssistantHintSeen"
>;

/** The assistant conversation: question, short delay, answer from the catalog (ADR 0002). */
export function createAssistantSlice({ set, get }: SliceApi): {
  slice: AssistantSlice;
  cancel: () => void;
} {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    slice: {
      assistantThread: [],
      assistantPending: null,
      askAssistant(question, id) {
        const text = question.trim();
        if (!text || get().assistantPending) return;
        const message = {
          question: text,
          id: id ?? selectAssistantMatch(get(), text),
        };
        set({ assistantPending: message });
        timer = setTimeout(() => {
          set((state) => ({
            assistantThread: [...state.assistantThread, message],
            assistantPending: null,
          }));
        }, ASSISTANT_DELAY_MS);
      },
      markAssistantHintSeen: () => set({ assistantHintSeen: true }),
    },
    cancel() {
      clearTimeout(timer);
    },
  };
}
