import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient, createSupabaseServiceClient } from "@/lib/supabase-server";
import { getStaffRoleForUser, roleAtLeast, writeAudit } from "@/lib/staff";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: false, message: "Backend not configured." }, { status: 501 });
  }
  const sb = createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  const role = await getStaffRoleForUser(user.id, user.email ?? null);
  if (!roleAtLeast(role, "admin")) {
    return NextResponse.json({ ok: false, message: "Only admins can publish or close polls." }, { status: 403 });
  }
  const body = await req.json().catch(() => null);
  const parsed = z.object({ status: z.enum(["live", "closed"]) }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, message: "Invalid status." }, { status: 400 });

  const svc = await createSupabaseServiceClient();
  const { count: qCount } = await svc.from("questions").select("id", { count: "exact", head: true }).eq("poll_id", params.id);
  if (parsed.data.status === "live" && (qCount ?? 0) < 1) {
    return NextResponse.json({ ok: false, message: "A poll needs at least one question before publishing." }, { status: 400 });
  }
  const { error } = await svc.from("polls").update({ status: parsed.data.status }).eq("id", params.id);
  if (error) return NextResponse.json({ ok: false, message: "Could not update poll." }, { status: 500 });
  await writeAudit({ actorUserId: user.id, action: parsed.data.status === "live" ? "poll_published" : "poll_closed", entity: "polls", entityId: params.id, details: {} });
  return NextResponse.json({ ok: true });
}
