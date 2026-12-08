import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import sharp from "sharp";
import {
  womenRepByCountyCode,
  womenRepLocalWebpPath,
  womenRepPortraitSources,
} from "@/lib/women-reps-directory";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** JPEG proxy for @vercel/og — same crop as site WebP, readable by Satori. */
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
  if (!code || !/^\d{3}$/.test(code)) {
    return NextResponse.json({ ok: false, message: "Invalid county code." }, { status: 400 });
  }

  const entry = womenRepByCountyCode(code);
  if (!entry) {
    return new NextResponse(null, { status: 404 });
  }

  const headers = {
    "Content-Type": "image/jpeg",
    "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
  };

  const localRel = womenRepLocalWebpPath(entry).replace(/^\//, "");
  const localAbs = path.join(process.cwd(), "public", localRel);

  try {
    const webp = await readFile(localAbs);
    const jpeg = await sharp(webp).jpeg({ quality: 90 }).toBuffer();
    return new NextResponse(new Uint8Array(jpeg), { headers });
  } catch {
    /* fall through */
  }

  const remote = womenRepPortraitSources(entry).find((u) => u.startsWith("http"));
  if (!remote) {
    return new NextResponse(null, { status: 404 });
  }

  try {
    const res = await fetch(remote, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return new NextResponse(null, { status: 404 });
    const bytes = Buffer.from(await res.arrayBuffer());
    const jpeg = await sharp(bytes).jpeg({ quality: 90 }).toBuffer();
    return new NextResponse(new Uint8Array(jpeg), { headers });
  } catch {
    return new NextResponse(null, { status: 502 });
  }
}