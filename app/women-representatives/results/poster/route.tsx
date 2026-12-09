import { NextResponse } from "next/server";
import { renderNationalPosterPng } from "@/lib/national-poster-render";
import { logError } from "@/lib/observability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const bytes = await renderNationalPosterPng(new URL(req.url).searchParams);
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": 'attachment; filename="sauti-women-reps-rankings-poster.png"',
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    logError("poster.render", err);
    return NextResponse.json(
      { ok: false, message: "Could not generate poster. Try again shortly." },
      { status: 503 }
    );
  }
}
