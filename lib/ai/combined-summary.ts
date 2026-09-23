import { groqChatJson } from "./groq-client";
import { SUMMARY_MODEL } from "./models";
import type { CombinedReportData } from "../reports/report-data";
import type { Outlook, Recommendation } from "../reports/outlook";
import { buildRuleRecommendations } from "../reports/outlook";

/**
 * Staff-only executive summary across all polls.
 *
 * Privacy: the prompt carries ONLY poll titles, accepted counts, theme display
 * names and already-suppressed counts. Never text_value, never a ward/age/gender
 * row, never an id. Mirrors lib/ai/summary.ts exactly in shape and posture,
 * but cannot fail — report generation must never break because Groq is down.
 */

function fmtCount(n: number | null, threshold: number): string {
  return n === null ? `hidden (fewer than ${threshold})` : String(n);
}

export function buildCombinedSummaryPrompt(data: CombinedReportData, outlook?: Outlook | null): {
  system: string;
  user: string;
} {
  const isSingle = data.polls.length === 1;
  const contextDirective = isSingle
    ? `You are drafting a focused briefing note on a SPECIFIC POLL: "${data.polls[0].title}". Synthesize all metrics, choices, and ratings for this poll.`
    : `You are drafting a comprehensive briefing note synthesizing a COMBINED REPORT across ${data.polls.length} polls in Nairobi County.`;

  const system = [
    "You draft an executive briefing note for the Office of the Nairobi Woman Representative.",
    contextDirective,
    "You are given ONLY aggregate counts from self-selected online polls (small groups already hidden).",
    "Rules: never invent numbers, never speculate about individuals, never name or describe a respondent,",
    "never claim the polls are scientific or representative, never present the sentiment index as an election-win probability.",
    "Always note that the sample is self-selected where you state a finding.",
    "Structure the summary in 2-4 clean paragraphs:",
    "- Paragraph 1: Overview of citizen participation and headline highlights.",
    "- Paragraph 2: Core findings from choices, candidate races (if present), and service ratings.",
    "- FINAL PARAGRAPH (MANDATORY): You MUST ALWAYS conclude with a dedicated final section beginning with 'Conclusion & Strategic Takeaway:' that delivers a decisive summary and clear operational/leadership takeaway for the Woman Representative based on the data.",
    'Reply with JSON only, exactly: {"summary":"<text>","recommendations":[{"area":"<what>","action":"improve|maintain|watch","reason":"<why>"}]}',
  ].join(" ");
  const pollLines = data.polls
    .map((p) => {
      const themeLines = p.themes.length
        ? p.themes.map((t) => `  - ${t.displayName}: ${fmtCount(t.count, data.suppressionThreshold)}`).join("\n")
        : "  - (no reviewed themes yet)";
      const choiceLines = p.questions.flatMap((q) =>
        q.choices.length
          ? [`  Q: ${q.prompt}`, ...q.choices.map((c) => `    - ${c.label}: ${fmtCount(c.count, data.suppressionThreshold)}`)]
          : []
      );
      const ratingLines = p.questions.flatMap((q) =>
        q.ratings.length
          ? [`  Q: ${q.prompt}`, ...q.ratings.map((r) => `    - rating ${r.value}: ${fmtCount(r.count, data.suppressionThreshold)}`)]
          : []
      );
      return [
        `POLL: ${p.title}`,
        `ACCEPTED RESPONSES: ${p.acceptedCount}`,
        "REVIEWED THEME COUNTS (small groups already hidden):",
        themeLines,
        ...choiceLines,
        ...ratingLines,
      ].join("\n");
    })
    .join("\n\n");
  const outlookLine = outlook
    ? `SENTIMENT INDEX (deterministic, 0-100, self-selected sample only — NOT an election prediction): ${outlook.index === null ? "insufficient publishable data" : `${outlook.index} (${outlook.band})`}.`
    : "";
  const user = [
    `POLLS: ${data.totals.polls} polls, ${data.totals.acceptedResponses} accepted responses total.`,
    outlookLine,
    "",
    pollLines || "(no polls with data yet)",
    "",
    "Return the JSON object now.",
  ].join("\n");
  return { system, user };
}

