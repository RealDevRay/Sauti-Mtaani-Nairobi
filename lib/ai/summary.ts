import { groqChatJson } from "./groq-client";
import { SUMMARY_MODEL } from "./models";

/**
 * Staff-only plain-language briefing notes.
 *
 * Input is strictly aggregate: reviewed theme slugs, display names and already
 * small-cell-suppressed counts. Individual answers, raw text, identity fields and
 * digests are never part of this payload — it is impossible to leak an individual
 * resident through a summary of counts.
 */

export interface AggregateThemeCount {
  displayName: string;
  /** null means "suppressed for privacy" — passed through as such. */
  n: number | null;
}

export function buildSummaryPrompt(input: {
  pollTitle: string;
  acceptedCount: number;
  themes: AggregateThemeCount[];
}): { system: string; user: string } {
  const system = [
    "You draft a short internal briefing note for the Office of the Nairobi Woman Representative.",
    "You are given ONLY aggregate counts of staff-reviewed themes from a self-selected online poll.",
    "Rules: never invent numbers, never speculate about individuals, never name or describe a respondent,",
    "never claim the poll is scientific or representative, and keep it to 3-4 concise sentences.",
    "Always note that the sample is self-selected where you state a finding.",
    "The final sentence MUST state a clear, actionable conclusion or priority takeaway for the Office based on the poll's themes.",
    'Reply with JSON only, exactly: {"summary":"<text>"}',
  ].join(" ");

  const themeLines = input.themes.length
    ? input.themes
        .map((t) => `- ${t.displayName}: ${t.n === null ? "hidden for privacy" : t.n}`)
        .join("\n")
    : "- (no reviewed themes yet)";

  const user = [
    `POLL: ${input.pollTitle}`,
    `ACCEPTED RESPONSES: ${input.acceptedCount}`,
    "REVIEWED THEME COUNTS (small groups already hidden):",
    themeLines,
    "",
    "Return the JSON object now.",
  ].join("\n");

  return { system, user };
}

export type SummaryFailure = "not_configured" | "no_data" | "ai_unavailable" | "invalid_output";

export type SummaryResult =
  | { ok: true; summary: string; model: string }
  | { ok: false; reason: SummaryFailure };

export async function summarizePollThemes(input: {
  pollTitle: string;
  acceptedCount: number;
  themes: AggregateThemeCount[];
  model?: string;
}): Promise<SummaryResult> {
  if (!process.env.GROQ_API_KEY) return { ok: false, reason: "not_configured" };
  if (!input.themes || input.themes.length === 0) return { ok: false, reason: "no_data" };

  const prompt = buildSummaryPrompt(input);
  const result = await groqChatJson<{ summary?: unknown }>({
    model: input.model ?? SUMMARY_MODEL,
    system: prompt.system,
    user: prompt.user,
    maxTokens: 300,
    temperature: 0.2,
  });
  if (!result.ok) return { ok: false, reason: "ai_unavailable" };

  const summary = typeof result.data?.summary === "string" ? result.data.summary.trim() : "";
  if (summary.length === 0) return { ok: false, reason: "invalid_output" };
  return { ok: true, summary: summary.slice(0, 1200), model: result.model };
}

export function summaryMessage(reason: SummaryFailure): string {
  switch (reason) {
    case "not_configured":
      return "AI assist is not enabled on this deployment.";
    case "no_data":
      return "No staff-reviewed themes to summarise yet.";
    case "ai_unavailable":
      return "AI assist is temporarily unavailable.";
    default:
      return "Could not draft a summary right now.";
  }
}
