import { createSupabaseServiceClient } from "./supabase-server";
import {
  browserDigest,
  decideDuplicate,
  ipDigest,
  normalizeBrowserSignal,
  type BrowserSignal,
} from "./anti-abuse";
import { submissionBodySchema } from "./validation";
import { getValidatedVoterUuidFromCookies } from "./voter";
import { writeAudit } from "./staff";
import { RATE_LIMIT_LANES, reserveRateLimit, RATE_LIMIT_DEFAULTS } from "./rate-limit";
import { NATIONAL_ASSESSMENT_TERM, NATIONAL_PERFORMANCE_POLL_ID } from "./national-constants";
import { isValidCountyCode } from "./county-codes";
import { ensureCorePollsProvisioned } from "./polls";
import { ensureNationalDirectoryRow, resolveVoterCountyCode } from "./national-submit-prep";

export type SubmissionResult =
  | { ok: true; submissionId: string; flagged: boolean }
  | {
      ok: false;
      code: "duplicate" | "rate_limited" | "invalid" | "closed" | "server" | "unregistered";
      message: string;
      retryAfter?: number;
    };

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
  const voterUuid = getValidatedVoterUuidFromCookies();
  if (!voterUuid) {
    return { ok: false, code: "unregistered", message: "Please register before voting." };
  }

  const parsed = submissionBodySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, code: "invalid", message: "Invalid submission." };
  }
  const { pollId, browserSignal, answers, countyCode: bodyCounty } = parsed.data;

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

  await ensureCorePollsProvisioned(sb);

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
  const v = voter as {
    id: string;
    ward_slug: string | null;
    age_band: string;
    gender: string;
  };

  const isNationalPerformance = pollId === NATIONAL_PERFORMANCE_POLL_ID;

  if (!isNationalPerformance && !v.ward_slug) {
    return {
      ok: false,
      code: "invalid",
      message:
        "Nairobi ward registration is required for this poll. Please register with your ward and constituency.",
    };
  }

  let submissionCounty: string | null = null;
  let representativeId: string | null = null;
  if (isNationalPerformance) {
    const voterCounty = await resolveVoterCountyCode(sb, v);
    if (!voterCounty || !isValidCountyCode(voterCounty)) {
      return {
        ok: false,
        code: "invalid",
        message:
          "Please register with your county before participating in this poll (use the national registration flow if you are outside Nairobi).",
      };
    }
    if (bodyCounty && bodyCounty !== voterCounty) {
      return { ok: false, code: "invalid", message: "County does not match your registration." };
    }
    submissionCounty = voterCounty;
    representativeId = await ensureNationalDirectoryRow(sb, voterCounty);
  }

  // --- Rate limit: atomic reservation per IP digest (rolling 60 min) ---
  const subLimits = RATE_LIMIT_DEFAULTS.submission;
  const maxPerHour = Number(process.env[subLimits.envMax] ?? subLimits.defaultMax);
  let reserved = await reserveRateLimit(sb, {
    lane: RATE_LIMIT_LANES.submission,
    ipDigest: ipD,
    max: maxPerHour,
    windowSeconds: subLimits.windowSeconds,
  });
  if (!reserved) {
    await sb.from("security_events").insert({
      poll_id: pollId,
      event_type: "rate_limit_unavailable",
      ip_digest: ipD,
      browser_digest: brD,
      details: { lane: RATE_LIMIT_LANES.submission },
    });
    reserved = { allowed: true, retryAfter: null };
  }
  if (!reserved.allowed) {
    await sb.from("security_events").insert({
      poll_id: pollId,
      event_type: "rate_limited",
      ip_digest: ipD,
      browser_digest: brD,
      details: { at: new Date().toISOString(), lane: RATE_LIMIT_LANES.submission },
    });
    return {
      ok: false,
      code: "rate_limited",
      message: "Too many attempts. Please try again later.",
      retryAfter: reserved.retryAfter,
    };
  }

  // --- Duplicate checks (authoritative: DB voter ID, not coarse browser signal) ---
  const { data: ipRows } = await sb
    .from("poll_submissions")
    .select("browser_digest, voter_id")
    .eq("poll_id", pollId)
    .eq("ip_digest", ipD)
    .limit(50);
  const { data: voterRows } = await sb
    .from("poll_submissions")
    .select("id")
    .eq("poll_id", pollId)
    .eq("voter_id", voterUuid)
    .limit(1);

  const ipMatch = ((ipRows as unknown[] | null) ?? []).length > 0;
  const voterMatch = ((voterRows as unknown[] | null) ?? []).length > 0;

  const decision = decideDuplicate({
    browserReceiptExists: ctx.receiptExists && voterMatch,
    ipMatch,
    browserMatch: voterMatch,
  });

  if (decision === "block") {
    await sb.from("security_events").insert({
      poll_id: pollId,
      event_type: "duplicate_blocked",
      ip_digest: ipD,
      browser_digest: brD,
      details: { ipMatch, browserMatch: voterMatch, receipt: ctx.receiptExists },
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

  // --- Atomic insert: submission + answers. UNIQUE(poll_id, voter_id) makes
  // concurrent duplicates race-safe.
  // Constituency is derived from ward_slug at read time (see getPublicAggregate),
  // never denormalized here, so the mapping cannot drift. ---
  const wardForInsert =
    v.ward_slug ??
    (isNationalPerformance && submissionCounty
      ? submissionCounty === "047"
        ? "nairobi-unspecified-ward"
        : `national-county-${submissionCounty}`
      : null);

  const submissionBase = {
    poll_id: pollId,
    voter_id: voterUuid,
    ward_slug: wardForInsert,
    age_band: v.age_band,
    gender: v.gender,
    ip_digest: ipD,
    browser_digest: brD,
    resubmission_suspected: flagged,
  };

  const nationalExtras =
    isNationalPerformance && submissionCounty
      ? {
          county_code: submissionCounty,
          assessment_term: NATIONAL_ASSESSMENT_TERM,
          ...(representativeId ? { representative_id: representativeId } : {}),
        }
      : {};

  let inserted: { id: string } | null = null;
  let insErr: { message?: string; code?: string } | null = null;

  const firstTry = await sb
    .from("poll_submissions")
    .insert({ ...submissionBase, ...nationalExtras })
    .select("id")
    .single();
  inserted = firstTry.data as { id: string } | null;
  insErr = firstTry.error;

  if (insErr && isNationalPerformance) {
    const msg = (insErr.message ?? "").toLowerCase();
    const fkRep =
      msg.includes("representative_id") ||
      msg.includes("women_representatives") ||
      msg.includes("foreign key");
    const nationalColumnIssue =
      msg.includes("county_code") ||
      msg.includes("assessment_term") ||
      msg.includes("column");
    const wardIssue = msg.includes("ward_slug") || msg.includes("null value");

    if (fkRep && representativeId) {
      const withoutRep = {
        ...submissionBase,
        county_code: submissionCounty,
        assessment_term: NATIONAL_ASSESSMENT_TERM,
      };
      const retry = await sb.from("poll_submissions").insert(withoutRep).select("id").single();
      inserted = retry.data as { id: string } | null;
      insErr = retry.error;
      if (!insErr) {
        await sb.from("security_events").insert({
          poll_id: pollId,
          event_type: "national_snapshot_degraded",
          ip_digest: ipD,
          browser_digest: brD,
          details: { county: submissionCounty, reason: "representative_fk" },
        });
      }
    } else if (nationalColumnIssue) {
      const retry = await sb.from("poll_submissions").insert(submissionBase).select("id").single();
      inserted = retry.data as { id: string } | null;
      insErr = retry.error;
      if (!insErr) {
        await sb.from("security_events").insert({
          poll_id: pollId,
          event_type: "national_snapshot_degraded",
          ip_digest: ipD,
          browser_digest: brD,
          details: { county: submissionCounty },
        });
      }
    } else if (wardIssue && wardForInsert && wardForInsert !== v.ward_slug) {
      const retry = await sb
        .from("poll_submissions")
        .insert({ ...submissionBase, ward_slug: wardForInsert, ...nationalExtras })
        .select("id")
        .single();
      inserted = retry.data as { id: string } | null;
      insErr = retry.error;
    }
  }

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
    const userHint =
      isNationalPerformance &&
      (msg.includes("county_code") ||
        msg.includes("representative") ||
        msg.includes("ward_slug") ||
        msg.includes("column"))
        ? " Could not save your national rating — ask an administrator to apply database migration 013, then retry."
        : "";
    return {
      ok: false,
      code: "server",
      message: `Could not save your answers. Please try again.${userHint}`,
    };
  }

  const submissionId = inserted.id;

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
