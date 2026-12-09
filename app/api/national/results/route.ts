import { NextResponse } from "next/server";
import { buildNationalAggregate } from "@/lib/national-aggregates";
import { NATIONAL_PERFORMANCE_POLL_ID } from "@/lib/national-constants";
import { isServiceRoleConfigured } from "@/lib/env";
import { womenRepEntries } from "@/lib/women-reps-directory";
import { getNationalRankingEligibilityThreshold } from "@/lib/national-threshold";
import { computeCountyApproval } from "@/lib/national-approval";

export const dynamic = "force-dynamic";
const responseHeaders = { "Cache-Control": "no-store" };

export async function GET(req: Request) {
  const url = new URL(req.url);
  const pollId = url.searchParams.get("pollId") ?? NATIONAL_PERFORMANCE_POLL_ID;

  if (!isServiceRoleConfigured() && !process.env.NEXT_PUBLIC_SUPABASE_URL) {
    const threshold = await getNationalRankingEligibilityThreshold();
    const rows = womenRepEntries().map((e) => {
      const counts = {
        countyCode: e.code,
        accepted: 0,
        excellent: 0,
        good: 0,
        fair: 0,
        poor: 0,
        very_poor: 0,
        insufficient: 0,
      };
      const computed = computeCountyApproval(counts, threshold);
      return {
        ...computed,
        countyName: e.county,
        countySlug: e.slug,
        representativeId: e.repId,
        representativeName: e.displayName,
        portraitSources: [],
        published: false,
        rank: null,
        positiveApprovalPct: null,
        neutralPct: null,
        negativePct: null,
      };
    });
    return NextResponse.json({
      ok: true,
      offline: true,
      aggregate: {
        pollId,
        acceptedCount: 0,
        participatingCounties: 0,
        eligiblePublishedCounties: 0,
        assessmentTerm: "2022–2027",
        updatedAt: new Date().toISOString(),
        rows,
      },
    }, { headers: responseHeaders });
  }

  try {
    const aggregate = await buildNationalAggregate(pollId);
    return NextResponse.json({ ok: true, aggregate }, { headers: responseHeaders });
  } catch (err) {
    console.error("[api/national/results] buildNationalAggregate failed:", err);
    return NextResponse.json({ ok: false, message: "Could not load national results." }, { status: 503, headers: responseHeaders });
  }
}