/** Deterministic, no network, no LLM. Built from the aggregate numbers. */
export function buildFallbackSummary(data: CombinedReportData): string {
  const { polls, totals } = data;
  if (polls.length === 0) {
    return (
      `No poll data is available yet. ${data.methodology}`
    );
  }
  // Highest/lowest by accepted count.
  const byCount = [...polls].sort((a, b) => b.acceptedCount - a.acceptedCount);
  const top = byCount[0];
  const bottom = byCount[byCount.length - 1];
  // Per-poll insight: full ranking for choice questions (not just the
  // leader), average + spread for ratings — so even a single vote produces a
  // meaningful paragraph, and a ranking poll reads like a leaderboard.
  const leaderLines = polls.map((p) => {
    const choiceLines = p.questions.flatMap((q) => {
      if (q.choices.length === 0) return [];
      const visible = q.choices
        .filter((c): c is typeof c & { count: number } => typeof c.count === "number")
        .sort((a, b) => b.count - a.count);
      if (visible.length === 0) return [];
      const ranked = visible
        .map((c, i) => {
          const share = p.acceptedCount > 0 ? ` (${Math.round((c.count / p.acceptedCount) * 100)}%)` : "";
          return `${i + 1}. ${c.label} — ${c.count} votes${share}`;
        })
        .join("; ");
      const margin =
        visible.length > 1 && p.acceptedCount > 0
          ? ` Leading margin: ${visible[0].count - visible[1].count} vote${visible[0].count - visible[1].count === 1 ? "" : "s"}.`
          : "";
      return [`${q.prompt} Ranking: ${ranked}.${margin}`];
    });
    const ratingLines = p.questions.flatMap((q) => {
      if (q.ratings.length === 0) return [];
      const visible = q.ratings.filter((r): r is typeof r & { count: number } => typeof r.count === "number");
      const total = visible.reduce((s, r) => s + r.count, 0);
      if (total <= 0) return [];
      const topR = [...visible].sort((a, b) => b.count - a.count)[0];
      const avg = (visible.reduce((s, r) => s + r.value * r.count, 0) / total).toFixed(1);
      return [`${q.prompt} — average ${avg}/5, most common rating ${topR.value} (${topR.count})`];
    });
    const lines = [...choiceLines, ...ratingLines];
    return `"${p.title}" (${p.acceptedCount} response${p.acceptedCount === 1 ? "" : "s"}): ${lines.length ? lines.join("; ") : `results still too small to publish (fewer than ${data.suppressionThreshold} per option)`}.`;
  });
  // Top three themes by count (unsuppressed only).
  const allThemes = polls.flatMap((p) =>
    p.themes.map((t) => ({ ...t, poll: p.title }))
  );
  const visible = allThemes
    .filter((t) => typeof t.count === "number")
    .sort((a, b) => (b.count as number) - (a.count as number))
    .slice(0, 3);
  const themeLine =
    visible.length > 0
      ? `The most raised themes were ${visible.map((t) => `${t.displayName} (${t.count})`).join(", ")}.`
      : "Open-text themes are still being reviewed by staff.";
  // Honest small-sample caveat so a 1-vote report reads as insightful but
  // never over-claims: the ranking is exact, its meaning is provisional.
  const smallSample =
    totals.acceptedResponses > 0 && totals.acceptedResponses < 10
      ? ` With only ${totals.acceptedResponses} response${totals.acceptedResponses === 1 ? "" : "s"} so far, treat every share as provisional — the tally is exact, but the picture will move as more residents vote.`
      : "";
  const overview = `Across ${totals.polls} poll${totals.polls === 1 ? "" : "s"}, ${totals.acceptedResponses} response${totals.acceptedResponses === 1 ? " was" : "s were"} accepted. The most answered poll was "${top.title}" (${top.acceptedCount} response${top.acceptedCount === 1 ? "" : "s"}); the least answered was "${bottom.title}" (${bottom.acceptedCount} response${bottom.acceptedCount === 1 ? "" : "s"}).${smallSample}`;

  const pollSection = leaderLines.length > 0 ? leaderLines.join("\n\n") : "";

  // Dedicated final conclusion synthesizing either single-poll or combined insights
  let conclusion = "";
  if (polls.length === 1) {
    const single = polls[0];
    const topChoice = single.questions
      .flatMap((q) => q.choices)
      .filter((c): c is typeof c & { count: number } => typeof c.count === "number")
      .sort((a, b) => b.count - a.count)[0];
    const leadDetail =
      topChoice && topChoice.count > 0
        ? `with "${topChoice.label}" demonstrating the foremost resident backing (${topChoice.count} vote${topChoice.count === 1 ? "" : "s"})`
        : "establishing an early baseline of resident participation";
    conclusion = `Conclusion & Strategic Takeaway: For "${single.title}", feedback signals active citizen engagement ${leadDetail}. The Office should utilize these findings to steer targeted community dialogue and ensure grassroots feedback directly informs ongoing legislative and grassroots initiatives.`;
  } else {
    conclusion = `Conclusion & Strategic Takeaway: Across all active Nairobi county surveys, the combined feedback reflects robust civic interest in representative leadership and essential community services. Strategic priority should be given to sustaining high-performing programmes while decisively addressing the recurring service and governance priorities voiced by residents across Nairobi's wards.`;
  }

  const caveat = `These results reflect expressed resident sentiment within a self-selected online sample and should guide follow-up, not stand as a scientific measure. ${data.methodology}`;

  return [overview, pollSection, themeLine, conclusion, caveat].filter(Boolean).join("\n\n");
}

