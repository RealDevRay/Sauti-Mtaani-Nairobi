import { z } from "zod";

const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),
  IP_HASH_SALT: z.string().min(16, "IP_HASH_SALT must be at least 16 chars"),
  FINGERPRINT_HASH_SALT: z
    .string()
    .min(16, "FINGERPRINT_HASH_SALT must be at least 16 chars"),
  CRON_SECRET: z.string().min(1).optional(),
  NEXT_PUBLIC_ODPC_NUMBER: z.string().optional(),
  NEXT_PUBLIC_CONTROLLER_NAME: z
    .string()
    .default("Office of the Nairobi Woman Representative"),
  NEXT_PUBLIC_CONTROLLER_CONTACT: z.string().optional(),
  ANTI_ABUSE_MAX_PER_HOUR: z.coerce.number().int().positive().default(500),
  ASSIST_MAX_PER_10MIN: z.coerce.number().int().positive().default(6),
  ALERT_VOTE_COUNT: z.coerce.number().int().positive().optional(),
  ALERT_WINDOW_MINUTES: z.coerce.number().int().positive().optional(),
  // --- Groq AI assist (server-only; optional and fully degradable) ---
  // These must NEVER be exposed with a NEXT_PUBLIC_ prefix.
  GROQ_API_KEY: z.string().min(1).optional(),
  GROQ_BASE_URL: z.string().url().optional(),
  GROQ_TIMEOUT_MS: z.coerce.number().int().positive().max(60000).default(8000),
  AI_MAX_CALLS_PER_DAY: z.coerce.number().int().positive().max(10000).default(200),
  // --- TypeSafe / Jev (server-only; optional and fully degradable) ---
  // Jev is a System One model: it returns typed Choice/Score/Noul judgments,
  // not chat completions. Used as a structured classification helper, never
  // as a text-generation provider. See lib/ai/jev-client.ts.
  TYPESAFE_API_KEY: z.string().min(1).optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

let cached: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    // Fail safely with a clear message; never leak secret values.
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  cached = parsed.data;
  return cached;
}

/** True when Supabase is configured (needed for DB-backed features). */
export function isSupabaseConfigured(): boolean {
  const e = process.env;
  return Boolean(
    e.NEXT_PUBLIC_SUPABASE_URL && e.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function isServiceRoleConfigured(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/**
 * True when the Groq API key is present. AI features are additive: when this is
 * false every AI surface degrades to fully-manual staff tagging (mirroring the
 * existing "Supabase not configured" fallback pattern) and no network call is made.
 */
export function isGroqConfigured(): boolean {
  return Boolean(process.env.GROQ_API_KEY);
}

/**
 * True when a TypeSafe (Jev) API key is present. Jev is a structured System One
 * classifier (Choice/Score/Noul judgments), used here as a fast, purpose-built
 * helper for the theme-suggestion task. When unset, that feature falls back to
 * the Groq-based classifier, mirroring the same degrade-gracefully pattern.
 */
export function isJevConfigured(): boolean {
  return Boolean(process.env.TYPESAFE_API_KEY);
}

/**
 * Guardrail ceiling for AI calls in a rolling 24h window.
 * Non-throwing: a misconfigured deploy must fail loudly at boot (see
 * validateEnvAtStartup), never as sporadic 500s inside an AI route. Salts
 * genuinely must not have defaults, so they keep throwing via getEnv().
 */
export function aiDailyCallBudget(): number {
  try {
    return getEnv().AI_MAX_CALLS_PER_DAY;
  } catch {
    return 200;
  }
}

/** Timeout applied to every outbound AI request. Non-throwing, same rationale. */
export function aiRequestTimeoutMs(): number {
  try {
    return getEnv().GROQ_TIMEOUT_MS;
  } catch {
    return 8000;
  }
}

/**
 * Validate once at startup so a misconfigured deploy fails loudly and
 * immediately instead of surfacing as sporadic 500s. Call from
 * instrumentation.ts (Node runtime) — salts throw here with names only.
 */
export function validateEnvAtStartup(): void {
  getEnv();
}

/** Alert defaults are shipped with sane values so production cannot be silently misconfigured. */
export function alertVoteCount(): number {
  return getEnv().ALERT_VOTE_COUNT ?? 50;
}

export function alertWindowMinutes(): number {
  return getEnv().ALERT_WINDOW_MINUTES ?? 10;
}
