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
  ANTI_ABUSE_MAX_PER_HOUR: z.coerce.number().int().positive().default(10),
  ALERT_VOTE_COUNT: z.coerce.number().int().positive().optional(),
  ALERT_WINDOW_MINUTES: z.coerce.number().int().positive().optional(),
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
