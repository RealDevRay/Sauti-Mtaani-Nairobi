import { TypeSafeClient } from "@typesafe-ai/sdk";
import { isJevConfigured } from "../env";
import { logError } from "../observability";

/**
 * Thin server-only accessor for TypeSafe's Jev client.
 *
 * Important distinction from `groq-client.ts`: Jev is a System One model. It
 * does not generate text or hold a conversation — it takes `state` plus typed
 * `questions` (Choice/Score/Noul) and returns structured, probability-bearing
 * answers. Never model this as a chat-completions call.
 *
 * Trust boundary: only ever imported from server routes/helpers. The API key
 * comes from `TYPESAFE_API_KEY` (never a NEXT_PUBLIC_* variable).
 */

let cachedClient: TypeSafeClient | null | undefined;

export { isJevConfigured };

/** Lazily construct (and cache) the client. Returns null when not configured. */
export function getJevClient(): TypeSafeClient | null {
  if (!isJevConfigured()) return null;
  if (cachedClient !== undefined) return cachedClient;
  try {
    cachedClient = new TypeSafeClient();
  } catch (err) {
    logError("ai.jev.client_init_failed", err);
    cachedClient = null;
  }
  return cachedClient;
}

/** Test-only: forget the cached client so a fresh env/mock can take effect. */
export function resetJevClientForTests(): void {
  cachedClient = undefined;
}
