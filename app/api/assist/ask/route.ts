import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { extractTrustedClientIp } from "@/lib/network";
import { askAssistant } from "@/lib/assist-service";
import { retryAfterHeader } from "@/lib/rate-limit";

const bodySchema = z.object({
  question: z.string().min(1).max(300),
  lang: z.enum(["en", "sw"]).default("en"),
});

export async function POST(req: Request) {
  const raw = await req.json().catch(() => null);
  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, code: "invalid", message: "Please type a question first." },
      { status: 400 }
    );
  }

  // Trusted network address — platform edge boundary ONLY, same
  // rule as app/api/submissions/route.ts (see lib/network.ts for
  // Vercel/Netlify handling). X-Forwarded-For is never read.
  const normalizedIp = extractTrustedClientIp(headers(), process.env);

  const result = await askAssistant({
    question: parsed.data.question,
    lang: parsed.data.lang,
    normalizedIp,
  });

  if (!result.ok) {
    const status = result.code === "rate_limited" ? 429 : result.code === "invalid" ? 400 : 503;
    const res = NextResponse.json(
      { ok: false, code: result.code, message: result.message, debug: result.debug ?? null },
      { status }
    );
    if (result.code === "rate_limited" && result.retryAfter) {
      Object.entries(retryAfterHeader(result.retryAfter)).forEach(([k, v]) => res.headers.set(k, v));
    }
    return res;
  }
  return NextResponse.json({ ok: true, answer: result.answer, inScope: result.inScope, source: result.source });
}
