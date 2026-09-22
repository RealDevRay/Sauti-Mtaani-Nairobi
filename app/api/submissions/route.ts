import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { submitPollAtomic } from "@/lib/submission";
import { extractTrustedClientIp } from "@/lib/network";
import { z } from "zod";

const signalSchema = z.object({
  uaFamily: z.string().max(40),
  screenClass: z.enum(["small", "medium", "large", "unknown"]),
  timezone: z.string().max(60),
  language: z.string().max(20),
});

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, code: "invalid", message: "Invalid submission." }, { status: 400 });
  }
  const sig = signalSchema.safeParse((body as Record<string, unknown>).browserSignal);
  if (!sig.success) {
    return NextResponse.json({ ok: false, code: "invalid", message: "Invalid submission." }, { status: 400 });
  }

  // Trusted network address — Netlify server/function boundary ONLY.
  // extractTrustedClientIp honors the edge-authored header solely when the
  // NETLIFY runtime marker proves platform context; otherwise all headers
  // are treated as attacker-controlled and the result is null. Browser
  // digest + rate-limit buckets still apply. X-Forwarded-For is never read.
  const normalizedIp = extractTrustedClientIp(headers(), process.env);

  const receiptExists = Boolean((body as Record<string, unknown>).receiptExists);

  const result = await submitPollAtomic(body, {
    normalizedIp,
    rawSignal: sig.data,
    receiptExists,
  });

  if (!result.ok) {
    const status =
      result.code === "duplicate" ? 409 : result.code === "rate_limited" ? 429 : result.code === "closed" || result.code === "unregistered" ? 403 : 400;
    // Never leak internals.
    return NextResponse.json({ ok: false, code: result.code, message: result.message }, { status });
  }
  return NextResponse.json({ ok: true, submissionId: result.submissionId });
}
