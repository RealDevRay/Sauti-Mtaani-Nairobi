import { groqChatJson } from "./groq-client";
import { SUMMARY_MODEL } from "./models";
import type { CombinedReportData } from "../reports/report-data";

/**
 * Staff-only executive summary across all polls.
 *
 * Privacy: the prompt carries ONLY poll titles, accepted counts, theme display
 * names and already-suppressed counts. Never text_value, never a ward/age/gender
 * row, never an id. Mirrors lib/ai/summary.ts exactly in shape and posture,
 * but cannot fail — report generation must never break because Groq is down.
 */

function fmtCount(n: number | null): string {
  return n === null ? "hidden (fewer than 10)" : String(n);
}

export function buildCombinedSummaryPrompt(data: CombinedReportData): {
  system: string;
  user: string;
} {
  const system = [
    "You draft a short internal briefing note for the Office of the Nairobi Woman Representative.",
    "You are given ONLY aggregate counts of staff-reviewed themes from self-selected online polls.",
    "Rules: never invent numbers, never speculate about individuals, never name or describe a respondent,",
    "never claim the polls are scientific or representative, and keep it to 2-4 paragraphs.",
    "Always note that the sample is self-selected where you state a finding.",
    'Reply with JSON only, exactly: {"summary":"<text>"}',
  ].join(" ");
  const pollLines = data.polls
    .map((p) => {
      const themeLines = p.themes.length
        ? p.themes.map((t) => `  - ${t.displayName}: ${fmtCount(t.count)}`).join("\n")
        : "  - (no reviewed themes yet)";
      return `POLL: ${p.title}\nACCEPTED RESPONSES: ${p.acceptedCount}\nREVIEWED THEME COUNTS (small groups already hidden):\n${themeLines}`;
    })
    .join("\n\n");
  const user = [
    `POLLS: ${data.totals.polls} polls, ${data.totals.acceptedResponses} accepted responses total.`,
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
  // Per-poll leaders from unsuppressed choice/rating cells only — this is
  // what makes the fallback conclusive instead of "25 responses, no detail".
  const leaderLines = polls.map((p) => {
    const choiceLeaders = p.questions.flatMap((q) =>
      q.choices
        .filter((c): c is typeof c & { count: number } => typeof c.count === "number")
        .sort((a, b) => b.count - a.count)
        .slice(0, 1)
        .map((c) => {
          const share = p.acceptedCount > 0 ? ` (${Math.round((c.count / p.acceptedCount) * 100)}% of ${p.acceptedCount})` : "";
          return `${q.prompt} — leading: ${c.label} with ${c.count}${share}`;
        })
    );
    const ratingLeaders = p.questions.flatMap((q) => {
      if (q.ratings.length === 0) return [];
      const visible = q.ratings.filter((r): r is typeof r & { count: number } => typeof r.count === "number");
      const total = visible.reduce((s, r) => s + r.count, 0);
      if (total <= 0) return [];
      const topR = [...visible].sort((a, b) => b.count - a.count)[0];
      const avg = (visible.reduce((s, r) => s + r.value * r.count, 0) / total).toFixed(1);
      return [`${q.prompt} — average ${avg}/5, most common rating ${topR.value} (${topR.count})`];
    });
    const lines = [...choiceLeaders, ...ratingLeaders];
    return `"${p.title}" (${p.acceptedCount} responses): ${lines.length ? lines.join("; ") : "results still too small to publish (fewer than 10 per option)"}.`;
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
  return [
    `Across ${totals.polls} polls, ${totals.acceptedResponses} responses were accepted. The most answered poll was "${top.title}" (${top.acceptedCount} responses); the least answered was "${bottom.title}" (${bottom.acceptedCount} responses).`,
    ...leaderLines,
    themeLine,
    `These results come from a self-selected online sample and should guide follow-up, not stand as a scientific measure. ${data.methodology}`,
  ].join(" ");
}

/** Always succeeds. `source` tells the caller which path produced it. */
export async function summarizeCombinedResults(
  data: CombinedReportData
): Promise<{ summary: string; source: "ai" | "fallback"; model?: string }> {
  if (!process.env.GROQ_API_KEY) {
    return { summary: buildFallbackSummary(data), source: "fallback" };
  }
  const prompt = buildCombinedSummaryPrompt(data);
  const result = await groqChatJson<{ summary?: unknown }>({
    model: SUMMARY_MODEL,
    system: prompt.system,
    user: prompt.user,
    maxTokens: 900,
    temperature: 0.2,
  });
  if (!result.ok) return { summary: buildFallbackSummary(data), source: "fallback" };
  const summary = typeof result.data?.summary === "string" ? result.data.summary.trim() : "";
  if (summary.length === 0) return { summary: buildFallbackSummary(data), source: "fallback" };
  return { summary: summary.slice(0, 4000), source: "ai", model: result.model };
}
