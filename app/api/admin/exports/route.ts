import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getStaffRoleForUser, roleAtLeast, writeAudit } from "@/lib/staff";
import { getPublicAggregate } from "@/lib/aggregates";
import { getStaffThreshold } from "@/lib/threshold";
import { buildPublicExport, toCsv, streamCsv, streamJson, assertExportSafe, assertExportSafeDto } from "@/lib/exports";
import { getPoll } from "@/lib/polls";
import { METHODOLOGY_TEXT } from "@/lib/consent";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: false, message: "Backend not configured." }, { status: 501 });
  }
  const sb = createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  const role = await getStaffRoleForUser(user.id, user.email ?? null);
  if (!roleAtLeast(role, "viewer")) return NextResponse.json({ ok: false, message: "Insufficient privilege." }, { status: 403 });

  const url = new URL(req.url);
  const pollId = url.searchParams.get("pollId") ?? "";
  const format = url.searchParams.get("format") ?? "csv";
  const poll = await getPoll(pollId);
  if (!poll) return NextResponse.json({ ok: false, message: "Unknown poll." }, { status: 404 });

  const agg = await getPublicAggregate(pollId, await getStaffThreshold());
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

  // Streamed responses: the same restricted DTO, but without building one large
  // string in memory (matters as response volume grows). Both formats are passed
  // through the forbidden-field assertions as defense-in-depth (keys + digest values).
  assertExportSafeDto(exp);
  if (format === "json") {
    assertExportSafe(JSON.stringify(exp));
    return new NextResponse(streamJson(exp), {
      headers: {
        "content-type": "application/json",
        "content-disposition": `attachment; filename="sauti-mtaani-${pollId}.json"`,
      },
    });
  }
  assertExportSafe(toCsv(exp));
  return new NextResponse(streamCsv(exp), {
    headers: {
      "content-type": "text/csv",
      "content-disposition": `attachment; filename="sauti-mtaani-${pollId}.csv"`,
    },
  });
}
