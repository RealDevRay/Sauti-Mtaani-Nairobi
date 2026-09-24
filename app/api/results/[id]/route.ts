import { NextResponse } from "next/server";
import { z } from "zod";
import { getPublicAggregate } from "@/lib/aggregates";
import { getPoll } from "@/lib/polls";
import { getPublicThreshold } from "@/lib/threshold";

export const revalidate = 5;

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  // UUID-checked like every other route: a malformed id is a clean 400,
  // never a Supabase-shaped error.
  if (!z.string().uuid().safeParse(params.id).success) {
    return NextResponse.json({ ok: false, message: "Invalid poll id." }, { status: 400 });
  }
  const poll = await getPoll(params.id);
  if (!poll) return NextResponse.json({ ok: false }, { status: 404 });
  try {
    const agg = await getPublicAggregate(params.id, await getPublicThreshold());
    if (!agg) return NextResponse.json({ ok: true, poll, aggregate: null, offline: true });
    return NextResponse.json(
      { ok: true, poll, aggregate: agg },
      {
        headers: {
          "Cache-Control": "public, s-maxage=5, stale-while-revalidate=10",
        },
      }
    );
  } catch {
    return NextResponse.json({ ok: true, poll, aggregate: null, offline: true });
  }
}
