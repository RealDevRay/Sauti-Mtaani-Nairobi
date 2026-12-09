import { NextResponse } from "next/server";
import { createNationalPerformanceOgImage, type NationalOgVariant } from "@/lib/national-og-image";
import { resolveLang } from "@/lib/lang-cookie";
import { logError } from "@/lib/observability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Social preview PNG (short cache — not the year-long immutable opengraph-image route). */
export async function GET(req: Request) {
  const search = new URL(req.url).searchParams;
  const variantParam = search.get("variant");
  const variant: NationalOgVariant = variantParam === "ballot" ? "ballot" : "rankings";
  try {
    const image = await createNationalPerformanceOgImage(variant, resolveLang(search.get("lang")));
    const bytes = await image.arrayBuffer();
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=120, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (err) {
    logError("og.national_rankings", err);
    return NextResponse.json({ ok: false, message: "Could not generate preview image." }, { status: 503 });
  }
}
