import { createNationalPerformanceOgImage } from "@/lib/national-og-image";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const alt = "Women Representatives Performance Rankings 2026 — live leaderboard";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  return createNationalPerformanceOgImage("rankings");
}