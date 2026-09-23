import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getStaffRoleForUser, roleAtLeast, writeAudit } from "@/lib/staff";
import { buildCombinedReportData } from "@/lib/reports/report-data";
import { buildOutlook, buildProbabilities } from "@/lib/reports/outlook";
import { summarizeCombinedResults } from "@/lib/ai/combined-summary";
import { buildDocxReport } from "@/lib/reports/docx-report";
import { buildPdfReport } from "@/lib/reports/pdf-report";
import { AI_ACTIONS } from "@/lib/ai/models";
import { logError } from "@/lib/observability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
// Report generation assembles aggregates for every poll, then renders a PDF —
// the default serverless limit is too tight on distant DB regions (the data
// stage alone took ~18s serialized; parallelized it is ~2s, but the whole
// document still needs headroom). Vercel clamps this to the plan maximum.
export const maxDuration = 60;

const formatSchema = z.enum(["pdf", "docx"]);
// Optional ?polls=<uuid>,<uuid> — generate for a selection instead of all polls.
const pollsSchema = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(,[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})*$/i);

export async function GET(req: Request) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json({ ok: false, message: "Backend not configured." }, { status: 501 });
  }
  const sb = createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  const role = await getStaffRoleForUser(user.id, user.email ?? null);
  if (!roleAtLeast(role, "viewer")) return NextResponse.json({ ok: false, message: "Insufficient privilege." }, { status: 403 });

  const url = new URL(req.url);
  const parsed = formatSchema.safeParse(url.searchParams.get("format"));
  if (!parsed.success) return NextResponse.json({ ok: false, message: "Invalid format. Use ?format=pdf|docx." }, { status: 400 });
  const format = parsed.data;
  // Poll selection: absent/empty = all polls. Malformed ids are a 400 (not a
  // silent all-polls fallback) so a staff typo never generates the wrong report.
  const rawPolls = url.searchParams.get("polls")?.trim() ?? "";
  let include: string[] | undefined;
  if (rawPolls) {
    const ids = rawPolls.split(",").map((s) => s.trim()).filter(Boolean);
    if (ids.length === 0 || !pollsSchema.safeParse(rawPolls).success) {
      return NextResponse.json({ ok: false, message: "Invalid poll selection." }, { status: 400 });
    }
    include = ids;
  }

  try {
    const data = await buildCombinedReportData(undefined, include);
    // Deterministic outlook first (auditable, no network); the AI summary is
    // grounded in it and the document prints both side by side.
    const outlook = buildOutlook(data);
    const probabilities = buildProbabilities(data);
    // Bounded timeout for AI summary ensures PDF generation finishes well within serverless duration limits
    const summary = await summarizeCombinedResults(data, outlook, format === "pdf" ? 3500 : 7000);
    const date = data.generatedAt.slice(0, 10);
    const buffer = format === "pdf"
      ? await buildPdfReport(data, summary, outlook, probabilities)
      : await buildDocxReport(data, summary, outlook, probabilities);
    await writeAudit({
      actorUserId: user.id,
      action: AI_ACTIONS.combinedReportGenerated,
      entity: "reports",
      entityId: "combined",
      details: { format, source: summary.source, polls: data.totals.polls, selected: include?.length ?? "all", headline: probabilities.headline ? { prompt: probabilities.headline.prompt, leader: probabilities.headline.leader, probability: probabilities.headline.leaderProbability, confidence: probabilities.headline.confidence } : null },
    });
    const contentType =
      format === "pdf"
        ? "application/pdf"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    const body = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    return new NextResponse(body as unknown as BodyInit, {
      headers: {
        "content-type": contentType,
        "content-length": String(body.byteLength),
        "content-disposition": `attachment; filename="sauti-mtaani-nairobi-report-${date}.${format}"`,
        "cache-control": "no-store, max-age=0",
      },
    });
  } catch (err) {
    logError("admin.reports.combined_failed", err);
    const detail = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ ok: false, message: `Could not generate the report: ${detail}` }, { status: 500 });
  }
}
