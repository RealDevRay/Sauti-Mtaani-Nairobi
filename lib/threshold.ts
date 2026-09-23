import { createSupabaseServiceClient } from "./supabase-server";

export const DEFAULT_PUBLIC_THRESHOLD = 10;
export const DEFAULT_STAFF_THRESHOLD = 5;
const MIN_THRESHOLD = 3;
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
 * Two tiers keep the bargain explicit: the public tier stays strict (default
 * 10) while staff-only briefings/exports use a lower tier (default 5) so vital
 * internal reports still generate during pilots. Both are clamped to [3, 50] —
 * a misconfigured row can never silently disable suppression. Every staff-tier
 * surface must label its threshold; PDFs/DOCXs already print it.
 */
export async function getPublicThreshold(): Promise<number> {
  const v = await readSetting("small_cell_threshold");
  return v === null ? DEFAULT_PUBLIC_THRESHOLD : clamp(v, DEFAULT_PUBLIC_THRESHOLD);
}

export async function getStaffThreshold(): Promise<number> {
  const v = await readSetting("staff_small_cell_threshold");
  return v === null ? DEFAULT_STAFF_THRESHOLD : clamp(v, DEFAULT_STAFF_THRESHOLD);
}
