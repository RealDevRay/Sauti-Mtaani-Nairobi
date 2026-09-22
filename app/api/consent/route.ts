import { NextResponse } from "next/server";
import { z } from "zod";
import { getOrCreateVoterUuid } from "@/lib/voter";

const schema = z.object({
  consentVersion: z.string().min(1).max(20),
  agreed: z.literal(true),
});

/**
 * Consent acknowledgement. The voter identifier is minted server-side via
 * getOrCreateVoterUuid() (reads the existing HttpOnly cookie or mints one) —
 * the client never generates or supplies it, so a consent timestamp can only
 * be written for an identifier the server itself issued. Returns nothing
 * identifying; the identifier travels in the HttpUntil cookie alone.
 * Blocking consent happens before registration data is persisted.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Invalid consent." }, { status: 400 });
  }
  // Consent text/version is immutable and published; timestamp recorded with registration.
  // Nothing persisted here beyond acknowledgement — registration persists consent_text_version.
  getOrCreateVoterUuid();
  return NextResponse.json({ ok: true });
}
