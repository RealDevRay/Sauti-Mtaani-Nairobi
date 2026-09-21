import { NextResponse } from "next/server";
import { getPublicAggregate } from "@/lib/aggregates";
import { getPoll } from "@/lib/polls";

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const poll = await getPoll(params.id);
  if (!poll) return NextResponse.json({ ok: false }, { status: 404 });
  try {
    const agg = await getPublicAggregate(params.id, 10);
    if (!agg) return NextResponse.json({ ok: true, poll, aggregate: null, offline: true });
    return NextResponse.json({ ok: true, poll, aggregate: agg });
  } catch {
    return NextResponse.json({ ok: true, poll, aggregate: null, offline: true });
  }
}
