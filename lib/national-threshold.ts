import { createSupabaseServiceClient } from "./supabase-server";
import { DEFAULT_NATIONAL_RANKING_THRESHOLD } from "./national-constants";

async function readSetting(key: string): Promise<number | null> {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
    const sb = await createSupabaseServiceClient();
    const { data } = await sb.from("app_settings").select("value").eq("key", key).single();
    const v = (data as { value?: unknown } | null)?.value;
    const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
    return Number.isFinite(n) ? Math.max(1, Math.floor(n)) : null;
  } catch {
    return null;
  }
}

/** Substantive responses required before a county's approval % is ranked publicly. */
export async function getNationalRankingEligibilityThreshold(): Promise<number> {
  const v = await readSetting("national_ranking_eligibility_threshold");
  return v ?? DEFAULT_NATIONAL_RANKING_THRESHOLD;
}