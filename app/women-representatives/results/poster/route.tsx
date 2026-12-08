import { NextResponse } from "next/server";
import { parsePosterTop, renderNationalPosterPng } from "@/lib/national-poster-render";
import { logError } from "@/lib/observability";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const top = parsePosterTop(new URL(req.url).searchParams);
  try {
    const { bytes, filename } = await renderNationalPosterPng(top);
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "public, max-age=60",
      },
    });
  } catch (err) {
    logError("poster.render", err);
    return NextResponse.json(
      { ok: false, message: "Could not generate poster. Try again shortly." },
      { status: 500 }
    );
  }
}