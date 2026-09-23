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

function fmtCount(n: number | null): string {
  return n === null ? "hidden (fewer than 10)" : String(n);
}

export function buildExplainerPrompt(input: ExplainerInput): { system: string; user: string } {
  const system = [
    "You explain poll results in plain, friendly language for Nairobi residents.",
    "You are given ONLY aggregate counts where small groups are already hidden.",
    "Rules: never invent numbers, never describe or speculate about any individual,",
    "never claim the poll is scientific or representative, always note the sample is self-selected,",
    "keep the summary to 2-3 short sentences, and reply in " +
      (input.lang === "sw" ? "Kiswahili" : "English") + ".",
    'Reply with JSON only, exactly: {"summary":"<text>","wardLine":"<optional one line>"}',
  ].join(" ");
  const lines: string[] = [
    `POLL: ${input.pollTitle}`,
    `ACCEPTED RESPONSES: ${input.acceptedCount}`,
  ];
  for (const q of input.choices) {
    lines.push(`QUESTION: ${q.prompt}`);
    for (const o of q.options) lines.push(`- ${o.label}: ${fmtCount(o.count)}`);
  }
  for (const q of input.ratings) {
    lines.push(`QUESTION: ${q.prompt}`);
    for (const r of q.values) lines.push(`- rating ${r.value}: ${fmtCount(r.count)}`);
  }
  if (input.themes.length > 0) {
    lines.push("REVIEWED THEMES:");
    for (const t of input.themes) lines.push(`- ${t.displayName}: ${fmtCount(t.count)}`);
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
    if (visible.length === 0) {
      bits.push(`Results for "${q.prompt}" need more responses before they can be published.`);
      continue;
    }
    const top = visible.reduce((a, b) => (b.count > a.count ? b : a));
    const share = input.acceptedCount > 0 ? ` (${Math.round((top.count / input.acceptedCount) * 100)}% of ${input.acceptedCount})` : "";
    bits.push(`${q.prompt} — most residents picked "${top.label}" with ${top.count}${share}.`);
  }
  for (const q of input.ratings) {
    const visible = q.values.filter((r): r is typeof r & { count: number } => typeof r.count === "number");
    const total = visible.reduce((s, r) => s + r.count, 0);
    if (total <= 0) continue;
    const avg = (visible.reduce((s, r) => s + r.value * r.count, 0) / total).toFixed(1);
    bits.push(`${q.prompt} — average rating ${avg} out of 5.`);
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
