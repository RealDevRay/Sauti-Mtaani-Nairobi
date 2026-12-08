#!/usr/bin/env node
/**
 * Read-only national Women Reps schema + data sanity check (migration 013/014).
 *
 * Usage: npm run db:check-national
 * Requires .env.local with NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.
 */
import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

/** Keep in sync with lib/national-constants.ts */
const NATIONAL_PERFORMANCE_POLL_ID = "a1111111-1111-4111-8111-111111111101";

function loadEnvLocal() {
  for (const path of [".env.local", ".env"]) {
    if (!existsSync(path)) continue;
    const env = {};
    for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let value = trimmed.slice(eq + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      env[key] = value;
    }
    return env;
  }
  console.error("No .env.local or .env found.");
  process.exit(1);
}

function fail(messages, code = 1) {
  for (const m of messages) console.error(m);
  process.exit(code);
}

async function main() {
  const env = loadEnvLocal();
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    fail(["Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local"]);
  }

  console.log(`National DB check — ${url}\n`);
  const sb = createClient(url, serviceKey, { auth: { persistSession: false } });

  let errors = 0;
  const warn = (msg) => console.log(`  [WARN] ${msg}`);
  const ok = (msg) => console.log(`  [OK]   ${msg}`);
  const bad = (msg) => {
    console.log(`  [FAIL] ${msg}`);
    errors += 1;
  };

  console.log("-- Migration 013 tables --");
  for (const table of ["counties", "women_representatives"]) {
    const { error, count } = await sb.from(table).select("*", { count: "exact", head: true });
    if (error) bad(`${table}: ${error.message}`);
    else ok(`${table} (${count ?? "?"} rows)`);
  }

  const { count: countyRows, error: countyErr } = await sb.from("counties").select("*", { count: "exact", head: true });
  if (!countyErr && countyRows !== 47) {
    warn(`counties: expected 47, found ${countyRows ?? 0} — run scripts/import-women-reps.ts`);
  }

  console.log("\n-- voters.county_code (013) --");
  const { error: voterColErr } = await sb.from("voters").select("county_code").limit(1);
  if (voterColErr) bad(`voters.county_code: ${voterColErr.message}`);
  else {
    const { count: withCounty } = await sb
      .from("voters")
      .select("*", { count: "exact", head: true })
      .not("county_code", "is", null);
    ok(`voters.county_code column readable (${withCounty ?? 0} voters with county set)`);
  }

  console.log("\n-- poll_submissions national columns --");
  const { data: subSample, error: subColErr } = await sb
    .from("poll_submissions")
    .select("id, county_code, representative_id, assessment_term, ward_slug")
    .eq("poll_id", NATIONAL_PERFORMANCE_POLL_ID)
    .limit(5);
  if (subColErr) bad(`poll_submissions national columns: ${subColErr.message}`);
  else ok(`poll_submissions columns OK (sampled ${subSample?.length ?? 0} row(s))`);

  const { count: nationalTotal } = await sb
    .from("poll_submissions")
    .select("*", { count: "exact", head: true })
    .eq("poll_id", NATIONAL_PERFORMANCE_POLL_ID);
  const { count: nationalWithCounty } = await sb
    .from("poll_submissions")
    .select("*", { count: "exact", head: true })
    .eq("poll_id", NATIONAL_PERFORMANCE_POLL_ID)
    .not("county_code", "is", null);
  const missingCounty = (nationalTotal ?? 0) - (nationalWithCounty ?? 0);
  console.log(`  National poll submissions: ${nationalTotal ?? 0} total, ${nationalWithCounty ?? 0} with county_code`);
  if (missingCounty > 0) {
    warn(`${missingCounty} national submission(s) missing county_code — re-register voters or re-submit after 013`);
  }

  if (nationalWithCounty > 0) {
    const { data: byCounty } = await sb
      .from("poll_submissions")
      .select("county_code")
      .eq("poll_id", NATIONAL_PERFORMANCE_POLL_ID)
      .not("county_code", "is", null);
    const distinct = new Set((byCounty ?? []).map((r) => r.county_code));
    console.log(`  Participating counties in submissions: ${distinct.size}`);
  }

  console.log("\n-- Migration 014 threshold --");
  const { data: setting, error: setErr } = await sb
    .from("app_settings")
    .select("value")
    .eq("key", "national_ranking_eligibility_threshold")
    .maybeSingle();
  if (setErr) bad(`app_settings: ${setErr.message}`);
  else if (!setting) bad("national_ranking_eligibility_threshold missing — apply 014");
  else if (String(setting.value).replace(/"/g, "") !== "1") {
    warn(`threshold is ${setting.value} (expected 1 after 014) — rankings may hide single-vote counties`);
  } else ok("national_ranking_eligibility_threshold = 1");

  console.log("\n-- National aggregate RPCs (013) --");
  const { data: grouped, error: rpc1 } = await sb.rpc("national_performance_option_counts", {
    p_poll_id: NATIONAL_PERFORMANCE_POLL_ID,
  });
  if (rpc1) bad(`national_performance_option_counts: ${rpc1.message}`);
  else ok(`national_performance_option_counts (${(grouped ?? []).length} grouped rows)`);

  const { data: acc, error: rpc2 } = await sb.rpc("national_submission_counts_by_county", {
    p_poll_id: NATIONAL_PERFORMANCE_POLL_ID,
  });
  if (rpc2) bad(`national_submission_counts_by_county: ${rpc2.message}`);
  else ok(`national_submission_counts_by_county (${(acc ?? []).length} counties)`);

  console.log("\n-- National poll row --");
  const { data: poll, error: pollErr } = await sb
    .from("polls")
    .select("id, title, status, scope, poll_kind")
    .eq("id", NATIONAL_PERFORMANCE_POLL_ID)
    .maybeSingle();
  if (pollErr || !poll) bad(pollErr?.message ?? "National performance poll row missing from polls table");
  else ok(`${poll.title} (${poll.status}, scope=${poll.scope ?? "null"})`);

  console.log("\nSummary:");
  if (errors > 0) {
    console.log(`  ${errors} failure(s). Apply supabase/migrations/013_*.sql and 014_*.sql in the SQL editor.`);
    process.exit(1);
  }
  console.log("  National schema and RPCs look good.");
  if (missingCounty > 0 || (countyRows ?? 0) !== 47) {
    console.log("  Warnings above are operational — fix with import/seed if needed.");
    process.exit(2);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error("Check failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});