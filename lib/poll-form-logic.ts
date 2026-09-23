import type { PollQuestion } from "./polls";

/**
 * Pure voting-flow logic extracted from `PollForm` so it can be unit-tested in
 * Node without a DOM (this repo has no jsdom/React Testing Library dependency).
 *
 * These helpers MUST mirror `lib/validation.ts` + `lib/submission.ts`, which stay
 * authoritative server-side. A client rule here can only ever surface a friendlier
 * message earlier — it can never widen what the server accepts.
 */

export interface AnswerDraftState {
  choices: Record<string, string[]>;
  ratings: Record<string, number>;
  texts: Record<string, string>;
  /** Free text for "Other (please specify)" per choice question. Optional so
   * older saved drafts without it keep loading. */
  others?: Record<string, string>;
}

export const EMPTY_DRAFT: AnswerDraftState = { choices: {}, ratings: {}, texts: {} };

export function isQuestionAnswered(q: PollQuestion, d: AnswerDraftState): boolean {
  if (q.type === "single_choice" || q.type === "multi_choice") {
    return (d.choices[q.id] ?? []).length > 0;
  }
  if (q.type === "star_rating" || q.type === "emoji_scale") {
    return Boolean(d.ratings[q.id]);
  }
  return (d.texts[q.id] ?? "").trim().length > 0;
}

export interface PollProgress {
  /** Questions with any answer, including optional ones. */
  answered: number;
  total: number;
  requiredAnswered: number;
  requiredTotal: number;
  /** True when every required question has an answer (choice/rating/text filled). */
  allRequiredAnswered: boolean;
  /** 0–100, for the progress bar width. */
  percent: number;
}

export function pollProgress(questions: PollQuestion[], d: AnswerDraftState): PollProgress {
  const total = questions.length;
  let answered = 0;
  let requiredAnswered = 0;
  let requiredTotal = 0;
  for (const q of questions) {
    const done = isQuestionAnswered(q, d);
    if (done) answered += 1;
    if (q.isRequired) {
      requiredTotal += 1;
      if (done) requiredAnswered += 1;
    }
  }
  return {
    answered,
    total,
    requiredAnswered,
    requiredTotal,
    allRequiredAnswered: requiredAnswered === requiredTotal,
    percent: total === 0 ? 100 : Math.round((answered / total) * 100),
  };
}

/**
 * First blocking validation problem, mirroring the rules the current client
 * already enforced: choice questions need a selection and rating questions need a
 * value. Required open-text answers are NOT blocked client-side — an empty string
 * is accepted by the submission service, and adding a stricter client rule would
 * silently change who can submit.
 */
export function requiredValidationError(
  questions: PollQuestion[],
  d: AnswerDraftState
): { questionId: string; prompt: string } | null {
  for (const q of questions) {
    if (!q.isRequired) continue;
    if (q.type === "single_choice" || q.type === "multi_choice") {
      if ((d.choices[q.id] ?? []).length === 0) return { questionId: q.id, prompt: q.prompt };
    } else if (q.type === "star_rating" || q.type === "emoji_scale") {
      if (!d.ratings[q.id]) return { questionId: q.id, prompt: q.prompt };
    }
  }
  return null;
}

export type AnswerPayload =
  | { questionId: string; optionIds: string[]; otherText?: string }
  | { questionId: string; ratingValue: number }
  | { questionId: string; textValue: string };

/** Shape the draft into the POST /api/submissions `answers` array. */
export function buildAnswers(questions: PollQuestion[], d: AnswerDraftState): AnswerPayload[] {
  const answers: AnswerPayload[] = [];
  for (const q of questions) {
    if (q.type === "single_choice" || q.type === "multi_choice") {
      const ids = d.choices[q.id] ?? [];
      if (ids.length === 0 && !q.isRequired) continue;
      // "Other (please specify)" detail travels alongside the choice so the
      // vote is no longer recorded without its specifics (server stores it in
      // response_choices.other_text, max 200 chars).
      const other = (d.others?.[q.id] ?? "").trim().slice(0, 200);
      answers.push(other ? { questionId: q.id, optionIds: ids, otherText: other } : { questionId: q.id, optionIds: ids });
    } else if (q.type === "star_rating" || q.type === "emoji_scale") {
      const rating = d.ratings[q.id];
      if (!rating) {
        if (!q.isRequired) continue;
      } else {
        answers.push({ questionId: q.id, ratingValue: rating });
      }
    } else {
      const text = (d.texts[q.id] ?? "").trim();
      if (!text && !q.isRequired) continue;
      answers.push({ questionId: q.id, textValue: text });
    }
  }
  return answers;
}

/** Questions in the order residents should see them. */
export function orderedQuestions(questions: PollQuestion[]): PollQuestion[] {
  return questions.slice().sort((a, b) => a.displayOrder - b.displayOrder);
}
