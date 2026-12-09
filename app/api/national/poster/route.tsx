import { GET as downloadPoster } from "@/app/women-representatives/results/poster/route";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Legacy URL — same implementation as /women-representatives/results/poster */
export const GET = downloadPoster;
