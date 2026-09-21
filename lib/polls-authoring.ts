/**
 * Poll authoring logic (pure, dependency-free).
 *
 * Extracted from the admin UI so validation, ordering and payload shaping can be
 * unit-tested in Node without a DOM (see tests/poll-authoring.test.ts). The admin
 * form and POST /api/admin/polls both use these rules, so the client mirror and
 * the server Zod schema cannot drift apart.
 */

export const QUESTION_TYPES = [
  "single_choice",
  "multi_choice",
  "star_rating",
  "emoji_scale",
  "open_text",
] as const;

export type QuestionType = (typeof QUESTION_TYPES)[number];

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  single_choice: "Single choice (pick one)",
  multi_choice: "Multiple choice (pick up to N)",
  star_rating: "Star rating (1–5)",
  emoji_scale: "Emoji scale (1–5)",
  open_text: "Open text (written answer)",
};

/** Question types that store a choice list in `question_options`. */
export function needsOptions(type: QuestionType): boolean {
  return type === "single_choice" || type === "multi_choice";
}

export const OTHER_OPTION_LABEL = "Other (please specify)";
export const MAX_QUESTIONS = 20;
export const MAX_OPTIONS = 20;
export const MIN_OPTIONS = 2;
export const MAX_PROMPT_CHARS = 500;
export const MAX_OPTION_CHARS = 120;

export interface QuestionDraft {
  /** Client-only stable key; never sent to the server. */
  key: string;
  type: QuestionType;
  prompt: string;
  isRequired: boolean;
  /** Only meaningful for `multi_choice`. */
  maxChoices: number | null;
  /**
   * When true the builder keeps a real "Other (please specify)" option row, so the
   * existing voting UI and aggregation treat it as a normal option. The DB column
   * `allow_other` is recorded alongside for transparency.
   */
  allowOther: boolean;
  options: string[];
}

export interface PollDraft {
  title: string;
  description: string;
  intro: string;
  isPerennial: boolean;
  questions: QuestionDraft[];
}

let keyCounter = 0;
export function nextDraftKey(prefix = "q"): string {
  keyCounter += 1;
  return `${prefix}-${keyCounter}`;
}

export function createQuestionDraft(
  type: QuestionType = "single_choice",
  overrides: Partial<QuestionDraft> = {}
): QuestionDraft {
  return {
    key: nextDraftKey(),
    type,
    prompt: "",
    isRequired: true,
    maxChoices: type === "multi_choice" ? 3 : null,
    allowOther: false,
    options: needsOptions(type) ? ["", ""] : [],
    ...overrides,
  };
}

export function createPollDraft(): PollDraft {
  return {
    title: "",
    description: "",
    intro: "",
    isPerennial: false,
    questions: [createQuestionDraft("emoji_scale")],
  };
}

/** Immutable move used by the up/down reorder controls (display_order is positional). */
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to) return list.slice();
  if (from < 0 || from >= list.length) return list.slice();
  const target = Math.max(0, Math.min(list.length - 1, to));
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(target, 0, item);
  return next;
}

/** Switching a question's type drops option state that no longer applies. */
export function withQuestionType(q: QuestionDraft, type: QuestionType): QuestionDraft {
  const keepsOptions = needsOptions(type) && q.options.length > 0;
  return {
    ...q,
    type,
    options: needsOptions(type) ? (keepsOptions ? q.options : ["", ""]) : [],
    maxChoices: type === "multi_choice" ? (q.maxChoices ?? 3) : null,
    allowOther: needsOptions(type) ? q.allowOther : false,
  };
}

export function toggleAllowOther(q: QuestionDraft, allow: boolean): QuestionDraft {
  const withoutOther = q.options.filter((o) => o.trim() !== OTHER_OPTION_LABEL);
  return { ...q, allowOther: allow, options: allow ? [...withoutOther, OTHER_OPTION_LABEL] : withoutOther };
}

export interface DraftError {
  /** `title`, or the question's draft key, or `${key}:options`. */
  field: string;
  message: string;
}

export type DraftValidation = { ok: true } | { ok: false; errors: DraftError[] };

function qlabel(q: QuestionDraft): string {
  return `"${q.prompt.trim().length > 0 ? q.prompt.trim().slice(0, 40) : q.type}"`;
}

