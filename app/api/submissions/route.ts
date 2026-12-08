import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { submitPollAtomic } from "@/lib/submission";
import { extractTrustedClientIp } from "@/lib/network";
import { z } from "zod";
import { retryAfterHeader } from "@/lib/rate-limit";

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

  // Trusted network address — Vercel / platform boundary only.
  // extractTrustedClientIp honors edge-authored headers solely when the
  // platform runtime marker proves context; otherwise headers are untrusted.
  // Browser
  // digest + rate-limit buckets still apply. X-Forwarded-For is never read.
  const normalizedIp = extractTrustedClientIp(headers(), process.env);

  const receiptExists = Boolean((body as Record<string, unknown>).receiptExists);

  const result = await submitPollAtomic(body, {
    normalizedIp,
    rawSignal: sig.data,
    receiptExists,
  });

  const pollId = typeof (body as Record<string, unknown>).pollId === "string" ? (body as Record<string, unknown>).pollId as string : null;

  if (!result.ok) {
    const status =
      result.code === "duplicate"
        ? 409
        : result.code === "rate_limited"
          ? 429
          : result.code === "closed" || result.code === "unregistered"
            ? 403
            : result.code === "server"
              ? 503
              : 400;
    // Never leak internals.
    const errRes = NextResponse.json({ ok: false, code: result.code, message: result.message }, { status });
    if (result.code === "rate_limited" && result.retryAfter) {
      Object.entries(retryAfterHeader(result.retryAfter)).forEach(([k, v]) => errRes.headers.set(k, v));
    }
    if (result.code === "duplicate" && pollId) {
      errRes.cookies.set(`smn_receipt_${pollId}`, "1", {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
    }
    return errRes;
  }

  const successRes = NextResponse.json({ ok: true, submissionId: result.submissionId });
  if (pollId) {
    successRes.cookies.set(`smn_receipt_${pollId}`, "1", {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
  }
  return successRes;
}
