import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getStaffRoleForUser, roleAtLeast, writeAudit } from "@/lib/staff";
import { buildCombinedReportData } from "@/lib/reports/report-data";
import { buildOutlook } from "@/lib/reports/outlook";
import { summarizeCombinedResults } from "@/lib/ai/combined-summary";
import { buildDocxReport } from "@/lib/reports/docx-report";
import { buildPdfReport } from "@/lib/reports/pdf-report";
import { AI_ACTIONS } from "@/lib/ai/models";
import { logError } from "@/lib/observability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const formatSchema = z.enum(["pdf", "docx"]);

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

  try {
    const data = await buildCombinedReportData();
    // Deterministic outlook first (auditable, no network); the AI summary is
    // grounded in it and the document prints both side by side.
    const outlook = buildOutlook(data);
    const summary = await summarizeCombinedResults(data, outlook);
    const date = data.generatedAt.slice(0, 10);
    const buffer = format === "pdf" ? await buildPdfReport(data, summary, outlook) : await buildDocxReport(data, summary, outlook);
    await writeAudit({
      actorUserId: user.id,
      action: AI_ACTIONS.combinedReportGenerated,
      entity: "reports",
      entityId: "combined",
      details: { format, source: summary.source, polls: data.totals.polls },
    });
    const contentType =
      format === "pdf"
        ? "application/pdf"
        : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    // Return the Buffer directly with an explicit length: wrapping it in
    // `new Uint8Array(buffer)` copies the bytes and dropping
    // content-length truncated downloads on Netlify's function runtime.
    return new NextResponse(buffer as unknown as BodyInit, {
      headers: {
        "content-type": contentType,
        "content-length": String(buffer.length),
        "content-disposition": `attachment; filename="sauti-mtaani-nairobi-report-${date}.${format}"`,
      },
    });
  } catch (err) {
    logError("admin.reports.combined_failed", err);
    return NextResponse.json({ ok: false, message: "Could not generate the report. Please try again." }, { status: 500 });
  }
}
