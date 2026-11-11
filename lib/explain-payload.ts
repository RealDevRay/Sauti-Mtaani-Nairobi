import type { Poll } from "./polls";
import type { PollAggregate } from "./aggregates";
import type { ExplainerInput, ExplainerLang } from "./ai/results-explainer";
import { optionLabel, pollTitle, questionPrompt } from "./poll-lang";

/** Build resident explainer input from already-public aggregate rows (no identity). */
export function buildExplainerInput(
  poll: Poll,
  agg: PollAggregate,
  lang: ExplainerLang,
  ward: { name: string; constituency: string } | null
): ExplainerInput {
  return {
    pollTitle: pollTitle(poll, lang),
    acceptedCount: agg.acceptedCount,
    lang,
    wardName: ward?.name ?? null,
    constituency: ward?.constituency ?? null,
    choices: poll.questions
      .filter((q) => q.type === "single_choice" || q.type === "multi_choice")
      .map((q) => ({
        prompt: questionPrompt(q, lang),
        options: q.options.map((o) => {
          const found = agg.choiceCounts.find((c) => c.questionId === q.id && c.optionId === o.id);
          return { label: optionLabel(o, lang), count: found?.suppressed ?? null };
        }),
      })),
    ratings: poll.questions
      .filter((q) => q.type === "star_rating" || q.type === "emoji_scale")
      .map((q) => ({
        prompt: questionPrompt(q, lang),
        values: [1, 2, 3, 4, 5].map((v) => {
          const found = agg.ratingCounts.find((r) => r.questionId === q.id && r.ratingValue === v);
          return { value: v, count: found?.suppressed ?? null };
        }),
      })),
    themes: agg.themes.map((t) => ({ displayName: t.displayName, count: t.n })),
  };
}
