import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabase-server";
import { getValidatedVoterUuidFromCookies } from "@/lib/voter";

/**
 * Lightweight resident session probe. Does not return the voter UUID.
 */
export async function GET() {
  const voterId = getValidatedVoterUuidFromCookies();
  if (!voterId) {
    return NextResponse.json({ phase: "none" as const });
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json({ phase: "registered" as const, offline: true });
  }
  try {
    const sb = await createSupabaseServiceClient();
    const { data } = await sb
      .from("voters")
      .select("id, county_code, ward_slug")
      .eq("id", voterId)
      .maybeSingle();
    if (data) {
      const row = data as { county_code?: string | null; ward_slug?: string | null };
      return NextResponse.json({
        phase: "registered" as const,
        countyCode: row.county_code ?? "047",
        wardSlug: row.ward_slug ?? null,
      });
    }
    return NextResponse.json({ phase: "consented" as const });
  } catch {
    return NextResponse.json({ phase: "consented" as const });
  }
}
