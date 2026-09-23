import { NextResponse } from "next/server";
import { createSupabaseServerClient, createSupabaseServiceClient } from "@/lib/supabase-server";
import { getStaffRoleForUser, roleAtLeast, writeAudit } from "@/lib/staff";
import { logError } from "@/lib/observability";

export const dynamic = "force-dynamic";

const REVISION_SUFFIX = " (revision)";

/**
 * POST /api/admin/polls/[id]/version — version-and-fork a poll.
 *
 * Spec §17 requires destructive schema changes on a live poll to be blocked *or
 * versioned*. Blocking alone is a dead end for staff who need to fix a typo in
 * live wording, so this creates a new draft poll with an identical question
 * structure. The original poll and all of its responses/aggregates stay intact.
 *
 * Admin-only: this is a structural schema action, not routine editing.
 */
export async function POST(_req: Request, { params }: { params: { id: string } }) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json({ ok: false, message: "Backend not configured." }, { status: 501 });
  }
  const sb = createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  const role = await getStaffRoleForUser(user.id, user.email ?? null);
  if (!roleAtLeast(role, "admin")) {
    return NextResponse.json({ ok: false, message: "Only admins can create a new poll version." }, { status: 403 });
  }

  const svc = await createSupabaseServiceClient();
  const { data: source } = await svc
    .from("polls")
    .select("id, title, description, intro, is_perennial, is_ngaaf")
    .eq("id", params.id)
    .maybeSingle();
  const src = source as
    | { id: string; title: string; description: string; intro: string; is_perennial: boolean; is_ngaaf?: boolean | null }
    | null;
  if (!src) return NextResponse.json({ ok: false, message: "Unknown poll." }, { status: 404 });

  const { data: sourceQuestions } = await svc
    .from("questions")
    .select("id, type, prompt, is_required, display_order, max_choices, allow_other")
    .eq("poll_id", src.id)
    .order("display_order");
  const questions =
    (sourceQuestions as unknown as {
      id: string;
      type: string;
      prompt: string;
      is_required: boolean;
      display_order: number;
      max_choices: number | null;
      allow_other: boolean;
    }[] | null) ?? [];

  // Keep the title inside the DB check constraint (5..200 chars).
  const baseTitle = src.title.endsWith(REVISION_SUFFIX) ? src.title.slice(0, -REVISION_SUFFIX.length) : src.title;
  const revisionTitle = `${baseTitle.slice(0, 200 - REVISION_SUFFIX.length)}${REVISION_SUFFIX}`;

  const { data: created, error } = await svc
    .from("polls")
    .insert({
      title: revisionTitle,
      description: src.description,
      intro: src.intro,
      status: "draft",
      is_perennial: src.is_perennial,
      // A versioned NGAAF poll stays an NGAAF poll (column added in 006;
      // older rows fall back the same way listPolls does).
      is_ngaaf: typeof src.is_ngaaf === "boolean" ? src.is_ngaaf : src.id.startsWith("3333"),
      created_by: user.id,
    })
    .select("id")
    .single();
  if (error || !created) {
    logError("admin.polls.version_create_failed", error?.message ?? "no row returned");
    return NextResponse.json({ ok: false, message: "Could not create a new version." }, { status: 500 });
  }
  const newId = (created as { id: string }).id;

  try {
    for (let order = 0; order < questions.length; order++) {
      const q = questions[order];
      const { data: inserted, error: qErr } = await svc
        .from("questions")
        .insert({
          poll_id: newId,
          type: q.type,
          prompt: q.prompt,
          is_required: q.is_required,
          display_order: order,
          max_choices: q.max_choices,
          allow_other: q.allow_other,
        })
        .select("id")
        .single();
      if (qErr || !inserted) throw new Error(qErr?.message ?? "question copy failed");
      const newQid = (inserted as { id: string }).id;
      const { data: opts } = await svc
        .from("question_options")
        .select("label, display_order")
        .eq("question_id", q.id)
        .order("display_order");
      for (const o of ((opts as { label: string; display_order: number }[] | null) ?? [])) {
        const { error: oErr } = await svc
          .from("question_options")
          .insert({ question_id: newQid, label: o.label, display_order: o.display_order });
        if (oErr) throw new Error(oErr.message);
      }
    }
  } catch (err) {
    logError("admin.polls.version_question_copy_failed", err, { pollId: newId });
    await svc.from("polls").delete().eq("id", newId);
    return NextResponse.json({ ok: false, message: "Could not copy the questions. Please try again." }, { status: 500 });
  }

  await writeAudit({
    actorUserId: user.id,
    action: "poll_version_created",
    entity: "polls",
    entityId: newId,
    details: { sourcePollId: src.id, questionCount: questions.length },
  });
  return NextResponse.json({ ok: true, id: newId });
}
