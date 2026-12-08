import { logError, logWarn } from "../observability";

/**
 * Thin server-only wrapper around Groq's OpenAI-compatible chat completions API.
 *
 * Trust boundary: this module is only ever imported from server routes/helpers.
 * The API key comes from `GROQ_API_KEY` (never a NEXT_PUBLIC_* variable), so it
 * can never reach a client bundle. Nothing in this file touches voter identity,
 * digests or registration data.
 */

export const GROQ_DEFAULT_BASE_URL = "https://api.groq.com/openai/v1";
/** Resident-assist FACTS + policy system text can exceed 2.4k; Groq still accepts these sizes. */
export const GROQ_MAX_USER_CHARS = 3200;
export const GROQ_MAX_SYSTEM_CHARS = 3200;
const MAX_USER_CHARS = GROQ_MAX_USER_CHARS;
const MAX_SYSTEM_CHARS = GROQ_MAX_SYSTEM_CHARS;

export interface GroqJsonRequest {
  model: string;
  system: string;
  user: string;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}

export type GroqFailureReason =
  | "not_configured"
  | "empty_prompt"
  | "prompt_too_long"
  | "timeout"
  | "http_error"
  | "bad_json"
  | "network";

export type GroqResult<T> =
  | { ok: true; data: T; model: string }
  | { ok: false; reason: GroqFailureReason; status?: number };

/** Single source lives in lib/env.ts — re-exported here so existing imports keep working. */
export { isGroqConfigured } from "../env";

export function groqBaseUrl(): string {
  const configured = process.env.GROQ_BASE_URL;
  return configured && configured.length > 0 ? configured.replace(/\/+$/, "") : GROQ_DEFAULT_BASE_URL;
}

function timeoutMs(): number {
  const raw = Number(process.env.GROQ_TIMEOUT_MS ?? "8000");
  return Number.isFinite(raw) && raw > 0 ? Math.min(raw, 60000) : 8000;
}

/**
 * Send a JSON-mode chat completion and parse the model's JSON reply.
 * Always resolves — model failures are a degraded experience, never a 500.
 * The precise failure reason is logged (status included) so a "key is set
 * but it still fails" report is diagnosable from hosting function logs.
 */
export async function groqChatJson<T = unknown>(req: GroqJsonRequest): Promise<GroqResult<T>> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return { ok: false, reason: "not_configured" };

  const system = req.system?.trim() ?? "";
  const user = req.user?.trim() ?? "";
  if (!system || !user) return { ok: false, reason: "empty_prompt" };
  if (user.length > MAX_USER_CHARS || system.length > MAX_SYSTEM_CHARS) {
    return { ok: false, reason: "prompt_too_long" };
  }

  const controller = new AbortController();
  const limit = req.timeoutMs && req.timeoutMs > 0 ? req.timeoutMs : timeoutMs();
  const timer = setTimeout(() => controller.abort(), limit);
  try {
    const res = await fetch(`${groqBaseUrl()}/chat/completions`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: req.model,
        temperature: req.temperature ?? 0,
        max_tokens: req.maxTokens ?? 400,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      logWarn("ai.groq.http_error", "Groq request failed", { status: res.status, model: req.model });
      return { ok: false, reason: "http_error", status: res.status };
    }

    const body = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = body?.choices?.[0]?.message?.content;
    if (typeof content !== "string" || content.trim().length === 0) {
      return { ok: false, reason: "bad_json" };
    }
    try {
      return { ok: true, data: JSON.parse(content) as T, model: req.model };
    } catch {
      return { ok: false, reason: "bad_json" };
    }
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    logError("ai.groq.request_failed", err, { model: req.model, aborted });
    return { ok: false, reason: aborted ? "timeout" : "network" };
  } finally {
    clearTimeout(timer);
  }
}
