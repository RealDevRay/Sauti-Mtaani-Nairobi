import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServiceClient } from "@/lib/supabase-server";

const schema = z.object({
  voterUuid: z.string().uuid(),
  reason: z.string().max(500).optional().default(""),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }
  try {
    const sb = await createSupabaseServiceClient();
    // Verify voter exists without exposing a public voter directory (exact-UUID match only).
    const { data: voter } = await sb.from("voters").select("id").eq("id", parsed.data.voterUuid).single();
    if (!voter) {
      // Return generic success to avoid voter enumeration.
      return NextResponse.json({ ok: true });
    }
    await sb.from("deletion_requests").insert({
      voter_id: parsed.data.voterUuid,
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
