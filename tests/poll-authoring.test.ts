import { describe, it, expect } from "vitest";
import {
  QUESTION_TYPES,
  createPollDraft,
  createQuestionDraft,
  validateDraft,
  moveItem,
  withQuestionType,
  toggleAllowOther,
  toCreatePayload,
  draftSummary,
  needsOptions,
  OTHER_OPTION_LABEL,
} from "../lib/polls-authoring";
import { authoringQuestionSchema, pollCreateWithQuestionsSchema } from "../lib/validation";

function validDraft() {
  const draft = createPollDraft();
  draft.title = "What should Nairobi prioritise?";
  draft.questions = [
    {
      ...createQuestionDraft("single_choice"),
      prompt: "Which issue matters most to you?",
      options: ["Water", "Roads & drainage"],
    },
    {
      ...createQuestionDraft("open_text"),
      prompt: "Anything else you want to tell us?",
      isRequired: false,
    },
  ];
  return draft;
}

describe("poll authoring draft validation", () => {
  it("accepts a complete draft of every supported question type", () => {
    const draft = validDraft();
    draft.questions = QUESTION_TYPES.map((type) => ({
      ...createQuestionDraft(type),
      prompt: `Question about ${type}?`,
      options: needsOptions(type) ? ["Water", "Roads"] : [],
      maxChoices: type === "multi_choice" ? 2 : null,
      allowOther: type === "single_choice",
    }));
    expect(validateDraft(draft)).toEqual({ ok: true });
  });

  it("rejects a choice question with fewer than 2 options", () => {
    const draft = validDraft();
    draft.questions[0].options = ["Water"];
    const result = validateDraft(draft);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.some((e) => e.field.endsWith(":options"))).toBe(true);
  });

  it("rejects duplicate options case-insensitively", () => {
    const draft = validDraft();
    draft.questions[0].options = ["Water", "water"];
    expect(validateDraft(draft).ok).toBe(false);
  });

  it("rejects multi-choice maxChoices larger than the option count", () => {
    const draft = validDraft();
    draft.questions[0].type = "multi_choice";
    draft.questions[0].maxChoices = 5;
    expect(validateDraft(draft).ok).toBe(false);
  });

  it("rejects short titles and prompts with actionable messages", () => {
    const draft = validDraft();
    draft.title = "abc";
    draft.questions[0].prompt = "hi";
    const result = validateDraft(draft);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.length).toBe(2);
  });
});

describe("draft helpers", () => {
  it("moveItem is immutable and clamps out-of-range targets", () => {
    const list = ["a", "b", "c"];
    expect(moveItem(list, 0, 2)).toEqual(["b", "c", "a"]);
    expect(list).toEqual(["a", "b", "c"]);
    expect(moveItem(list, 5, 0)).toEqual(list);
    expect(moveItem(list, 1, 99)).toEqual(["a", "c", "b"]);
  });

  it("switching type drops options that no longer apply", () => {
    const q = createQuestionDraft("single_choice");
    q.options = ["Water", "Roads"];
    const asRating = withQuestionType(q, "star_rating");
    expect(asRating.options).toEqual([]);
    expect(asRating.maxChoices).toBeNull();
    const backToChoice = withQuestionType(asRating, "multi_choice");
    expect(backToChoice.options).toEqual(["", ""]);
    expect(backToChoice.maxChoices).toBe(3);
  });

  it("allowOther adds and removes exactly one auto Other row", () => {
    const q = createQuestionDraft("single_choice");
    q.options = ["Water", "Roads"];
    const withOther = toggleAllowOther(q, true);
    expect(withOther.options).toEqual(["Water", "Roads", OTHER_OPTION_LABEL]);
    const withoutOther = toggleAllowOther(withOther, false);
    expect(withoutOther.options).toEqual(["Water", "Roads"]);
    expect(withoutOther.allowOther).toBe(false);
  });

  it("payload shaping trims, filters blanks and disables maxChoices for non-multi", () => {
    const draft = validDraft();
    draft.questions[0].options = [" Water ", "", "Roads"];
    draft.questions[0].maxChoices = 9; // invalid for single_choice; must not ship
    const payload = toCreatePayload(draft);
    expect(payload.questions[0].options).toEqual([{ label: "Water" }, { label: "Roads" }]);
    expect(payload.questions[0].maxChoices).toBeNull();
    expect(payload.questions[1].options).toEqual([]);
  });

  it("draftSummary mentions required/optional counts and perennial state", () => {
    const draft = validDraft();
    expect(draftSummary(draft)).toBe("2 questions · 1 required · 1 optional");
    draft.isPerennial = true;
    expect(draftSummary(draft)).toContain("open all year");
  });
});

describe("server-side authoring schema mirrors the client rules", () => {
  it("accepts the payload produced by toCreatePayload", () => {
    expect(pollCreateWithQuestionsSchema.safeParse(toCreatePayload(validDraft())).success).toBe(true);
  });

  it("rejects a choice question with a single option", () => {
    const payload = toCreatePayload(validDraft());
    payload.questions[0].options = [{ label: "Water" }];
    expect(pollCreateWithQuestionsSchema.safeParse(payload).success).toBe(false);
  });

  it("rejects options on a rating question", () => {
    const payload = toCreatePayload(validDraft());
    (payload.questions[1] as unknown as { options: unknown[] }).options = [{ label: "x" }];
    expect(authoringQuestionSchema.safeParse(payload.questions[1]).success).toBe(false);
  });

  it("rejects maxChoices on a non-multi-choice question", () => {
    const payload = toCreatePayload(validDraft());
    payload.questions[0].maxChoices = 2;
    expect(pollCreateWithQuestionsSchema.safeParse(payload).success).toBe(false);
  });

  it("rejects an unknown question type and an empty question list", () => {
    expect(
      authoringQuestionSchema.safeParse({ type: "ranked", prompt: "Is this valid here?", options: [] }).success
    ).toBe(false);
    expect(
      pollCreateWithQuestionsSchema.safeParse({ ...toCreatePayload(validDraft()), questions: [] }).success
    ).toBe(false);
  });
});

