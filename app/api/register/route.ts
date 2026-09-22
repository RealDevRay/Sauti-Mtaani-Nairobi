import { NextResponse } from "next/server";
import { z } from "zod";
import { cookies } from "next/headers";
import { getWardInfo, AGE_BANDS, GENDERS } from "@/lib/nairobi-wards";
import { CONSENT_VERSION } from "@/lib/consent";
import { createSupabaseServiceClient } from "@/lib/supabase-server";
import { VOTER_COOKIE_NAME } from "@/lib/voter";

const schema = z.object({
  // Legacy clients still send this; the cookie is authoritative. When both are
  // present and disagree, the request is rejected rather than letting a caller
  // claim an arbitrary resident's identifier.
  voterUuid: z.string().uuid().optional(),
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

  // Server owns the identifier: the HttpOnly cookie minted at /api/consent wins.
  // An existing cookie still resolves (existing voters unaffected).
  const cookieUuid = cookies().get(VOTER_COOKIE_NAME)?.value ?? null;
  const validCookie = cookieUuid && /^[0-9a-f-]{36}$/i.test(cookieUuid) ? cookieUuid : null;
  if (validCookie && parsed.data.voterUuid && parsed.data.voterUuid !== validCookie) {
    return NextResponse.json({ ok: false, message: "Please check your registration details." }, { status: 400 });
  }
  // Legacy fallback: a client with localStorage but no cookie (registered before
  // the server-owned change) keeps working; all new identifiers are server-minted.
  const voterUuid = validCookie ?? parsed.data.voterUuid;
  if (!voterUuid) {
    return NextResponse.json({ ok: false, message: "Please accept consent first." }, { status: 400 });
  }

  try {
    const sb = await createSupabaseServiceClient();
    const { error } = await sb.from("voters").upsert(
      {
        id: voterUuid,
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
      const res = NextResponse.json({ ok: true, offline: true, voterUuid });
      res.cookies.set("smn_voter", voterUuid, {
        httpOnly: true, sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/", maxAge: 60 * 60 * 24 * 365,
      });
      return res;
    }
    return NextResponse.json({ ok: false, message: "Could not save registration. Please try again." }, { status: 500 });
  }

  const res = NextResponse.json({ ok: true, voterUuid });
  res.cookies.set("smn_voter", voterUuid, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}
