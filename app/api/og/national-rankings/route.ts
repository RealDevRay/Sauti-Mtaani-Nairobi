import { NextResponse } from "next/server";
import { renderNationalPerformanceOgPng, type NationalOgVariant } from "@/lib/national-og-image";
import { logError } from "@/lib/observability";

export const runtime = "edge";
export const dynamic = "force-dynamic";

/** Social preview PNG (short cache — not the year-long immutable opengraph-image route). */
export async function GET(req: Request) {
  const variantParam = new URL(req.url).searchParams.get("variant");
  const variant: NationalOgVariant = variantParam === "ballot" ? "ballot" : "rankings";
  try {
    const bytes = await renderNationalPerformanceOgPng(variant);
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=120, s-maxage=300, stale-while-revalidate=600",
      },
    });
  } catch (err) {
    logError("og.national_rankings", err);
    return NextResponse.json({ ok: false, message: "Could not generate preview image." }, { status: 500 });
  }
}