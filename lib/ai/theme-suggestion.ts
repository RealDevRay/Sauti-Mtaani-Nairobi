import { z } from "zod";
import { groqChatJson } from "./groq-client";
import { THEME_SUGGESTION_MODEL } from "./models";
import { scanSensitive } from "./pii";

/**
 * Theme suggestion for the `/admin/review` queue.
 *
 * Privacy contract (do not weaken):
 * - Input is ONLY the response's `text_value` plus the fixed theme taxonomy.
 *   Never a voter id, name, ward, digest, consent timestamp or auth identity.
 * - Obvious phone/ID/email patterns are redacted locally before the outbound call.
 * - This module performs NO database writes. It cannot tag anything by itself:
 *   a suggestion is advisory and only becomes a `response_theme_assignments` row
 *   when a real staff user confirms it via POST /api/admin/themes (which records
 *   `assigned_by` as that staff user).
 */

export interface ThemeOption {
  slug: string;
  displayName: string;
}

export interface ThemeSuggestion {
  slug: string;
  displayName: string;
  confidence: number;
}

export type ThemeSuggestionFailure =
  | "not_configured"
  | "empty_text"
  | "no_taxonomy"
  | "ai_unavailable"
  | "invalid_output";

export type ThemeSuggestionResult =
  | { ok: true; suggestions: ThemeSuggestion[]; model: string; scrubbed: boolean }
  | { ok: false; reason: ThemeSuggestionFailure };

const MAX_SUGGESTIONS = 3;
const MAX_TEXT_CHARS = 500;

const modelOutputSchema = z.object({
  suggestions: z
    .array(
      z.object({
        // Free-form on purpose: unknown slugs are filtered against the taxonomy
        // rather than rejected, so a hallucinated slug can never enter the DB.
        slug: z.string().max(64),
        confidence: z.number().min(0).max(1),
      })
    )
    .max(10)
    .optional()
    .default([]),
});

/** Build the prompt pair. Exported so tests can assert the exact outbound payload. */
export function buildThemeSuggestionPrompt(
  text: string,
  themes: ThemeOption[]
): { system: string; user: string } {
  const taxonomy = themes.map((t) => `- ${t.slug}: ${t.displayName}`).join("\n");
  const system = [
    "You classify one anonymous free-text answer from a Nairobi resident into a fixed theme taxonomy.",
    "Rules you must never break:",
    "1. Never output, repeat, quote or summarise the resident's text in your reply.",
    "2. Never guess or output any personal identifier (names, telephone numbers, identity numbers, addresses).",
    "3. Never infer or output political affiliation, voting intention, ethnicity, religion or health status.",
    "4. Choose slugs ONLY from the supplied taxonomy. If nothing fits, return an empty list.",
    '5. Reply with JSON only, exactly: {"suggestions":[{"slug":"<slug>","confidence":<0 to 1>}]}',
    `At most ${MAX_SUGGESTIONS} suggestions, highest confidence first. This is an assist for a human reviewer, not a decision.`,
  ].join(" ");

  const user = [
    "TAXONOMY:",
    taxonomy,
    "",
    'ANONYMOUS ANSWER (already scrubbed of obvious contact details):',
    '"""',
    text,
    '"""',
    "",
    "Return the JSON object now.",
  ].join("\n");

  return { system, user };
}

export async function suggestThemes(input: {
  text: string;
  themes: ThemeOption[];
  model?: string;
}): Promise<ThemeSuggestionResult> {
  const text = (input?.text ?? "").trim();
  if (text.length === 0) return { ok: false, reason: "empty_text" };
  if (!input.themes || input.themes.length === 0) return { ok: false, reason: "no_taxonomy" };
  if (!process.env.GROQ_API_KEY) return { ok: false, reason: "not_configured" };

  const scan = scanSensitive(text);
  const safeText = scan.redacted.slice(0, MAX_TEXT_CHARS);
  const prompt = buildThemeSuggestionPrompt(safeText, input.themes);
  const model = input.model ?? THEME_SUGGESTION_MODEL;

  const result = await groqChatJson<unknown>({
    model,
    system: prompt.system,
    user: prompt.user,
    maxTokens: 256,
    temperature: 0,
  });
  if (!result.ok) return { ok: false, reason: "ai_unavailable" };

  const parsed = modelOutputSchema.safeParse(result.data);
  if (!parsed.success) return { ok: false, reason: "invalid_output" };

  const byslug = new Map(input.themes.map((t) => [t.slug, t.displayName]));
  const seen = new Set<string>();
  const suggestions: ThemeSuggestion[] = [];
  for (const s of parsed.data.suggestions) {
    const slug = s.slug.trim().toLowerCase();
    const displayName = byslug.get(slug);
    if (!displayName || seen.has(slug)) continue;
    seen.add(slug);
    suggestions.push({ slug, displayName, confidence: Math.round(s.confidence * 100) / 100 });
    if (suggestions.length >= MAX_SUGGESTIONS) break;
  }
  if (suggestions.length === 0) return { ok: false, reason: "invalid_output" };

  return { ok: true, suggestions, model: result.model, scrubbed: scan.any };
}

/** Human-friendly reason strings for the staff UI (never technical). */
export function themeSuggestionMessage(reason: ThemeSuggestionFailure): string {
  switch (reason) {
    case "not_configured":
      return "AI assist is not enabled on this deployment — tag responses manually.";
    case "no_taxonomy":
      return "No themes have been configured yet.";
    case "empty_text":
      return "This response has no text to analyse.";
    case "ai_unavailable":
      return "AI assist is temporarily unavailable — tag responses manually.";
    default:
      return "No confident suggestion for this response — tag it manually.";
  }
}
