import { getPublicAggregate } from "../aggregates";
import { getStaffThreshold } from "../threshold";
import { listPolls } from "../polls";
import { METHODOLOGY_TEXT } from "../consent";
import { getEnv } from "../env";
import { assertExportSafeDto } from "../exports";

/**
 * Combined report data assembly. Owns no formatting and no AI.
 *
 * Privacy: input is only listPolls metadata + already-suppressed aggregates
 * from getPublicAggregate — never raw text, identity, or digests. The
 * assembled DTO is passed through assertExportSafeDto before returning,
 * the same guarantee as the CSV/JSON export path.
 */

/** null = suppressed (1-9 responses). 0 = genuinely nobody chose this. */
export interface ReportCell {
  label: string;
  count: number | null;
}

export interface ReportQuestion {
  questionId: string;
  prompt: string;
  type: "single_choice" | "multi_choice" | "star_rating" | "emoji_scale" | "open_text";
  choices: ReportCell[];
  ratings: { value: number; count: number | null }[];
}

export interface ReportPollSection {
  pollId: string;
  title: string;
  status: "live" | "closed";
  isNgaaf: boolean;
  acceptedCount: number;
  questions: ReportQuestion[];
  demographics: {
    dimension: "ward" | "age_band" | "gender" | "constituency";
    key: string;
    count: number | null;
  }[];
  themes: { slug: string; displayName: string; count: number | null }[];
}

export interface CombinedReportData {
  generatedAt: string;
  suppressionThreshold: number;
  controllerName: string;
  methodology: string;
  totals: { polls: number; acceptedResponses: number };
  polls: ReportPollSection[];
}

/**
 * Build the combined report for all live/closed polls, or — when `include` is
 * given — only the polls whose ids appear in it. Unknown/invalid ids in the
 * filter simply never match (they cannot inject drafts or nonexistent rows),
 * and the totals reflect only the included polls.
 */
export async function buildCombinedReportData(threshold?: number, include?: string[]): Promise<CombinedReportData> {
  // Staff-tier default (lower than the public tier) so vital internal briefings
  // generate during pilots; the threshold prints on every page of the output.
  const t = threshold ?? (await getStaffThreshold()).valueOf();
  const all = await listPolls();
  const filter = include && include.length > 0 ? new Set(include) : null;
  const polls = filter ? all.filter((p) => filter.has(p.id)) : all;
  // Aggregates are independent per poll, so fetch them concurrently — the
  // combined report previously serialized one slow round-trip chain per poll
  // (5 polls ≈ 18s on a distant Supabase region), which alone can exceed the
  // serverless function time limit and surface as an opaque HTTP 500.
  const aggregates = await Promise.all(
    polls.map(async (poll) => {
      try {
        return { poll, agg: await getPublicAggregate(poll.id, t) };
      } catch {
        // One poll with an unreadable aggregate must not kill the whole
        // briefing document (previously a single throw -> HTTP 500 for both
        // PDF and DOCX). Skip it; totals below reflect included polls only.
        return { poll, agg: null };
      }
    })
  );
  const sections: ReportPollSection[] = [];
  let acceptedResponses = 0;
  for (const { poll, agg } of aggregates) {
    // A draft poll legitimately has no aggregate — skip rather than throw.
    if (!agg) continue;
    acceptedResponses += agg.acceptedCount;
    sections.push({
      pollId: poll.id,
      title: poll.title,
      status: poll.status as "live" | "closed",
      isNgaaf: Boolean(poll.ngaaf),
      acceptedCount: agg.acceptedCount,
      questions: poll.questions.map((q) => ({
        questionId: q.id,
        prompt: q.prompt,
        type: q.type,
        choices: q.options.map((o) => {
          const found = agg.choiceCounts.find(
            (c) => c.questionId === q.id && c.optionId === o.id
          );
          return { label: o.label, count: found ? found.suppressed : 0 };
        }),
        ratings:
          q.type === "star_rating" || q.type === "emoji_scale"
            ? [1, 2, 3, 4, 5].map((v) => {
                const found = agg.ratingCounts.find(
                  (r) => r.questionId === q.id && r.ratingValue === v
                );
                return { value: v, count: found ? found.suppressed : 0 };
              })
            : [],
      })),
      demographics: agg.demographicBreakdown.map((d) => ({
        dimension: d.dimension,
        key: d.key,
        count: d.n,
      })),
      themes: agg.themes.map((t) => ({ slug: t.slug, displayName: t.displayName, count: t.n })),
    });
  }
  let controllerName = "Office of the Nairobi Woman Representative";
  try {
    controllerName = getEnv().NEXT_PUBLIC_CONTROLLER_NAME;
  } catch {
    // Unconfigured env in tests/preview: keep the default above.
  }
  const data: CombinedReportData = {
    generatedAt: new Date().toISOString(),
    suppressionThreshold: t,
    controllerName,
    methodology: METHODOLOGY_TEXT,
    totals: { polls: sections.length, acceptedResponses },
    polls: sections,
  };
  assertExportSafeDto(data);
  return data;
}
