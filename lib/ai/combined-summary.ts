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
