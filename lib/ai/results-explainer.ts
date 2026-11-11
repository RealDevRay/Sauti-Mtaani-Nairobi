import { z } from "zod";
import { groqChatJson } from "./groq-client";
import { RESIDENT_ASSIST_MODEL } from "./models";
import type { PollAggregate } from "../aggregates";

/**
 * Resident-facing plain-language explainer for one poll's results.
 *
 * Privacy: input is ONLY the poll title, accepted count and already-suppressed
 * choice/rating/theme counts (null stays "hidden", never 0). No ward, age,
 * gender, voter id, digest or raw text is ever part of the prompt. Output is a
 * short summary plus an optional ward-relevant line — advisory text only.
 */

export type ExplainerLang = "en" | "sw";

export interface ExplainerInput {
  pollTitle: string;
  acceptedCount: number;
  lang: ExplainerLang;
  wardName?: string | null;
  constituency?: string | null;
  choices: { prompt: string; options: { label: string; count: number | null }[] }[];
  ratings: { prompt: string; values: { value: number; count: number | null }[] }[];
  themes: { displayName: string; count: number | null }[];
}

const modelOutputSchema = z.object({
  summary: z.string().max(1200),
  wardLine: z.string().max(400).optional().default(""),
});

function fmtCount(n: number | null, lang: ExplainerLang): string {
  return n === null
    ? lang === "sw"
      ? "imefichwa kwa faragha"
      : "hidden for privacy"
    : String(n);
}

function explainerStyleRules(lang: ExplainerLang): string {
  if (lang === "sw") {
    return [
      "Andika summary na wardLine zote kwa Kiswahili sanifu pekee — hakuna sentensi za Kiingereza.",
      "Taja wazi mchachu anayeongoza kwa majina, idadi halisi ya kura, na asilimia ikiwa inapatikana.",
      "Usitumie maneno generali kama 'watu wengi' bila kutaja takwimu.",
    ].join(" ");
  }
  return [
    "Write summary and wardLine in English only.",
    "Name the leader with exact vote counts and percentages from the data.",
    "Do not use vague phrases like 'many people' without citing the numbers.",
  ].join(" ");
}

export function buildExplainerPrompt(input: ExplainerInput): { system: string; user: string } {
  const system = [
    "You explain poll results in plain, friendly language for Nairobi residents.",
    "You are given ONLY aggregate counts where small groups are already hidden.",
    "Rules: never invent numbers, never describe or speculate about any individual,",
    "never claim the poll is scientific or representative, always note the sample is self-selected,",
    "never declare an option with 0 votes or an option that is hidden as the winner or most picked,",
    "if an option has the most votes, accurately state it leads; if no votes are recorded, state that clearly,",
    "keep the summary to 2-3 short sentences.",
    explainerStyleRules(input.lang),
    'Reply with JSON only, exactly: {"summary":"<text>","wardLine":"<optional one line>"}',
  ].join(" ");
  const lines: string[] = [
    `POLL: ${input.pollTitle}`,
    `ACCEPTED RESPONSES: ${input.acceptedCount}`,
  ];
  for (const q of input.choices) {
    lines.push(`QUESTION: ${q.prompt}`);
    for (const o of q.options) lines.push(`- ${o.label}: ${fmtCount(o.count, input.lang)}`);
  }
  for (const q of input.ratings) {
    lines.push(`QUESTION: ${q.prompt}`);
    for (const r of q.values) lines.push(`- rating ${r.value}: ${fmtCount(r.count, input.lang)}`);
  }
  if (input.themes.length > 0) {
    lines.push("REVIEWED THEMES:");
    for (const t of input.themes) lines.push(`- ${t.displayName}: ${fmtCount(t.count, input.lang)}`);
  }
  if (input.wardName) lines.push(`READER'S WARD (for one optional relevant line only): ${input.wardName}${input.constituency ? `, ${input.constituency}` : ""}`);
  lines.push("", "Return the JSON object now.");
  return { system, user: lines.join("\n") };
}

