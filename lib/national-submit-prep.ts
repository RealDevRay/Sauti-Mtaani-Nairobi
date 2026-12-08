import type { createSupabaseServiceClient } from "./supabase-server";
import { isValidCountyCode } from "./county-codes";
import { womenRepByCountyCode } from "./women-reps-directory";

type ServiceClient = Awaited<ReturnType<typeof createSupabaseServiceClient>>;

/** Legacy Nairobi voters may only have ward_slug until they re-register with county. */
export async function resolveVoterCountyCode(
  sb: ServiceClient,
  voter: { id: string; ward_slug: string | null }
): Promise<string | null> {
  try {
    const { data, error } = await sb
      .from("voters")
      .select("county_code")
      .eq("id", voter.id)
      .maybeSingle();
    if (!error && data) {
      const cc = (data as { county_code?: string | null }).county_code;
      if (cc && isValidCountyCode(cc)) return cc;
    }
  } catch {
    /* column or table unavailable — fall through */
  }
  if (voter.ward_slug) return "047";
  return null;
}

/** Idempotent directory rows so representative_id FK succeeds without a separate import run. */
export async function ensureNationalDirectoryRow(
  sb: ServiceClient,
  countyCode: string
): Promise<string | null> {
  const entry = womenRepByCountyCode(countyCode);
  if (!entry) return null;
  try {
    const { error: countyErr } = await sb.from("counties").upsert(
      { code: entry.code, slug: entry.slug, name: entry.county },
      { onConflict: "code" }
    );
    if (countyErr) return null;

    const { error: repErr } = await sb.from("women_representatives").upsert(
      {
        id: entry.repId,
        county_code: entry.code,
        display_name: entry.displayName,
        full_name: entry.fullName,
        parliamentary_term: "2022–2027",
        image_verification_status: "approved",
        officeholder_verification_status: "seed",
        is_active: true,
      },
      { onConflict: "id" }
    );
    if (repErr) {
      const { data: existing } = await sb
        .from("women_representatives")
        .select("id")
        .eq("id", entry.repId)
        .maybeSingle();
      if (!existing) return null;
    }
    return entry.repId;
  } catch {
    return null;
  }
}