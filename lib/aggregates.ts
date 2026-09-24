import { createSupabaseServiceClient } from "./supabase-server";
import { getWardInfo } from "./nairobi-wards";

/** Small-cell suppression: cells below threshold are hidden. */
export function suppressSmallCell(n: number, threshold = 10): number | null {
  return n < threshold ? null : n;
}

function isoDay(d: Date): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

/**
 * Bucket submissions into a fixed, gap-free daily series ending today.
 * Used only for the staff trend sparkline — identity columns are never selected.
 * Exported (and injectable `now`) so it can be unit-tested deterministically.
 */
export function buildDailyTrend(
  rows: { submitted_at: string }[],
  days = 7,
  now: Date = new Date()
): { day: string; n: number }[] {
  const total = Math.max(1, days);
  const base = new Date(now.getTime());
  base.setHours(0, 0, 0, 0);
  const keys: string[] = [];
  for (let i = total - 1; i >= 0; i--) {
    const d = new Date(base.getTime());
    d.setDate(d.getDate() - i);
    keys.push(isoDay(d));
  }
  const counts = new Map<string, number>(keys.map((k) => [k, 0]));
  for (const r of rows ?? []) {
    const parsed = new Date(r.submitted_at);
    if (Number.isNaN(parsed.getTime())) continue;
    const key = isoDay(parsed);
    if (counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return keys.map((k) => ({ day: k, n: counts.get(k) ?? 0 }));
}

export interface ChoiceCount {
  questionId: string;
  optionId: string;
  n: number;
}
export interface RatingCount {
  questionId: string;
  ratingValue: number;
  n: number;
}

export interface PollAggregate {
  pollId: string;
  acceptedCount: number;
  choiceCounts: (ChoiceCount & { suppressed: number | null })[];
  ratingCounts: (RatingCount & { suppressed: number | null })[];
  demographicBreakdown: {
    dimension: "ward" | "age_band" | "gender" | "constituency";
    key: string;
    n: number | null;
  }[];
  themes: { slug: string; displayName: string; n: number | null }[];
}

// Pagination guardrails for the in-memory tallies below: the exact head
// counts never paginate, but ward/age/gender/theme splits are tallied from
// row data, so a single `.limit(5000)` would silently truncate them on a big
// poll. Page until a short page; cap total rows so one huge poll cannot blow
// serverless memory/time.
const TALLY_PAGE = 1000;
const TALLY_MAX_ROWS = 50000;

/**
 * Build a privacy-safe aggregate for public display.
 * All suppression is applied here (API boundary), never only in React.
 * Raw open-text answers are NEVER included.
 */
export async function getPublicAggregate(
  pollId: string,
  threshold = 1
): Promise<PollAggregate | null> {
  const sb = await createSupabaseServiceClient();

  const { data: poll } = await sb
    .from("polls")
    .select("id")
    .eq("id", pollId)
    .in("status", ["live", "closed"])
    .single();
  if (!poll) return null;

  const { count: acceptedCount } = await sb
    .from("poll_submissions")
    .select("id", { count: "exact", head: true })
    .eq("poll_id", pollId);

  // Filter choice/rating rows to this poll's questions.
  // Scoped server-side: the unfiltered select() above relied on the default
  // 1000-row page, so large datasets silently truncated tabulation. Fetching
  // by question id keeps counts complete no matter how many polls exist.
  const { data: qids } = await sb.from("questions").select("id").eq("poll_id", pollId);
  const qset = new Set(((qids as { id: string }[] | null) ?? []).map((q) => q.id));
  const qidList = [...qset];

  const { data: choiceRows } = qidList.length
    ? await sb.from("v_choice_counts").select("*").in("question_id", qidList)
    : { data: [] };
  const { data: ratingRows } = qidList.length
    ? await sb.from("v_rating_counts").select("*").in("question_id", qidList)
    : { data: [] };

  // Demographic snapshots (ward / age / gender) from submissions only.
  // Paginated (was a single `.limit(5000)`, which silently truncated the
  // splits — never the exact head/total counts — past 5k submissions).
  const subs: { ward_slug: string; age_band: string; gender: string }[] = [];
  for (let from = 0; from < TALLY_MAX_ROWS; from += TALLY_PAGE) {
    const { data: page, error } = await sb
      .from("poll_submissions")
      .select("ward_slug, age_band, gender")
      .eq("poll_id", pollId)
      .range(from, from + TALLY_PAGE - 1);
    if (error || !page) break;
    subs.push(...(page as { ward_slug: string; age_band: string; gender: string }[]));
    if (page.length < TALLY_PAGE) break;
  }

  const tally = (getKey: (s: { ward_slug: string; age_band: string; gender: string }) => { dim: PollAggregate["demographicBreakdown"][number]["dimension"]; key: string }) => {
    const m = new Map<string, { dim: PollAggregate["demographicBreakdown"][number]["dimension"]; n: number }>();
    for (const s of subs ?? []) {
      const { dim, key } = getKey(s);
      const e = m.get(key) ?? { dim, n: 0 };
      e.n += 1;
      m.set(key, e);
    }
    return [...m.entries()].map(([key, v]) => ({
      dimension: v.dim,
      key,
      n: suppressSmallCell(v.n, threshold),
    }));
  };

  // Constituency is derived from ward_slug via reference data (no migration:
  // ward-to-constituency mapping cannot drift). Ward cells suppress heavily
  // at launch (85 buckets); 17 constituencies clear the threshold sooner,
  // so the report leads on constituency with ward detail only where unsuppressed.
  const demographicBreakdown = [
    ...tally((s) => ({ dim: "ward", key: s.ward_slug })),
    ...tally((s) => ({ dim: "age_band", key: s.age_band })),
    ...tally((s) => ({ dim: "gender", key: s.gender })),
    ...tally((s) => ({
      dim: "constituency" as const,
      key: getWardInfo(s.ward_slug)?.constituencySlug ?? "unknown",
    })),
  ];

  // Staff-reviewed aggregate text themes only (never raw text).
  // Same pagination as demographics: exact tallies must not truncate at 5k.
  const themeRows: { theme_id: string; open_text_themes: { slug: string; display_name: string } }[] = [];
  for (let from = 0; from < TALLY_MAX_ROWS; from += TALLY_PAGE) {
    const { data: page, error } = await sb
      .from("response_theme_assignments")
      .select("theme_id, responses!inner(question_id, submission_id, poll_submissions!inner(poll_id)), open_text_themes!inner(slug, display_name)")
      .eq("responses.poll_submissions.poll_id", pollId)
      .range(from, from + TALLY_PAGE - 1);
    if (error || !page) break;
    themeRows.push(...(page as unknown as { theme_id: string; open_text_themes: { slug: string; display_name: string } }[]));
    if (page.length < TALLY_PAGE) break;
  }

  const themeTally = new Map<string, { displayName: string; n: number }>();
  for (const r of themeRows ?? []) {
    const slug = r.open_text_themes.slug;
    const e = themeTally.get(slug) ?? { displayName: r.open_text_themes.display_name, n: 0 };
    e.n += 1;
    themeTally.set(slug, e);
  }
  const themes = [...themeTally.entries()].map(([slug, v]) => ({
    slug,
    displayName: v.displayName,
    n: suppressSmallCell(v.n, threshold),
  }));

  // Already scoped to this poll's questions above (qset); the filter here is
  // defense-in-depth. Coerce count() bigint/strings to plain numbers so
  // downstream percent math never sees a bigint or string.
  const choiceCounts = (((choiceRows as unknown as { question_id: string; option_id: string; n: number | string }[] | null) ?? [])
    .filter((r) => qset.has(r.question_id))
    .map((r) => ({
      questionId: r.question_id,
      optionId: r.option_id,
      n: Number(r.n),
      suppressed: suppressSmallCell(Number(r.n), threshold),
    })));

  const ratingCounts = (((ratingRows as unknown as { question_id: string; rating_value: number; n: number | string }[] | null) ?? [])
    .filter((r) => qset.has(r.question_id))
    .map((r) => ({
      questionId: r.question_id,
      ratingValue: Number(r.rating_value),
      n: Number(r.n),
      suppressed: suppressSmallCell(Number(r.n), threshold),
    })));

  return {
    pollId,
    acceptedCount: acceptedCount ?? 0,
    choiceCounts,
    ratingCounts,
    demographicBreakdown,
    themes,
  };
}