/** Deterministic fallback: leader + participation line, no network. */
export function buildExplainerFallback(input: ExplainerInput): { summary: string; wardLine: string } {
  const bits: string[] = [];
  for (const q of input.choices) {
    const visible = q.options.filter((o): o is typeof o & { count: number } => typeof o.count === "number");
    const positive = visible.filter((o) => o.count > 0);
    if (positive.length === 0) {
      if (visible.length === 0) {
        bits.push(
          input.lang === "sw"
            ? `Matokeo ya "${q.prompt}" yanahitaji majibu zaidi kabla ya kuchapishwa.`
            : `Results for "${q.prompt}" need more responses before they can be published.`
        );
      } else {
        bits.push(
          input.lang === "sw"
            ? `Hakuna kura zilizopigwa kwa "${q.prompt}" bado.`
            : `No votes have been recorded for "${q.prompt}" yet.`
        );
      }
      continue;
    }
    const maxCount = Math.max(...positive.map((o) => o.count));
    const leaders = positive.filter((o) => o.count === maxCount);
    if (leaders.length === 1) {
      const top = leaders[0];
      const share = input.acceptedCount > 0 ? ` (${Math.round((top.count / input.acceptedCount) * 100)}% of ${input.acceptedCount})` : "";
      if (input.lang === "sw") {
        bits.push(`${q.prompt} — "${top.label}" inaongoza kwa kura ${top.count}${share}.`);
      } else {
        bits.push(`${q.prompt} — "${top.label}" leads with ${top.count}${share}.`);
      }
    } else {
      const leaderLabels = leaders.map((l) => `"${l.label}"`).join(input.lang === "sw" ? " na " : " and ");
      if (input.lang === "sw") {
        bits.push(`${q.prompt} — ${leaderLabels} zinalingana kwa kura ${maxCount} kila moja.`);
      } else {
        bits.push(`${q.prompt} — ${leaderLabels} are tied with ${maxCount} vote${maxCount === 1 ? "" : "s"} each.`);
      }
    }
  }
  for (const q of input.ratings) {
    const visible = q.values.filter((r): r is typeof r & { count: number } => typeof r.count === "number");
    const total = visible.reduce((s, r) => s + r.count, 0);
    if (total <= 0) continue;
    const avg = (visible.reduce((s, r) => s + r.value * r.count, 0) / total).toFixed(1);
    if (input.lang === "sw") {
      bits.push(`${q.prompt} — wastani wa alama ni ${avg} kati ya 5.`);
    } else {
      bits.push(`${q.prompt} — average rating ${avg} out of 5.`);
    }
  }
  const head = bits.slice(0, 3).join(" ");
  const summary =
    input.lang === "sw"
      ? `${head} Majibu ${input.acceptedCount} yamekabulika. Kumbuka: hili ni kundi la mtandaoni lililojichagulia wenyewe, si uchunguzi wa kisayansi.`
      : `${head} ${input.acceptedCount} responses accepted so far. Note: this is a self-selected online group, not a scientific poll.`;
  const wardLine =
    input.wardName
      ? input.lang === "sw"
        ? `Kata yako (${input.wardName}) ni sehemu ya matokeo haya — shiriki ili sauti yake isikike zaidi.`
        : `Your ward (${input.wardName}) is part of these results — take part so its voice counts more.`
      : "";
  return { summary, wardLine };
}

export type ExplainerResult =
  | { ok: true; summary: string; wardLine: string; model: string; source: "ai" }
  | { ok: true; summary: string; wardLine: string; source: "fallback" }
  | { ok: false; reason: "not_configured" | "invalid" | "ai_unavailable" | "invalid_output" };

export async function explainResults(input: ExplainerInput): Promise<ExplainerResult> {
  if (!input.pollTitle || input.acceptedCount < 0) return { ok: false, reason: "invalid" };
  if (!process.env.GROQ_API_KEY) {
    const f = buildExplainerFallback(input);
    return { ok: true, ...f, source: "fallback" };
  }
  const prompt = buildExplainerPrompt(input);
  const result = await groqChatJson<unknown>({
    model: RESIDENT_ASSIST_MODEL,
    system: prompt.system,
    user: prompt.user,
    maxTokens: 300,
    temperature: 0.2,
  });
  if (!result.ok) {
    const f = buildExplainerFallback(input);
    return { ok: true, ...f, source: "fallback" };
  }
  const parsed = modelOutputSchema.safeParse(result.data);
  if (!parsed.success || parsed.data.summary.trim().length === 0) {
    const f = buildExplainerFallback(input);
    return { ok: true, ...f, source: "fallback" };
  }
  return {
    ok: true,
    summary: parsed.data.summary.trim().slice(0, 1200),
    wardLine: (parsed.data.wardLine ?? "").trim().slice(0, 400),
    model: result.model,
    source: "ai",
  };
}
