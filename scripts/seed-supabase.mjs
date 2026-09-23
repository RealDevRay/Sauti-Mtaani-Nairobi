#!/usr/bin/env node
/**
 * Idempotent Supabase seed via supabase-js (service-role), mirroring the
 * `insert ... on conflict do nothing` statements embedded in
 * supabase/migrations/001_init.sql and supabase/seed.sql, without requiring
 * the Supabase CLI or a direct Postgres connection string.
 *
 * Safe to run multiple times. Never touches voters/submissions/responses.
 *
 * Usage: node scripts/seed-supabase.mjs
 */
import { readFileSync, existsSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const path = ".env.local";
  if (!existsSync(path)) {
    console.error("No .env.local found. Copy .env.local.example first.");
    process.exit(1);
  }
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

const env = loadEnvLocal();
const url = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
const client = createClient(url, serviceKey, { auth: { persistSession: false } });

async function upsert(table, rows, onConflict) {
  const { error, count } = await client
    .from(table)
    .upsert(rows, { onConflict, ignoreDuplicates: true, count: "exact" });
  if (error) {
    console.log(`  [FAIL] ${table} — ${error.message}`);
    return false;
  }
  console.log(`  [OK]   ${table}: ${rows.length} row(s) submitted`);
  return true;
}

async function main() {
  console.log(`Project: ${url}\n`);

  console.log("-- consent_versions --");
  await upsert(
    "consent_versions",
    [
      {
        version: "v1",
        text:
          "OFFICIAL CONSENT NOTICE — Sauti Mtaani Nairobi. Controller: Office of the Nairobi Woman Representative, Hon. Esther Passaris (NGAAF Patron, Nairobi County). We collect: your ward, age band, gender, optional first name, your poll answers, consent version and time. To limit repeat submissions we process a one-way salted network digest and a coarse browser signal (browser family, screen size class, timezone, language); we never store raw network addresses or detailed device fingerprints. Purpose: understand resident priorities and improve programmes and services. Participation is voluntary and has no effect on eligibility for bursaries, NGAAF programmes, government assistance, public services, opportunities, or benefits. Default retention is 24 months. You may request deletion at any time via Delete My Data. Contact the Controller via the details in the footer.",
        is_active: true,
      },
    ],
    "version"
  );

  console.log("\n-- app_settings --");
  await upsert(
    "app_settings",
    [
      { key: "small_cell_threshold", value: 1 },
      { key: "staff_small_cell_threshold", value: 1 },
      { key: "rate_limit_max_per_hour", value: 10 },
      { key: "rate_limit_window_minutes", value: 60 },
      { key: "alert_vote_count", value: 50 },
      { key: "alert_window_minutes", value: 10 },
      { key: "retention_months", value: 24 },
      {
        key: "methodology_text",
        value:
          "These results come from an online, self-selected group of participants. They are not necessarily representative of the Nairobi population and should not be interpreted as a scientific opinion poll.",
      },
      { key: "ai_assist_enabled", value: true },
      { key: "ai_daily_call_budget", value: 200 },
    ],
    "key"
  );

  console.log("\n-- open_text_themes --");
  await upsert(
    "open_text_themes",
    [
      { slug: "bursary-delay", display_name: "Bursary delays" },
      { slug: "water", display_name: "Water" },
      { slug: "roads", display_name: "Roads & drainage" },
      { slug: "healthcare", display_name: "Healthcare" },
      { slug: "jobs", display_name: "Jobs & economy" },
      { slug: "praise", display_name: "Praise / satisfaction" },
      { slug: "office-response", display_name: "Office responsiveness" },
    ],
    "slug"
  );

  console.log("\n-- polls (A–E) --");
  await upsert(
    "polls",
    [
      {
        id: "55555555-5555-4555-8555-555555555555",
        title: "Nairobi Woman Representative 2027 Survey",
        description:
          "Who should represent Nairobi as Woman Representative? Pick your preferred candidate.",
        intro: "A live ranking poll of declared and potential contenders for the Nairobi Woman Representative seat. One submission per browser per poll. Results update live as residents vote.",
        status: "live",
        is_perennial: false,
      },
      {
        id: "11111111-1111-4111-8111-111111111111",
        title: "How is Hon. Esther Passaris performing?",
        description:
          "Rate the Nairobi Woman Representative and name the priority area that matters most to you.",
        intro: "",
        status: "live",
        is_perennial: false,
      },
      {
        id: "22222222-2222-4222-8222-222222222222",
        title: "Satisfaction check: responsiveness & accessibility",
        description:
          "Tell us how easy it is to reach the Woman Representative's office and whether it listens to residents.",
        intro: "",
        status: "live",
        is_perennial: false,
      },
      {
        id: "33333333-3333-4333-8333-333333333333",
        title: "NGAAF programmes & funds: what do you know, what do you need?",
        description: "Awareness and experience of NGAAF-supported programmes in Nairobi County.",
        intro:
          "Hon. Esther Passaris is the NGAAF Patron for Nairobi County. This poll asks Nairobi residents about their awareness and experience of NGAAF-supported programmes and the kinds of support residents believe should be prioritised.",
        status: "live",
        is_perennial: false,
      },
      {
        id: "44444444-4444-4444-8444-444444444444",
        title: "What should Nairobi prioritise?",
        description: "Pick the most urgent issues in your ward. This poll stays open all year.",
        intro: "",
        status: "live",
        is_perennial: true,
      },
    ],
    "id"
  );

  console.log("\n-- questions --");
  await upsert(
    "questions",
    [
      { id: "a0000000-0000-4000-8000-000000000001", poll_id: "11111111-1111-4111-8111-111111111111", type: "emoji_scale", prompt: "Overall, how would you rate Hon. Esther Passaris's performance as your Nairobi Woman Representative?", is_required: true, display_order: 0, allow_other: false },
      { id: "a0000000-0000-4000-8000-000000000002", poll_id: "11111111-1111-4111-8111-111111111111", type: "single_choice", prompt: "Which of her priority areas matters most to you?", is_required: true, display_order: 1, allow_other: false },
      { id: "a0000000-0000-4000-8000-000000000003", poll_id: "11111111-1111-4111-8111-111111111111", type: "open_text", prompt: "In your own words, what is the ONE thing she should focus on or improve in the next year?", is_required: false, display_order: 2, allow_other: false },
      { id: "b0000000-0000-4000-8000-000000000001", poll_id: "22222222-2222-4222-8222-222222222222", type: "star_rating", prompt: "How satisfied are you with how easy it is to reach or get a response from the Woman Representative's office?", is_required: true, display_order: 0, allow_other: false },
      { id: "b0000000-0000-4000-8000-000000000002", poll_id: "22222222-2222-4222-8222-222222222222", type: "single_choice", prompt: "If you or someone you know has ever approached the office for help, what happened?", is_required: true, display_order: 1, allow_other: false },
      { id: "b0000000-0000-4000-8000-000000000003", poll_id: "22222222-2222-4222-8222-222222222222", type: "emoji_scale", prompt: "How satisfied are you that the office listens to ordinary residents like you?", is_required: true, display_order: 2, allow_other: false },
      { id: "c0000000-0000-4000-8000-000000000001", poll_id: "33333333-3333-4333-8333-333333333333", type: "single_choice", prompt: "Before today, had you heard of NGAAF?", is_required: true, display_order: 0, allow_other: false },
      { id: "c0000000-0000-4000-8000-000000000002", poll_id: "33333333-3333-4333-8333-333333333333", type: "multi_choice", prompt: "Which NGAAF-supported programmes have you heard of or benefited from?", is_required: true, display_order: 1, allow_other: false },
      { id: "c0000000-0000-4000-8000-000000000003", poll_id: "33333333-3333-4333-8333-333333333333", type: "single_choice", prompt: "Have you or your family ever applied for an NGAAF opportunity?", is_required: true, display_order: 2, allow_other: false },
      { id: "c0000000-0000-4000-8000-000000000004", poll_id: "33333333-3333-4333-8333-333333333333", type: "open_text", prompt: "What support should NGAAF prioritise for Nairobi residents next year?", is_required: false, display_order: 3, allow_other: false },
      { id: "d0000000-0000-4000-8000-000000000001", poll_id: "44444444-4444-4444-8444-444444444444", type: "multi_choice", prompt: "Pick the 3 most urgent issues in YOUR ward:", is_required: true, display_order: 0, max_choices: 3, allow_other: false },
      { id: "d0000000-0000-4000-8000-000000000002", poll_id: "44444444-4444-4444-8444-444444444444", type: "emoji_scale", prompt: "Overall, are things in your ward heading in the right direction?", is_required: true, display_order: 1, allow_other: false },
      { id: "e0000000-0000-4000-8000-000000000001", poll_id: "55555555-5555-4555-8555-555555555555", type: "single_choice", prompt: "If elections were held today, who would you vote for as Nairobi Woman Representative?", is_required: true, display_order: 0, allow_other: false },
    ],
    "id"
  );

  console.log("\n-- question_options --");
  await upsert(
    "question_options",
    [
      { id: "a0000000-0000-4000-8000-000000001001", question_id: "a0000000-0000-4000-8000-000000000002", label: "Bursaries & education support", display_order: 0 },
      { id: "a0000000-0000-4000-8000-000000001002", question_id: "a0000000-0000-4000-8000-000000000002", label: "Economic empowerment programmes", display_order: 1 },
      { id: "a0000000-0000-4000-8000-000000001003", question_id: "a0000000-0000-4000-8000-000000000002", label: "Women & youth opportunities", display_order: 2 },
      { id: "a0000000-0000-4000-8000-000000001004", question_id: "a0000000-0000-4000-8000-000000000002", label: "Healthcare access", display_order: 3 },
      { id: "a0000000-0000-4000-8000-000000001005", question_id: "a0000000-0000-4000-8000-000000000002", label: "Advocacy & representation", display_order: 4 },
      { id: "a0000000-0000-4000-8000-000000001006", question_id: "a0000000-0000-4000-8000-000000000002", label: "Other", display_order: 5 },
      { id: "b0000000-0000-4000-8000-000000001001", question_id: "b0000000-0000-4000-8000-000000000002", label: "Got help quickly", display_order: 0 },
      { id: "b0000000-0000-4000-8000-000000001002", question_id: "b0000000-0000-4000-8000-000000000002", label: "Got help after following up", display_order: 1 },
      { id: "b0000000-0000-4000-8000-000000001003", question_id: "b0000000-0000-4000-8000-000000000002", label: "Still waiting", display_order: 2 },
      { id: "b0000000-0000-4000-8000-000000001004", question_id: "b0000000-0000-4000-8000-000000000002", label: "Never got help", display_order: 3 },
      { id: "b0000000-0000-4000-8000-000000001005", question_id: "b0000000-0000-4000-8000-000000000002", label: "Never approached the office", display_order: 4 },
      { id: "c0000000-0000-4000-8000-000000001001", question_id: "c0000000-0000-4000-8000-000000000001", label: "Yes", display_order: 0 },
      { id: "c0000000-0000-4000-8000-000000001002", question_id: "c0000000-0000-4000-8000-000000000001", label: "No", display_order: 1 },
      { id: "c0000000-0000-4000-8000-000000001003", question_id: "c0000000-0000-4000-8000-000000000001", label: "Vaguely", display_order: 2 },
      { id: "c0000000-0000-4000-8000-000000001011", question_id: "c0000000-0000-4000-8000-000000000002", label: "Bursaries", display_order: 0 },
      { id: "c0000000-0000-4000-8000-000000001012", question_id: "c0000000-0000-4000-8000-000000000002", label: "Women empowerment groups", display_order: 1 },
      { id: "c0000000-0000-4000-8000-000000001013", question_id: "c0000000-0000-4000-8000-000000000002", label: "Youth enterprise support", display_order: 2 },
      { id: "c0000000-0000-4000-8000-000000001014", question_id: "c0000000-0000-4000-8000-000000000002", label: "PWD support programmes", display_order: 3 },
      { id: "c0000000-0000-4000-8000-000000001015", question_id: "c0000000-0000-4000-8000-000000000002", label: "None of these", display_order: 4 },
      { id: "c0000000-0000-4000-8000-000000001021", question_id: "c0000000-0000-4000-8000-000000000003", label: "Yes, received support", display_order: 0 },
      { id: "c0000000-0000-4000-8000-000000001022", question_id: "c0000000-0000-4000-8000-000000000003", label: "Yes, still waiting", display_order: 1 },
      { id: "c0000000-0000-4000-8000-000000001023", question_id: "c0000000-0000-4000-8000-000000000003", label: "Applied and was unsuccessful", display_order: 2 },
      { id: "c0000000-0000-4000-8000-000000001024", question_id: "c0000000-0000-4000-8000-000000000003", label: "Never applied", display_order: 3 },
      { id: "c0000000-0000-4000-8000-000000001025", question_id: "c0000000-0000-4000-8000-000000000003", label: "Didn't know how to apply", display_order: 4 },
      { id: "d0000000-0000-4000-8000-000000001001", question_id: "d0000000-0000-4000-8000-000000000001", label: "Water", display_order: 0 },
      { id: "d0000000-0000-4000-8000-000000001002", question_id: "d0000000-0000-4000-8000-000000000001", label: "Roads & drainage", display_order: 1 },
      { id: "d0000000-0000-4000-8000-000000001003", question_id: "d0000000-0000-4000-8000-000000000001", label: "Jobs & economy", display_order: 2 },
      { id: "d0000000-0000-4000-8000-000000001004", question_id: "d0000000-0000-4000-8000-000000000001", label: "Healthcare", display_order: 3 },
      { id: "d0000000-0000-4000-8000-000000001005", question_id: "d0000000-0000-4000-8000-000000000001", label: "Education & bursaries", display_order: 4 },
      { id: "d0000000-0000-4000-8000-000000001006", question_id: "d0000000-0000-4000-8000-000000000001", label: "Security", display_order: 5 },
      { id: "d0000000-0000-4000-8000-000000001007", question_id: "d0000000-0000-4000-8000-000000000001", label: "Sanitation", display_order: 6 },
      { id: "d0000000-0000-4000-8000-000000001008", question_id: "d0000000-0000-4000-8000-000000000001", label: "Cost of living", display_order: 7 },
      { id: "d0000000-0000-4000-8000-000000001009", question_id: "d0000000-0000-4000-8000-000000000001", label: "Youth opportunities", display_order: 8 },
      { id: "d0000000-0000-4000-8000-000000001010", question_id: "d0000000-0000-4000-8000-000000000001", label: "Other", display_order: 9 },
      { id: "e0000000-0000-4000-8000-000000001001", question_id: "e0000000-0000-4000-8000-000000000001", label: "Esther Passaris — ODM", display_order: 0 },
      { id: "e0000000-0000-4000-8000-000000001002", question_id: "e0000000-0000-4000-8000-000000000001", label: "Chibeka Matara — KANU", display_order: 1 },
      { id: "e0000000-0000-4000-8000-000000001003", question_id: "e0000000-0000-4000-8000-000000000001", label: "Faith Nguthu — UDA", display_order: 2 },
      { id: "e0000000-0000-4000-8000-000000001004", question_id: "e0000000-0000-4000-8000-000000000001", label: "Millicent Omanga — DCP", display_order: 3 },
      { id: "e0000000-0000-4000-8000-000000001005", question_id: "e0000000-0000-4000-8000-000000000001", label: "Crystal Asige — Linda Mwananchi", display_order: 4 },
      { id: "e0000000-0000-4000-8000-000000001006", question_id: "e0000000-0000-4000-8000-000000000001", label: "Karen Nyamu — UDA", display_order: 5 },
      { id: "e0000000-0000-4000-8000-000000001007", question_id: "e0000000-0000-4000-8000-000000000001", label: "Tabitha Mutinda — Wiper", display_order: 6 },
    ],
    "id"
  );

  console.log("\nDone.");
}

main().catch((err) => {
  console.error("Seed failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
