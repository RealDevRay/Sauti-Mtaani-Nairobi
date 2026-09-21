import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getStaffRole, roleAtLeast, writeAudit } from "@/lib/staff";
import { getPublicAggregate } from "@/lib/aggregates";
import { buildPublicExport, toCsv } from "@/lib/exports";
import { getPoll } from "@/lib/polls";
import { METHODOLOGY_TEXT } from "@/lib/consent";

export async function GET(req: Request) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json({ ok: false, message: "Backend not configured." }, { status: 501 });
  }
  const sb = createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  const role = await getStaffRole(user.id);
  if (!roleAtLeast(role, "viewer")) return NextResponse.json({ ok: false, message: "Insufficient privilege." }, { status: 403 });

  const url = new URL(req.url);
  const pollId = url.searchParams.get("pollId") ?? "";
  const format = url.searchParams.get("format") ?? "csv";
  const poll = await getPoll(pollId);
  if (!poll) return NextResponse.json({ ok: false, message: "Unknown poll." }, { status: 404 });

  const agg = await getPublicAggregate(pollId, 10);
  if (!agg) return NextResponse.json({ ok: false, message: "No data." }, { status: 404 });

  const exp = buildPublicExport(agg, {
    title: poll.title,
    methodology: METHODOLOGY_TEXT,
    questions: poll.questions.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      options: q.options.map((o) => ({ id: o.id, label: o.label })),
    })),
  });

  await writeAudit({ actorUserId: user.id, action: "export_downloaded", entity: "polls", entityId: pollId, details: { format } });

  if (format === "json") {
    return new NextResponse(JSON.stringify(exp, null, 2), {
      headers: { "content-type": "application/json", "content-disposition": `attachment; filename="sauti-mtaani-${pollId}.json"` },
    });
  }
  return new NextResponse(toCsv(exp), {
    headers: { "content-type": "text/csv", "content-disposition": `attachment; filename="sauti-mtaani-${pollId}.csv"` },
  });
}