/** Client-side mirror of the server Zod rules (server remains authoritative). */
export function validateDraft(draft: PollDraft): DraftValidation {
  const errors: DraftError[] = [];
  const title = draft.title.trim();
  if (title.length < 5 || title.length > 200) {
    errors.push({ field: "title", message: "Title must be between 5 and 200 characters." });
  }
  if (draft.questions.length === 0) {
    errors.push({ field: "questions", message: "Add at least one question." });
  }
  if (draft.questions.length > MAX_QUESTIONS) {
    errors.push({ field: "questions", message: `A poll can hold at most ${MAX_QUESTIONS} questions.` });
  }
  for (const q of draft.questions) {
    const prompt = q.prompt.trim();
    if (prompt.length < 5 || prompt.length > MAX_PROMPT_CHARS) {
      errors.push({
        field: q.key,
        message: `Question ${qlabel(q)}: the prompt must be between 5 and ${MAX_PROMPT_CHARS} characters.`,
      });
    }
    if (!needsOptions(q.type)) continue;
    const filled = q.options.map((o) => o.trim()).filter((o) => o.length > 0);
    if (filled.length < MIN_OPTIONS) {
      errors.push({ field: `${q.key}:options`, message: `Question ${qlabel(q)}: add at least ${MIN_OPTIONS} options.` });
    }
    if (filled.length > MAX_OPTIONS) {
      errors.push({ field: `${q.key}:options`, message: `Question ${qlabel(q)}: at most ${MAX_OPTIONS} options.` });
    }
    if (filled.some((o) => o.length > MAX_OPTION_CHARS)) {
      errors.push({
        field: `${q.key}:options`,
        message: `Question ${qlabel(q)}: each option must be ${MAX_OPTION_CHARS} characters or fewer.`,
      });
    }
    const dupes = filled.filter((o, i) => filled.findIndex((x) => x.toLowerCase() === o.toLowerCase()) !== i);
    if (dupes.length > 0) {
      errors.push({ field: `${q.key}:options`, message: `Question ${qlabel(q)}: remove duplicate options.` });
    }
    if (q.type === "multi_choice" && q.maxChoices !== null) {
      if (q.maxChoices < 1 || q.maxChoices > Math.max(filled.length, 1)) {
        errors.push({
          field: q.key,
          message: `Question ${qlabel(q)}: "max choices" must be between 1 and ${Math.max(filled.length, 1)}.`,
        });
      }
    }
  }
  return errors.length === 0 ? { ok: true } : { ok: false, errors };
}

export interface PollCreateQuestionPayload {
  type: QuestionType;
  prompt: string;
  isRequired: boolean;
  maxChoices: number | null;
  allowOther: boolean;
  options: { label: string }[];
}

export interface PollCreatePayload {
  title: string;
  description: string;
  intro: string;
  isPerennial: boolean;
  questions: PollCreateQuestionPayload[];
}

/** Shape the draft into the exact POST /api/admin/polls body (order = display_order). */
export function toCreatePayload(draft: PollDraft): PollCreatePayload {
  return {
    title: draft.title.trim(),
    description: draft.description.trim(),
    intro: draft.intro.trim(),
    isPerennial: draft.isPerennial,
    questions: draft.questions.map((q) => ({
      type: q.type,
      prompt: q.prompt.trim(),
      isRequired: q.isRequired,
      maxChoices: q.type === "multi_choice" ? (q.maxChoices ?? null) : null,
      allowOther: needsOptions(q.type) ? q.allowOther : false,
      options: needsOptions(q.type)
        ? q.options
            .map((o) => o.trim())
            .filter((o) => o.length > 0)
            .map((labelText) => ({ label: labelText }))
        : [],
    })),
  };
}

/** Plain-language summary used in the builder's preview panel. */
export function draftSummary(draft: PollDraft): string {
  const required = draft.questions.filter((q) => q.isRequired).length;
  const optional = draft.questions.length - required;
  const parts = [`${draft.questions.length} question${draft.questions.length === 1 ? "" : "s"}`];
  if (required > 0) parts.push(`${required} required`);
  if (optional > 0) parts.push(`${optional} optional`);
  if (draft.isPerennial) parts.push("open all year");
  return parts.join(" · ");
}
