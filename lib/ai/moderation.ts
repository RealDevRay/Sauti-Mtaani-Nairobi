import { z } from "zod";
import { groqChatJson } from "./groq-client";
import { MODERATION_MODEL } from "./models";
import { scanSensitive } from "./pii";

/**
 * Content-moderation pre-filter for the open-text review queue.
 *
 * Two layers:
 *  1. A deterministic local heuristic (works with no API key at all) that flags
 *     incidental PII and abusive/threatening language.
 *  2. `gpt-oss-safeguard-20b` on Groq for a second opinion.
 *
 * The verdict is advisory. It is stored beside the response for staff to see and
 * never changes what the public can read, so a false positive cannot suppress a
 * resident's voice.
 */

export const MODERATION_CATEGORIES = [
  "pii",
  "abuse",
  "threat",
  "self_harm",
  "none",
] as const;

export type ModerationCategory = (typeof MODERATION_CATEGORIES)[number];
export type ModerationSource = "heuristic" | "model" | "heuristic+model";

export interface ModerationVerdict {
  flagged: boolean;
  categories: ModerationCategory[];
  source: ModerationSource;
  model: string | null;
}

const ABUSE_TERMS = [
  "stupid",
  "idiot",
  "useless",
  "worthless",
  "corrupt fool",
  "matusi",
  "mpumbavu",
  "mjinga",
  "shenzi",
];

const THREAT_TERMS = [
  "kill you",
  "will kill",
  "shoot",
  "beat you",
  "burn down",
  "destroy your",
  "nitamuua",
  "nitakupiga",
  "tutakuua",
  "kumuua",
];

const SELF_HARM_TERMS = ["kill myself", "end my life", "suicide", "kujiua"];

const modelOutputSchema = z.object({
  flagged: z.boolean().optional().default(false),
  categories: z.array(z.string().max(32)).max(10).optional().default([]),
});

function hasTerm(haystack: string, terms: string[]): boolean {
  return terms.some((t) => haystack.includes(t));
}

/** Fully offline signal — runs even when no AI key is configured. */
export function heuristicModeration(text: string): ModerationVerdict {
  const lower = (text ?? "").toLowerCase();
  const categories = new Set<ModerationCategory>();
  if (scanSensitive(text ?? "").any) categories.add("pii");
  if (hasTerm(lower, ABUSE_TERMS)) categories.add("abuse");
  if (hasTerm(lower, THREAT_TERMS)) categories.add("threat");
  if (hasTerm(lower, SELF_HARM_TERMS)) categories.add("self_harm");
  const list = [...categories];
  return {
    flagged: list.length > 0,
    categories: list.length > 0 ? list : ["none"],
    source: "heuristic",
    model: null,
  };
}

export function buildModerationPrompt(text: string): { system: string; user: string } {
  const system = [
    "You are a safety pre-filter for a Kenyan civic feedback platform's staff review queue.",
    "Classify the single anonymous submission below into zero or more of these categories:",
    "pii (contains personal identifiers such as a telephone number, identity number, email or home address),",
    "abuse (insults or harassment), threat (threats of violence or harm to a person or property),",
    "self_harm (references to self-harm or suicide).",
    "Rules: never repeat, quote or summarise the submission back.",
    "Do not judge political opinion, criticism of officials, or strong but non-abusive language —",
    "criticising a public office holder is legitimate civic feedback and must NOT be flagged as abuse.",
    'Reply with JSON only, exactly: {"flagged":<true|false>,"categories":["pii"|"abuse"|"threat"|"self_harm"]}',
  ].join(" ");

  const user = [
    "ANONYMOUS SUBMISSION (scrubbed of obvious contact details):",
    '"""',
    text,
    '"""',
    "",
    "Return the JSON object now.",
  ].join("\n");

  return { system, user };
}

function normaliseCategories(input: string[]): ModerationCategory[] {
  const out = new Set<ModerationCategory>();
  for (const raw of input) {
    const key = raw.trim().toLowerCase().replace(/[\s-]+/g, "_") as ModerationCategory;
    if ((MODERATION_CATEGORIES as readonly string[]).includes(key) && key !== "none") {
      out.add(key);
    }
  }
  return [...out];
}

/**
 * Runs the heuristic, then the model when configured. Never throws; a model
 * failure simply leaves the heuristic verdict in place.
 */
export async function moderateOpenText(input: {
  text: string;
  model?: string;
}): Promise<ModerationVerdict> {
  const heuristic = heuristicModeration(input.text ?? "");
  if (!process.env.GROQ_API_KEY) return heuristic;

  const safeText = scanSensitive(input.text ?? "").redacted.slice(0, 2000);
  if (safeText.trim().length === 0) return heuristic;

  const prompt = buildModerationPrompt(safeText);
  const model = input.model ?? MODERATION_MODEL;
  const result = await groqChatJson<unknown>({
    model,
    system: prompt.system,
    user: prompt.user,
    maxTokens: 128,
    temperature: 0,
  });
  if (!result.ok) return heuristic;

  const parsed = modelOutputSchema.safeParse(result.data);
  if (!parsed.success) return heuristic;

  const merged = new Set<ModerationCategory>([
    ...heuristic.categories.filter((c) => c !== "none"),
    ...normaliseCategories(parsed.data.categories),
  ]);
  const flagged = parsed.data.flagged || merged.size > 0;
  return {
    flagged,
    categories: merged.size > 0 ? [...merged] : ["none"],
    source: "heuristic+model",
    model: result.model,
  };
}

/** Staff-facing plain-language label. */
export function moderationLabel(categories: ModerationCategory[]): string {
  const map: Record<ModerationCategory, string> = {
    pii: "possible personal details",
    abuse: "possible abusive language",
    threat: "possible threat",
    self_harm: "self-harm concern",
    none: "no signal",
  };
  return categories.map((c) => map[c]).join(", ");
}
