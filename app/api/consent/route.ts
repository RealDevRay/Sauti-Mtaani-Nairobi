import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  voterUuid: z.string().uuid(),
  consentVersion: z.string().min(1).max(20),
  agreed: z.literal(true),
});

/** Consent acknowledgement. Blocking consent happens before registration data is persisted. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Invalid consent." }, { status: 400 });
  }
  // Consent text/version is immutable and published; timestamp recorded with registration.
  // Nothing persisted here beyond acknowledgement — registration persists consent_text_version.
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
