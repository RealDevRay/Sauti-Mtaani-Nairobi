import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient, createSupabaseServiceClient } from "@/lib/supabase-server";
import { getStaffRoleForUser, roleAtLeast, writeAudit } from "@/lib/staff";
import { pollCreateSchema, pollCreateWithQuestionsSchema } from "@/lib/validation";
import { z } from "zod";
import { logError } from "@/lib/observability";

export const dynamic = "force-dynamic";

async function staffOr401(min: "editor" | "admin") {
  if (!isSupabaseConfigured()) {
    return { error: NextResponse.json({ ok: false, message: "Backend not configured (preview mode)." }, { status: 501 }) };
  }
  const sb = createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { error: NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 }) };
  const role = await getStaffRoleForUser(user.id, user.email ?? null);
  if (!roleAtLeast(role, min)) {
    return { error: NextResponse.json({ ok: false, message: "Insufficient privilege." }, { status: 403 }) };
  }
  return { userId: user.id, role };
}

interface QuestionRow {
  type: string;
  prompt: string;
  isRequired: boolean;
  maxChoices: number | null;
  allowOther: boolean;
  options: { label: string }[];
}

/**
 * POST /api/admin/polls — create a draft poll with any supported question type.
 *
 * Accepts the full authoring payload ({ questions: [{type, prompt, options…}] })
 * built by /admin/polls/new. The legacy `questions: string[]` (open-text only)
 * shape is still accepted so nothing that already calls this endpoint breaks.
 *
 * Polls are always created as `draft`: publishing stays an explicit admin action
 * (PATCH /api/admin/polls/[id]) so nothing reaches residents unintentionally.
 */
export async function POST(req: Request) {
  const auth = await staffOr401("editor");
  if ("error" in auth) return auth.error;

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, message: "Invalid poll data." }, { status: 400 });
  }

  const meta = pollCreateSchema.safeParse(body);
  if (!meta.success) {
    return NextResponse.json({ ok: false, message: "Invalid poll data." }, { status: 400 });
  }

  const legacyShape =
    Array.isArray(body.questions) && (body.questions as unknown[]).every((q) => typeof q === "string");

  let questions: QuestionRow[];
  if (legacyShape) {
    const legacy = z.array(z.string().min(5).max(500)).max(20).safeParse(body.questions);
    if (!legacy.success || legacy.data.length === 0) {
      return NextResponse.json({ ok: false, message: "Invalid questions." }, { status: 400 });
    }
    questions = legacy.data.map((prompt) => ({
      type: "open_text",
      prompt,
      isRequired: false,
      maxChoices: null,
      allowOther: false,
      options: [],
    }));
  } else {
    const parsed = pollCreateWithQuestionsSchema.safeParse(body);
    if (!parsed.success) {
      // Plain-language, no stack traces or schema dumps (SECURITY.md).
      return NextResponse.json(
        { ok: false, message: "Please check the poll questions and try again." },
        { status: 400 }
      );
    }
    questions = parsed.data.questions.map((q) => ({
      type: q.type,
      prompt: q.prompt,
      isRequired: q.isRequired,
      maxChoices: q.type === "multi_choice" ? (q.maxChoices ?? null) : null,
      allowOther: q.allowOther,
      options: q.options,
    }));
  }
  const svc = await createSupabaseServiceClient();
  const { data: poll, error } = await svc
    .from("polls")
    .insert({
      title: meta.data.title,
      description: meta.data.description ?? "",
      intro: meta.data.intro ?? "",
      status: "draft",
      is_perennial: meta.data.isPerennial,
      opens_at: meta.data.opensAt || null,
      closes_at: meta.data.closesAt || null,
      created_by: auth.userId,
    })
    .select("id")
    .single();
  if (error || !poll) {
    logError("admin.polls.create_failed", error?.message ?? "no row returned");
    return NextResponse.json({ ok: false, message: "Could not create poll." }, { status: 500 });
  }
  const pid = (poll as { id: string }).id;

  // Insert questions (and their options) in display_order; on any failure remove
  // the parent poll so a half-authored poll can never be published by mistake.
  try {
    for (let order = 0; order < questions.length; order++) {
      const q = questions[order];
      const { data: inserted, error: qErr } = await svc
        .from("questions")
        .insert({
          poll_id: pid,
          type: q.type,
          prompt: q.prompt,
          is_required: q.isRequired,
          display_order: order,
          max_choices: q.maxChoices,
          allow_other: q.allowOther,
        })
        .select("id")
        .single();
      if (qErr || !inserted) throw new Error(qErr?.message ?? "question insert failed");
      const qid = (inserted as { id: string }).id;
      for (let i = 0; i < q.options.length; i++) {
        const { error: oErr } = await svc
          .from("question_options")
          .insert({ question_id: qid, label: q.options[i].label, display_order: i });
        if (oErr) throw new Error(oErr.message);
      }
    }
  } catch (err) {
    logError("admin.polls.question_insert_failed", err, { pollId: pid });
    await svc.from("polls").delete().eq("id", pid);
    return NextResponse.json(
      { ok: false, message: "Could not save the poll questions. Please try again." },
      { status: 500 }
    );
  }

  await writeAudit({
    actorUserId: auth.userId,
    action: "poll_created",
    entity: "polls",
    entityId: pid,
    details: {
      title: meta.data.title,
      questionCount: questions.length,
      types: [...new Set(questions.map((q) => q.type))],
    },
  });
  return NextResponse.json({ ok: true, id: pid });
}
