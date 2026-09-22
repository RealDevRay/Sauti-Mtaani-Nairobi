import type { PollAggregate } from "./aggregates";

/**
 * Explicit aggregate DTOs — never serialize arbitrary DB rows.
 * `count: null` means suppressed (1-9 responses, hidden to protect privacy).
 * `count: 0` means genuinely zero — nobody chose this option. These are
 * different facts; the report layer and CSV render them differently.
 */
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

/** Identity-shaped *field names*. Compared against object keys, never prose. */
const FORBIDDEN_KEYS = [
  "voter_id",
  "voterid",
  "voter_uuid",
  "first_name",
  "firstname",
  "ip_digest",
  "browser_digest",
  "consent_timestamp",
  "raw_ip",
  "fingerprint",
  "password",
  "token",
  "email",
  "phone",
  "national_id",
];

/** Every digest this codebase produces is sha256 hex. */
const DIGEST_PATTERN = /\b[0-9a-f]{64}\b/i;

function normalizeKey(key: string): string {
  return key.toLowerCase().replace(/[-_\s]/g, "");
}

const NORMALIZED_FORBIDDEN = new Set(FORBIDDEN_KEYS.map(normalizeKey));

/** Recursively assert no object key anywhere in the DTO is identity-shaped. */
export function assertExportSafeDto(value: unknown, path = "$"): void {
  if (Array.isArray(value)) {
    value.forEach((v, i) => assertExportSafeDto(v, `${path}[${i}]`));
    return;
  }
  if (value !== null && typeof value === "object") {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (NORMALIZED_FORBIDDEN.has(normalizeKey(k))) {
        throw new Error(`Export contains forbidden field: ${path}.${k}`);
      }
      assertExportSafeDto(v, `${path}.${k}`);
    }
  }
}

/**
 * Assert a rendered document body carries no digest-shaped value.
 * Matches structure (64-hex digests), never English words — residents and
 * staff are allowed to write "security", "voter" and "authority".
 */
export function assertExportSafe(text: string): void {
  if (DIGEST_PATTERN.test(text)) {
    throw new Error("Export contains digest-shaped value");
  }
}

export function toCsv(exp: PublicExport): string {
  return csvLines(exp).join("\n");
}

/**
 * CSV emitted as individual lines rather than one large string, so a future
 * large dataset can be streamed without building the whole document in memory.
 * `toCsv()` remains the join of this for callers that want a string.
 */
export function csvLines(exp: PublicExport): string[] {
  return [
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
}

const JSON_SECTIONS: (keyof PublicExport)[] = [
  "pollId",
  "pollTitle",
  "acceptedCount",
  "methodology",
  "choiceDistributions",
  "ratingDistributions",
  "themes",
];

/**
 * JSON split into pieces that concatenate into one valid document. Each top-level
 * section is serialized separately so a large export never needs one giant string.
 */
export function jsonChunks(exp: PublicExport): string[] {
  const head = exp.exportedAt;
  const parts: string[] = [`{\n  "exportedAt": ${JSON.stringify(head)}`];
  for (const key of JSON_SECTIONS) {
    parts.push(`,\n  ${JSON.stringify(key)}: ${JSON.stringify(exp[key])}`);
  }
  parts.push("\n}\n");
  return parts;
}

function encoderStream(chunks: string[]): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  let i = 0;
  return new ReadableStream<Uint8Array>({
    pull(controller) {
      if (i >= chunks.length) {
        controller.close();
        return;
      }
      controller.enqueue(encoder.encode(chunks[i]));
      i += 1;
    },
  });
}

/** Chunked CSV response body (suppression already applied upstream). */
export function streamCsv(exp: PublicExport): ReadableStream<Uint8Array> {
  return encoderStream([csvLines(exp).join("\n")]);
}

/** Chunked JSON response body, grouped per top-level section. */
export function streamJson(exp: PublicExport): ReadableStream<Uint8Array> {
  return encoderStream(jsonChunks(exp));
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
    // Absent aggregate row = true 0 (safe to publish, identifies nobody).
    // Present row under threshold = null (suppressed). Same rule for ratings.
    choiceDistributions: meta.questions.map((q) => ({
      questionId: q.id,
      prompt: q.prompt,
      options: q.options.map((o) => {
        const found = agg.choiceCounts.find(
          (c) => c.questionId === q.id && c.optionId === o.id
        );
        return { optionId: o.id, label: o.label, count: found ? found.suppressed : 0 };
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
          return { value: v, count: found ? found.suppressed : 0 };
        }),
      })),
    themes: agg.themes.map((t) => ({ slug: t.slug, displayName: t.displayName, count: t.n })),
  };
  assertExportSafeDto(exp);
  assertExportSafe(JSON.stringify(exp));
  return exp;
}
