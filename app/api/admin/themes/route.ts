import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient, createSupabaseServiceClient } from "@/lib/supabase-server";
import { getStaffRoleForUser, roleAtLeast, writeAudit } from "@/lib/staff";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: false, message: "Backend not configured." }, { status: 501 });
  }
  const sb = createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  const role = await getStaffRoleForUser(user.id, user.email ?? null);
  if (!roleAtLeast(role, "editor")) return NextResponse.json({ ok: false, message: "Insufficient privilege." }, { status: 403 });

  const parsed = z.object({ responseId: z.string().uuid(), themeIds: z.array(z.string().uuid()).max(10) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, message: "Invalid." }, { status: 400 });

  const svc = await createSupabaseServiceClient();
  const { error: delErr } = await svc.from("response_theme_assignments").delete().eq("response_id", parsed.data.responseId);
  if (delErr) {
    return NextResponse.json({ ok: false, message: "Could not save themes. Please try again." }, { status: 500 });
  }
  // One batched insert with error checking: a partial write must never read
  // as success, or the response silently loses tags that feed public aggregates.
  if (parsed.data.themeIds.length > 0) {
    const { error: insErr } = await svc.from("response_theme_assignments").insert(
      parsed.data.themeIds.map((tid) => ({ response_id: parsed.data.responseId, theme_id: tid, assigned_by: user.id }))
    );
    if (insErr) {
      // No audit entry: the update did not happen, so logging success would lie.
      return NextResponse.json({ ok: false, message: "Could not save themes. Please try again." }, { status: 500 });
    }
  }
  await writeAudit({ actorUserId: user.id, action: "themes_updated", entity: "responses", entityId: parsed.data.responseId, details: { count: parsed.data.themeIds.length } });
  return NextResponse.json({ ok: true });
}
