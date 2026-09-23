import { createSupabaseServiceClient } from "./supabase-server";
import {
  browserDigest,
  decideDuplicate,
  ipDigest,
  normalizeBrowserSignal,
  type BrowserSignal,
} from "./anti-abuse";
import { submissionSchema } from "./validation";
import { writeAudit } from "./staff";

export type SubmissionResult =
  | { ok: true; submissionId: string; flagged: boolean }
  | { ok: false; code: "duplicate" | "rate_limited" | "invalid" | "closed" | "server" | "unregistered"; message: string };

interface Ctx {
  normalizedIp: string | null;
  rawSignal: BrowserSignal;
  receiptExists: boolean; // client-declared; authoritative checks below still apply
}

/**
 * Atomic poll submission.
 * - Validates server-side with Zod.
 * - Enforces poll live/window state server-side.
 * - Rate-limits per IP digest (rolling 60 min, configurable).
 * - Hard-blocks matching browser digest / voter repeat via UNIQUE constraints
 *   (race-safe: concurrent duplicates cannot both commit).
 * - Never persists raw IP or raw signal components — only salted digests.
 */
export async function submitPollAtomic(
  input: unknown,
  ctx: Ctx
): Promise<SubmissionResult> {
  const parsed = submissionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, code: "invalid", message: "Invalid submission." };
  }
  const { pollId, voterUuid, browserSignal, answers } = parsed.data;

  // Validate browser signal shape strictly (malformed -> invalid, never stored raw)
  const normSignalCheck = normalizeBrowserSignal(browserSignal);
  if (!normSignalCheck || normSignalCheck.length > 200) {
    return { ok: false, code: "invalid", message: "Invalid submission." };
  }

  const ipSalt = process.env.IP_HASH_SALT;
  const fpSalt = process.env.FINGERPRINT_HASH_SALT;
  if (!ipSalt || !fpSalt) {
    return { ok: false, code: "server", message: "Server is not configured. Please try again later." };
  }

  // Same shared-bucket note as digestForRateLimit: off-Netlify every client maps
  // to the "no-ip" digest because no forwarding header is trusted. Per-client
  // precision returns on Netlify; elsewhere this is one coarse bucket.
  const ipD = ctx.normalizedIp ? ipDigest(ctx.normalizedIp, ipSalt) : ipDigest("no-ip", ipSalt);
  const brD = browserDigest(browserSignal, fpSalt);

  let sb;
  try {
    sb = await createSupabaseServiceClient();
  } catch {
    return { ok: false, code: "server", message: "Service unavailable." };
  }

  // --- Poll state (server-authoritative) ---
  const { data: poll } = await sb
    .from("polls")
    .select("id, status, opens_at, closes_at")
    .eq("id", pollId)
    .single();
  if (!poll || (poll as { status: string }).status !== "live") {
    return { ok: false, code: "closed", message: "This poll is not currently open." };
  }
  const now = Date.now();
  const p = poll as { opens_at: string | null; closes_at: string | null };
  if (p.opens_at && new Date(p.opens_at).getTime() > now) {
    return { ok: false, code: "closed", message: "This poll is not yet open." };
  }
  if (p.closes_at && new Date(p.closes_at).getTime() < now) {
    return { ok: false, code: "closed", message: "This poll has closed." };
  }

  // --- Voter must exist (registered + consented) ---
  const { data: voter } = await sb
    .from("voters")
    .select("id, ward_slug, age_band, gender")
    .eq("id", voterUuid)
    .single();
  if (!voter) {
    // Stable code (not message-matched): the client routes this to consent with
    // the poll as ?next= and the answers preserved, instead of stranding the
    // resident on an error they cannot act on.
    return { ok: false, code: "unregistered", message: "Registration is required before voting." };
  }
  const v = voter as { id: string; ward_slug: string; age_band: string; gender: string };

  // --- Rate limit: max N attempts per IP digest per rolling 60 min ---
  // Only submission-related events count: the table is shared with the public
  // Ask-assistant (assist_query), so an unfiltered count let FAQ questions eat
  // the voting budget. Block/duplicate rows are outcomes, not attempts, and
  // counting them let each rejection extend its own block.
  const maxPerHour = Number(process.env.ANTI_ABUSE_MAX_PER_HOUR ?? 10);
  const windowStart = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count: recentAttempts } = await sb
    .from("security_events")
    .select("id", { count: "exact", head: true })
    .eq("ip_digest", ipD)
    .in("event_type", ["submission_accepted", "submission_flagged_shared_network"])
    .gte("created_at", windowStart);
  const { count: recentSubs } = await sb
    .from("poll_submissions")
    .select("id", { count: "exact", head: true })
    .eq("ip_digest", ipD)
    .gte("created_at", windowStart);
  if ((recentAttempts ?? 0) + (recentSubs ?? 0) >= maxPerHour) {
    await sb.from("security_events").insert({
      poll_id: pollId,
      event_type: "rate_limited",
      ip_digest: ipD,
      browser_digest: brD,
      details: { at: new Date().toISOString() },
    });
    return { ok: false, code: "rate_limited", message: "Too many attempts. Please try again later." };
  }

  // --- Duplicate checks (authoritative: DB digests, not client receipt) ---
  const { data: ipRows } = await sb
    .from("poll_submissions")
    .select("browser_digest, voter_id")
    .eq("poll_id", pollId)
    .eq("ip_digest", ipD)
    .limit(50);
  const { data: brRows } = await sb
    .from("poll_submissions")
    .select("id")
    .eq("poll_id", pollId)
    .eq("browser_digest", brD)
    .limit(1);
  const { data: voterRows } = await sb
    .from("poll_submissions")
    .select("id")
    .eq("poll_id", pollId)
    .eq("voter_id", voterUuid)
    .limit(1);

  const ipMatch = ((ipRows as unknown[] | null) ?? []).length > 0;
  const browserMatch =
    ((brRows as unknown[] | null) ?? []).length > 0 ||
    ((voterRows as unknown[] | null) ?? []).length > 0;
  // Also treat same voter re-post as browserMatch (voter UUID is the stable id).

  const decision = decideDuplicate({
    browserReceiptExists: ctx.receiptExists,
    ipMatch,
    browserMatch,
  });

  if (decision === "block") {
    await sb.from("security_events").insert({
      poll_id: pollId,
      event_type: "duplicate_blocked",
      ip_digest: ipD,
      browser_digest: brD,
      details: { ipMatch, browserMatch, receipt: ctx.receiptExists },
    });
    return {
      ok: false,
      code: "duplicate",
      message: "This browser shows that you have already participated in this poll.",
    };
  }

  const flagged = decision === "allow_flag_shared" || decision === "allow_flag_resubmit";
  // IP-only match with different browser digest: allowed but flagged as shared network signal.

  // --- Load questions/options for server-side answer validation ---
  const { data: questions } = await sb
    .from("questions")
    .select("id, type, is_required, max_choices")
    .eq("poll_id", pollId);
  const qs = ((questions as unknown as { id: string; type: string; is_required: boolean; max_choices: number | null }[] | null) ?? []);
  const qmap = new Map(qs.map((q) => [q.id, q]));
  const { data: options } = await sb
    .from("question_options")
    .select("id, question_id, label");
  const optQ = new Map(((options as unknown as { id: string; question_id: string; label: string }[] | null) ?? []).map((o) => [o.id, o]));

  // Required coverage
  for (const q of qs) {
    if (q.is_required && !answers.some((a) => a.questionId === q.id)) {
      return { ok: false, code: "invalid", message: "Please answer all required questions." };
    }
  }

  for (const a of answers) {
    const q = qmap.get(a.questionId);
    if (!q) return { ok: false, code: "invalid", message: "Invalid submission." };
    if ("optionIds" in a) {
      const ids = a.optionIds ?? [];
      for (const oid of ids) {
        const o = optQ.get(oid);
        if (!o || o.question_id !== q.id) {
          return { ok: false, code: "invalid", message: "Invalid submission." };
        }
      }
      if (q.type === "single_choice" && ids.length !== 1) {
        return { ok: false, code: "invalid", message: "Invalid submission." };
      }
      if (q.type === "multi_choice") {
        if (ids.length < 1) return { ok: false, code: "invalid", message: "Invalid submission." };
        if (q.max_choices && ids.length > q.max_choices) {
          return { ok: false, code: "invalid", message: `Select at most ${q.max_choices} options.` };
        }
        // "None of these" exclusivity (label match, case-insensitive)
        const labels = ids.map((id) => optQ.get(id)?.label.toLowerCase() ?? "");
        if (labels.includes("none of these") && ids.length > 1) {
          return { ok: false, code: "invalid", message: `"None of these" cannot be combined with other options.` };
        }
      }
    } else if ("ratingValue" in a) {
      if (q.type !== "star_rating" && q.type !== "emoji_scale") {
        return { ok: false, code: "invalid", message: "Invalid submission." };
      }
      if (a.ratingValue < 1 || a.ratingValue > 5) {
        return { ok: false, code: "invalid", message: "Invalid submission." };
      }
    } else if ("textValue" in a) {
      if (q.type !== "open_text") return { ok: false, code: "invalid", message: "Invalid submission." };
      if ([...a.textValue].length > 500) {
        return { ok: false, code: "invalid", message: "Please keep your answer under 500 characters." };
      }
    }
  }

  // --- Atomic insert: submission + answers. UNIQUE(poll_id, voter_id) and
  // UNIQUE(poll_id, browser_digest) make concurrent duplicates race-safe.
  // Constituency is derived from ward_slug at read time (see getPublicAggregate),
  // never denormalized here, so the mapping cannot drift. ---
  const { data: inserted, error: insErr } = await sb
    .from("poll_submissions")
    .insert({
      poll_id: pollId,
      voter_id: voterUuid,
      ward_slug: v.ward_slug,
      age_band: v.age_band,
      gender: v.gender,
      ip_digest: ipD,
      browser_digest: brD,
      resubmission_suspected: flagged,
    })
    .select("id")
    .single();

  if (insErr || !inserted) {
    const msg = (insErr?.message ?? "").toLowerCase();
    if (insErr?.code === "23505" || msg.includes("duplicate") || msg.includes("unique")) {
      await sb.from("security_events").insert({
        poll_id: pollId,
        event_type: "duplicate_blocked_race",
        ip_digest: ipD,
        browser_digest: brD,
        details: {},
      });
      return {
        ok: false,
        code: "duplicate",
        message: "This browser shows that you have already participated in this poll.",
      };
    }
    return { ok: false, code: "server", message: "Could not save your answers. Please try again." };
  }

  const submissionId = (inserted as { id: string }).id;

  // Insert answers; any failure rolls back via explicit cleanup (no partial completed submission).
  try {
    for (const a of answers) {
      if ("optionIds" in a) {
        const { data: resp, error: rErr } = await sb
          .from("responses")
          .insert({ submission_id: submissionId, question_id: a.questionId })
          .select("id")
          .single();
        if (rErr || !resp) throw new Error("response insert failed");
        const rid = (resp as { id: string }).id;
        for (const oid of a.optionIds ?? []) {
          const { error: cErr } = await sb
            .from("response_choices")
            .insert({ response_id: rid, option_id: oid, other_text: a.otherText ?? null });
          if (cErr) throw cErr;
        }
      } else if ("ratingValue" in a) {
        const { error } = await sb.from("responses").insert({
          submission_id: submissionId,
          question_id: a.questionId,
          rating_value: a.ratingValue,
        });
        if (error) throw error;
      } else {
        const { error } = await sb.from("responses").insert({
          submission_id: submissionId,
          question_id: a.questionId,
          text_value: a.textValue,
        });
        if (error) throw error;
      }
    }
  } catch {
    await sb.from("poll_submissions").delete().eq("id", submissionId);
    return { ok: false, code: "server", message: "Could not save your answers. Please try again." };
  }

  await sb.from("security_events").insert({
    poll_id: pollId,
    event_type: flagged ? "submission_flagged_shared_network" : "submission_accepted",
    ip_digest: ipD,
    browser_digest: brD,
    details: { submission_id: submissionId },
  });

  await writeAudit({
    action: "submission_accepted",
    entity: "poll_submissions",
    entityId: submissionId,
    details: { poll_id: pollId, flagged },
  });

  return { ok: true, submissionId, flagged };
}
