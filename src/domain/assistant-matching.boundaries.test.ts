import { describe, expect, it } from "vitest";
import { matchAssistant, suggestQuestions } from "./assistant-matching";
import type { AssistantEntry } from "./types";

/**
 * Boundaries of the keyword matching (ADR 0002): an answer needs at least two matching keywords and a
 * unique best entry. A synthetic catalog keeps the cases independent of the real catalog's wording.
 */
const entry = (id: string, keywords: string[]): AssistantEntry => ({
  id,
  question: `Frage ${id}`,
  suggested: false,
  keywords,
  shortAnswer: "",
  ruleIds: [],
  officeIds: [],
  actions: [],
  followUpIds: [],
});

const catalog = [
  entry("X-1", ["abmelden", "frist", "pruefung"]),
  entry("X-2", ["wiederholen", "versuch", "pruefung"]),
];

describe("matchAssistant: boundaries of the score", () => {
  it("score 1 (one keyword) is not enough", () => {
    expect(matchAssistant("abmelden", catalog)).toBeNull();
  });

  it("score 2 with a unique best entry answers", () => {
    expect(matchAssistant("abmelden frist", catalog)).toBe("X-1");
  });

  it("score 2 for two entries at once (tie) does not guess", () => {
    expect(matchAssistant("abmelden versuch", catalog)).toBeNull();
  });

  it("a shared keyword does not decide: 2 against 1 answers with the higher score", () => {
    expect(matchAssistant("pruefung frist", catalog)).toBe("X-1");
  });

  it("keywords count once, even when repeated in the question", () => {
    expect(matchAssistant("abmelden abmelden abmelden", catalog)).toBeNull();
  });

  it("only whole words count", () => {
    expect(matchAssistant("abmeldenfrist", catalog)).toBeNull();
  });

  it("punctuation separates words like a space", () => {
    expect(matchAssistant("Abmelden?Frist!", catalog)).toBe("X-1");
  });

  it("an empty catalog never answers", () => {
    expect(matchAssistant("abmelden frist", [])).toBeNull();
  });

  it("a catalog with a single entry answers from score 2, without a runner-up to compare", () => {
    expect(matchAssistant("abmelden frist", [catalog[0]])).toBe("X-1");
    expect(matchAssistant("abmelden", [catalog[0]])).toBeNull();
  });

  it.each(["", "   ", "?!"])(
    "an empty question after normalisation (%j) never answers",
    (question) => {
      expect(matchAssistant(question, catalog)).toBeNull();
    },
  );
});

describe("suggestQuestions: limit", () => {
  it("returns at most `limit` suggestions, best first", () => {
    expect(suggestQuestions("pruefung frist", catalog, 1)).toEqual(["X-1"]);
    expect(suggestQuestions("pruefung", catalog)).toHaveLength(2);
    expect(suggestQuestions("pruefung", catalog, 0)).toEqual([]);
  });
});
