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
    const { data } = await sb.from("voters").select("id").eq("id", voterId).maybeSingle();
    if (data) {
      return NextResponse.json({ phase: "registered" as const });
    }
    return NextResponse.json({ phase: "consented" as const });
  } catch {
    return NextResponse.json({ phase: "consented" as const });
  }
}
