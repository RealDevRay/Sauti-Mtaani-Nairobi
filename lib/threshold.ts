import { createSupabaseServiceClient } from "./supabase-server";

export const DEFAULT_PUBLIC_THRESHOLD = 1;
export const DEFAULT_STAFF_THRESHOLD = 1;
const MIN_THRESHOLD = 1;
const MAX_THRESHOLD = 50;

function clamp(n: number, fallback: number): number {
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_THRESHOLD, Math.max(MIN_THRESHOLD, Math.floor(n)));
}

async function readSetting(key: string): Promise<number | null> {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
    const sb = await createSupabaseServiceClient();
    const { data } = await sb.from("app_settings").select("value").eq("key", key).single();
    const v = (data as { value?: unknown } | null)?.value;
    const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

/**
 * Small-cell thresholds, wired to app_settings instead of hardcoded.
 *
 * Both tiers show every aggregate count from the very first vote (threshold 1
 * — only true zeros read as 0). Identity, raw text and digests are never
 * published in any tier, and individual written answers are never shown —
 * only staff-reviewed aggregate theme counts. Every staff-tier surface must
 * label its threshold; PDFs/DOCXs already print it.
 *
 * NOTE (pilot decision): threshold 1 is deliberately transparency-first so a
 * single response is visible to the resident and in the admin dashboard, at
 * the cost that an early voter could recognise their own contribution. The
 * methodology caveat (self-selected sample, not a scientific poll) is printed
 * on every results page and inside every report. Revisit only via
 * app_settings + DECISIONS.md/PRIVACY.md amendment.
 */
export async function getPublicThreshold(): Promise<number> {
  const v = await readSetting("small_cell_threshold");
  return v === null ? DEFAULT_PUBLIC_THRESHOLD : clamp(v, DEFAULT_PUBLIC_THRESHOLD);
}

export async function getStaffThreshold(): Promise<number> {
  const v = await readSetting("staff_small_cell_threshold");
  return v === null ? DEFAULT_STAFF_THRESHOLD : clamp(v, DEFAULT_STAFF_THRESHOLD);
}
