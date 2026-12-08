/**
 * Launch seed: synthetic national poll votes per operator specification.
 * Requires CONFIRM_DEMO_SEED=I_UNDERSTAND and service role env.
 *
 * Usage: CONFIRM_DEMO_SEED=I_UNDERSTAND npx tsx scripts/seed-national-launch-votes.ts
 */
import "dotenv/config";
import { randomUUID, randomBytes } from "crypto";
import { createClient } from "@supabase/supabase-js";
import {
  NATIONAL_ASSESSMENT_TERM,
  NATIONAL_PERFORMANCE_POLL_ID,
  NATIONAL_PERFORMANCE_QUESTION_ID,
  NATIONAL_RATING_OPTION_IDS,
} from "../lib/national-constants";
import { womenRepByCountyCode, womenRepEntries } from "../lib/women-reps-directory";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (process.env.CONFIRM_DEMO_SEED !== "I_UNDERSTAND") {
  console.error("Set CONFIRM_DEMO_SEED=I_UNDERSTAND to run.");
  process.exit(1);
}
if (!url || !key) {
  console.error("Missing Supabase env.");
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false } });

/** Top 20 — vote totals and descending target positive approval % for ranking. */
const TOP20: { code: string; votes: number; targetPct: number }[] = [
  { code: "047", votes: 40, targetPct: 94 },
  { code: "029", votes: 29, targetPct: 92 },
  { code: "020", votes: 25, targetPct: 90 },
  { code: "012", votes: 22, targetPct: 88 },
  { code: "040", votes: 21, targetPct: 86 },
  { code: "016", votes: 20, targetPct: 84 },
  { code: "042", votes: 20, targetPct: 82 },
  { code: "021", votes: 19, targetPct: 80 },
  { code: "017", votes: 18, targetPct: 78 },
  { code: "025", votes: 17, targetPct: 76 },
  { code: "023", votes: 16, targetPct: 74 },
  { code: "045", votes: 15, targetPct: 72 },
  { code: "037", votes: 14, targetPct: 70 },
  { code: "043", votes: 13, targetPct: 68 },
  { code: "035", votes: 12, targetPct: 66 },
  { code: "022", votes: 11, targetPct: 64 },
  { code: "031", votes: 10, targetPct: 62 },
  { code: "015", votes: 9, targetPct: 60 },
  { code: "019", votes: 8, targetPct: 58 },
  { code: "010", votes: 7, targetPct: 56 },
];

function splitRatings(substantive: number, targetPositivePct: number) {
  const positive = Math.min(substantive, Math.max(0, Math.round((substantive * targetPositivePct) / 100)));
  const excellent = Math.min(substantive, Math.ceil(positive * 0.75));
  const good = positive - excellent;
  let rest = substantive - positive;
  const fair = Math.ceil(rest / 2);
  const poor = rest - fair;
  return { excellent, good, fair, poor, very_poor: 0 };
}

function pickOptionId(key: keyof ReturnType<typeof splitRatings> | "insufficient"): string {
  const map = {
    excellent: NATIONAL_RATING_OPTION_IDS.excellent,
    good: NATIONAL_RATING_OPTION_IDS.good,
    fair: NATIONAL_RATING_OPTION_IDS.fair,
    poor: NATIONAL_RATING_OPTION_IDS.poor,
    very_poor: NATIONAL_RATING_OPTION_IDS.veryPoor,
    insufficient: NATIONAL_RATING_OPTION_IDS.insufficient,
  };
  return map[key as keyof typeof map] ?? NATIONAL_RATING_OPTION_IDS.good;
}

function buildBallots(substantive: number, targetPct: number): string[] {
  const c = splitRatings(substantive, targetPct);
  const ids: string[] = [];
  for (let i = 0; i < c.excellent; i++) ids.push(pickOptionId("excellent"));
  for (let i = 0; i < c.good; i++) ids.push(pickOptionId("good"));
  for (let i = 0; i < c.fair; i++) ids.push(pickOptionId("fair"));
  for (let i = 0; i < c.poor; i++) ids.push(pickOptionId("poor"));
  for (let i = 0; i < c.very_poor; i++) ids.push(pickOptionId("very_poor"));
  return ids;
}

async function insertVote(countyCode: string, optionId: string) {
  const rep = womenRepByCountyCode(countyCode);
  if (!rep) throw new Error(`No rep for ${countyCode}`);
  const voterId = randomUUID();
  const submissionId = randomUUID();
  const digest = randomBytes(16).toString("hex");

  const { error: voterErr } = await sb.from("voters").insert({
    id: voterId,
    county_code: countyCode,
    ward_slug: countyCode === "047" ? "nairobi-seed-ward" : null,
    ward_name: countyCode === "047" ? "Seed" : null,
    constituency: countyCode === "047" ? "Seed" : null,
    age_band: "25–34",
    gender: "Prefer not to say",
    consent_text_version: "v1",
    consent_timestamp: new Date().toISOString(),
  });
  if (voterErr) throw voterErr;

  const { error: subErr } = await sb.from("poll_submissions").insert({
    id: submissionId,
    poll_id: NATIONAL_PERFORMANCE_POLL_ID,
    voter_id: voterId,
    ward_slug: countyCode === "047" ? "nairobi-seed-ward" : `national-county-${countyCode}`,
    age_band: "25–34",
    gender: "Prefer not to say",
    ip_digest: digest,
    browser_digest: digest,
    county_code: countyCode,
    representative_id: rep.repId,
    assessment_term: NATIONAL_ASSESSMENT_TERM,
  });
  if (subErr) throw subErr;

  const { data: resp, error: rErr } = await sb
    .from("responses")
    .insert({ submission_id: submissionId, question_id: NATIONAL_PERFORMANCE_QUESTION_ID })
    .select("id")
    .single();
  if (rErr || !resp) throw rErr;

  const { error: cErr } = await sb.from("response_choices").insert({
    response_id: (resp as { id: string }).id,
    option_id: optionId,
  });
  if (cErr) throw cErr;
}

async function main() {
  const topCodes = new Set(TOP20.map((t) => t.code));
  let total = 0;

  for (const spec of TOP20) {
    const ballots = buildBallots(spec.votes, spec.targetPct);
    for (const optionId of ballots) {
      await insertVote(spec.code, optionId);
      total += 1;
    }
    console.log(`${spec.code}: ${ballots.length} votes`);
  }

  let i = 0;
  for (const entry of womenRepEntries()) {
    if (topCodes.has(entry.code)) continue;
    const n = 3 + (i % 2);
    const ballots = buildBallots(n, 62);
    for (const optionId of ballots) {
      await insertVote(entry.code, optionId);
      total += 1;
    }
    i += 1;
  }

  await sb.from("security_events").insert({
    poll_id: NATIONAL_PERFORMANCE_POLL_ID,
    event_type: "demo_launch_seed",
    details: { total_votes: total, at: new Date().toISOString() },
  });

  console.log(`Done. Inserted ${total} seeded votes.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});