/** Always succeeds. `source` tells the caller which path produced it. */
export async function summarizeCombinedResults(
  data: CombinedReportData,
  outlook?: Outlook | null,
  timeoutMs?: number
): Promise<{ summary: string; source: "ai" | "fallback"; model?: string; recommendations: Recommendation[] }> {
  const fallbackRecs = outlook ? buildRuleRecommendations(data, outlook) : [];
  if (!process.env.GROQ_API_KEY) {
    return { summary: buildFallbackSummary(data), source: "fallback", recommendations: fallbackRecs };
  }
  const prompt = buildCombinedSummaryPrompt(data, outlook);
  const result = await groqChatJson<{ summary?: unknown; recommendations?: unknown }>({
    model: SUMMARY_MODEL,
    system: prompt.system,
    user: prompt.user,
    maxTokens: 1400,
    temperature: 0.2,
    timeoutMs,
  });
  if (!result.ok) return { summary: buildFallbackSummary(data), source: "fallback", recommendations: fallbackRecs };
  const summary = typeof result.data?.summary === "string" ? result.data.summary.trim() : "";
  if (summary.length === 0) return { summary: buildFallbackSummary(data), source: "fallback", recommendations: fallbackRecs };
  // AI wording is welcome; AI facts are not — keep only well-formed items and
  // cap the list, falling back to the deterministic set when empty.
  const rawRecs = Array.isArray(result.data?.recommendations) ? (result.data!.recommendations as unknown[]) : [];
  const recs: Recommendation[] = [];
  for (const r of rawRecs) {
    if (recs.length >= 8) break;
    const o = r as Record<string, unknown>;
    if (typeof o.area !== "string" || typeof o.reason !== "string") continue;
    if (o.action !== "improve" && o.action !== "maintain" && o.action !== "watch") continue;
    recs.push({ area: o.area.slice(0, 200), action: o.action, reason: o.reason.slice(0, 400) });
  }
  return { summary: summary.slice(0, 4000), source: "ai", model: result.model, recommendations: recs.length > 0 ? recs : fallbackRecs };
}
