import { createNationalPerformanceOgImage } from "@/lib/national-og-image";

/** Prefer `nationalRankingsOgImageUrl` in metadata (API route with short cache). */
export const dynamic = "force-dynamic";
export const revalidate = 0;
export const runtime = "nodejs";

export const alt = "Women Representatives Performance Rankings 2026 — live leaderboard";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  return createNationalPerformanceOgImage("rankings");
}
