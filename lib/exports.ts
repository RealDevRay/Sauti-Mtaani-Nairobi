import type { PollAggregate } from "./aggregates";

/** Explicit aggregate DTOs — never serialize arbitrary DB rows. */
export interface PublicExport {
  exportedAt: string;
  pollId: string;
  pollTitle: string;
  acceptedCount: number;
  methodology: string;
  choiceDistributions: {
    questionId: string;
    prompt: string;
    options: { optionId: string; label: string; count: number | null }[];
  }[];
  ratingDistributions: {
    questionId: string;
    prompt: string;
    ratings: { value: number; count: number | null }[];
  }[];
  themes: { slug: string; displayName: string; count: number | null }[];
}

const FORBIDDEN = [
  "voter",
  "first_name",
  "firstname",
  "ip_digest",
  "browser_digest",
  "consent_timestamp",
  "auth",
  "raw_ip",
  "fingerprint",
  "security",
];

export function assertExportSafe(json: string) {
  const lower = json.toLowerCase();
  for (const f of FORBIDDEN) {
    if (lower.includes(f)) {
      throw new Error(`Export contains forbidden field pattern: ${f}`);
    }
  }
}

export function toCsv(exp: PublicExport): string {
  const lines = [
    "section,question,option_or_value,count",
    ...exp.choiceDistributions.flatMap((q) =>
      q.options.map((o) =>
        [
          "choice",
          `"${q.prompt.replace(/"/g, '""')}"`,
          `"${o.label.replace(/"/g, '""')}"`,
          o.count === null ? "suppressed" : String(o.count),
        ].join(",")
      )
    ),
    ...exp.ratingDistributions.flatMap((q) =>
      q.ratings.map((r) =>
        ["rating", `"${q.prompt.replace(/"/g, '""')}"`, String(r.value), r.count === null ? "suppressed" : String(r.count)].join(",")
      )
    ),
    ...exp.themes.map((t) =>
      ["theme", `"${t.displayName.replace(/"/g, '""')}"`, t.slug, t.count === null ? "suppressed" : String(t.count)].join(",")
    ),
  ];
  return lines.join("\n");
}

/** Build export DTO from aggregate + poll meta (suppression already applied). */
export function buildPublicExport(
  agg: PollAggregate,
  meta: {
    title: string;
    methodology: string;
    questions: { id: string; prompt: string; options: { id: string; label: string }[] }[];
  }
): PublicExport {
  const exp: PublicExport = {
    exportedAt: new Date().toISOString(),
    pollId: agg.pollId,
    pollTitle: meta.title,
    acceptedCount: agg.acceptedCount,
    methodology: meta.methodology,
    choiceDistributions: meta.questions.map((q) => ({
      questionId: q.id,
      prompt: q.prompt,
      options: q.options.map((o) => {
        const found = agg.choiceCounts.find(
          (c) => c.questionId === q.id && c.optionId === o.id
        );
        return { optionId: o.id, label: o.label, count: found ? found.suppressed : suppressZero() };
      }),
    })),
    ratingDistributions: meta.questions
      .filter((q) => agg.ratingCounts.some((r) => r.questionId === q.id))
      .map((q) => ({
        questionId: q.id,
        prompt: q.prompt,
        ratings: [1, 2, 3, 4, 5].map((v) => {
          const found = agg.ratingCounts.find(
            (r) => r.questionId === q.id && r.ratingValue === v
          );
          return { value: v, count: found ? found.suppressed : suppressZero() };
        }),
      })),
    themes: agg.themes.map((t) => ({ slug: t.slug, displayName: t.displayName, count: t.n })),
  };
  assertExportSafe(JSON.stringify(exp));
  return exp;
}

function suppressZero(): null {
  return null;
}
