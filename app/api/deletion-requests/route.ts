import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabase-server";
import { deletionRequestSchema } from "@/lib/validation";
import { getValidatedVoterUuidFromCookies } from "@/lib/voter";

export async function POST(req: Request) {
  const voterUuid = getValidatedVoterUuidFromCookies();
  if (!voterUuid) {
    return NextResponse.json({ ok: false, message: "Please register before requesting deletion." }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const parsed = deletionRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }
  try {
    const sb = await createSupabaseServiceClient();
    const { data: voter } = await sb.from("voters").select("id").eq("id", voterUuid).single();
    if (!voter) {
      return NextResponse.json({ ok: true });
    }
    const { data: existing } = await sb
      .from("deletion_requests")
      .select("id")
      .eq("voter_id", voterUuid)
      .in("status", ["pending", "in_progress"])
      .limit(1)
      .maybeSingle();
    if (existing) {
      return NextResponse.json({ ok: true, existing: true });
    }
    await sb.from("deletion_requests").insert({
      voter_id: voterUuid,
      reason: parsed.data.reason ?? "",
      status: "pending",
    });
    return NextResponse.json({ ok: true });
  } catch {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      return NextResponse.json({ ok: true, offline: true });
    }
    return NextResponse.json({ ok: false, message: "Could not record your request. Please try again." }, { status: 500 });
  }
}
