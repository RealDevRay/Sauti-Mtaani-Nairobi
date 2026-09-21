import { NextResponse } from "next/server";
import { z } from "zod";
import { getWardInfo, AGE_BANDS, GENDERS } from "@/lib/nairobi-wards";
import { CONSENT_VERSION } from "@/lib/consent";
import { createSupabaseServiceClient } from "@/lib/supabase-server";

const schema = z.object({
  voterUuid: z.string().uuid(),
  wardSlug: z.string().min(1),
  ageBand: z.enum(AGE_BANDS as unknown as [string, ...string[]]),
  gender: z.enum(GENDERS as unknown as [string, ...string[]]),
  firstName: z
    .string()
    .max(60)
    .regex(/^[A-Za-z'’\-\s]*$/)
    .optional(),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Please check your registration details." }, { status: 400 });
  }
  const ward = getWardInfo(parsed.data.wardSlug);
  if (!ward) {
    return NextResponse.json({ ok: false, message: "Please select a valid Nairobi ward." }, { status: 400 });
  }

  try {
    const sb = await createSupabaseServiceClient();
    const { error } = await sb.from("voters").upsert(
      {
        id: parsed.data.voterUuid,
        ward_slug: ward.slug,
        ward_name: ward.name,
        constituency: ward.constituency,
        age_band: parsed.data.ageBand,
        gender: parsed.data.gender,
        first_name: parsed.data.firstName?.trim() || null,
        consent_text_version: CONSENT_VERSION,
        consent_timestamp: new Date().toISOString(),
      },
      { onConflict: "id" }
    );
    if (error) throw error;
  } catch {
    // No Supabase configured (local preview): accept client-side and continue.
    // Registration will be persisted once backend is configured.
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const res = NextResponse.json({ ok: true, offline: true });
      res.cookies.set("smn_voter", parsed.data.voterUuid, {
        httpOnly: true, sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/", maxAge: 60 * 60 * 24 * 365,
      });
      return res;
    }
    return NextResponse.json({ ok: false, message: "Could not save registration. Please try again." }, { status: 500 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set("smn_voter", parsed.data.voterUuid, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
