import { NextResponse } from "next/server";
import { createSupabaseServerClient, createSupabaseServiceClient } from "@/lib/supabase-server";
import { getStaffRole, roleAtLeast, writeAudit } from "@/lib/staff";
import { z } from "zod";

export async function POST(req: Request) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json({ ok: false, message: "Backend not configured." }, { status: 501 });
  }
  const sb = createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  const role = await getStaffRole(user.id);
  if (!roleAtLeast(role, "editor")) return NextResponse.json({ ok: false, message: "Insufficient privilege." }, { status: 403 });

  const parsed = z.object({ responseId: z.string().uuid(), themeIds: z.array(z.string().uuid()).max(10) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, message: "Invalid." }, { status: 400 });

  const svc = await createSupabaseServiceClient();
  await svc.from("response_theme_assignments").delete().eq("response_id", parsed.data.responseId);
  for (const tid of parsed.data.themeIds) {
    await svc.from("response_theme_assignments").insert({ response_id: parsed.data.responseId, theme_id: tid, assigned_by: user.id });
  }
  await writeAudit({ actorUserId: user.id, action: "themes_updated", entity: "responses", entityId: parsed.data.responseId, details: { count: parsed.data.themeIds.length } });
  return NextResponse.json({ ok: true });
}
