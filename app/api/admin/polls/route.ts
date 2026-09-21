import { NextResponse } from "next/server";
import { createSupabaseServerClient, createSupabaseServiceClient } from "@/lib/supabase-server";
import { getStaffRole, roleAtLeast, writeAudit } from "@/lib/staff";
import { pollCreateSchema } from "@/lib/validation";
import { z } from "zod";

async function staffOr401(min: "editor" | "admin") {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return { error: NextResponse.json({ ok: false, message: "Backend not configured (preview mode)." }, { status: 501 }) };
  }
  const sb = createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { error: NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 }) };
  const role = await getStaffRole(user.id);
  if (!roleAtLeast(role, min)) {
    return { error: NextResponse.json({ ok: false, message: "Insufficient privilege." }, { status: 403 }) };
  }
  return { userId: user.id, role };
}

export async function POST(req: Request) {
  const auth = await staffOr401("editor");
  if ("error" in auth) return auth.error;
  const body = await req.json().catch(() => null);
  const parsed = pollCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Invalid poll data." }, { status: 400 });
  }
  const questions = z.array(z.string().min(5).max(500)).max(20).safeParse((body as { questions?: unknown }).questions ?? []);
  if (!questions.success) {
    return NextResponse.json({ ok: false, message: "Invalid questions." }, { status: 400 });
  }
  const svc = await createSupabaseServiceClient();
  const { data: poll, error } = await svc
    .from("polls")
    .insert({
      title: parsed.data.title,
      description: parsed.data.description ?? "",
      intro: parsed.data.intro ?? "",
      status: "draft",
      is_perennial: parsed.data.isPerennial,
      created_by: auth.userId,
    })
    .select("id")
    .single();
  if (error || !poll) {
    return NextResponse.json({ ok: false, message: "Could not create poll." }, { status: 500 });
  }
  const pid = (poll as { id: string }).id;
  let order = 0;
  for (const prompt of questions.data) {
    await svc.from("questions").insert({
      poll_id: pid, type: "open_text", prompt, is_required: false, display_order: order++,
    });
  }
  await writeAudit({ actorUserId: auth.userId, action: "poll_created", entity: "polls", entityId: pid, details: { title: parsed.data.title } });
  return NextResponse.json({ ok: true, id: pid });
}
