#!/usr/bin/env node
/**
 * Read-only Supabase wiring/schema check. Never writes anything.
 *
 * Reads .env.local directly (never printed), connects with the service-role
 * key, and reports which tables from supabase/migrations/*.sql already exist
 * so you know exactly what still needs to be applied via the SQL editor
 * (or `supabase db push` once the CLI/project is linked).
 *
 * Usage: node scripts/check-supabase.mjs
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

const TABLES_001 = [
  "consent_versions",
  "voters",
  "staff_profiles",
  "polls",
  "questions",
  "question_options",
  "poll_submissions",
  "responses",
  "response_choices",
  "open_text_themes",
  "response_theme_assignments",
  "deletion_requests",
  "security_events",
  "app_settings",
  "audit_log",
];

const TABLES_002 = ["ai_suggestions", "moderation_flags"];

async function main() {
  const env = loadEnvLocal();
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local"
    );
    process.exit(1);
  }

  console.log(`Project: ${url}\n`);

  const client = createClient(url, serviceKey, {
    auth: { persistSession: false },
  });

  let anyMissing001 = false;
  let anyMissing002 = false;

  // Deliberately NOT using { head: true }: Supabase's edge layer has been
  // observed caching HEAD responses independently of the underlying schema,
  // which can report a table as present after it no longer (or never did)
  // exist. A real row-returning select is the authoritative check.
  console.log("-- 001_init.sql --");
  for (const table of TABLES_001) {
    const { error, data } = await client.from(table).select("*").limit(1);
    if (error) {
      anyMissing001 = true;
      console.log(`  [MISSING] ${table} — ${error.message}`);
    } else {
      console.log(`  [OK]      ${table} (sampled ${data.length} row(s))`);
    }
  }

  console.log("\n-- 002_ai_assist.sql (optional) --");
  for (const table of TABLES_002) {
    const { error, data } = await client.from(table).select("*").limit(1);
    if (error) {
      anyMissing002 = true;
      console.log(`  [MISSING] ${table} — ${error.message}`);
    } else {
      console.log(`  [OK]      ${table} (sampled ${data.length} row(s))`);
    }
  }

  console.log("\n-- Auth --");
  try {
    const { data, error } = await client.auth.admin.listUsers({ perPage: 1 });
    if (error) console.log(`  [WARN] auth.admin.listUsers failed — ${error.message}`);
    else console.log(`  [OK]      service-role key can reach Auth admin API (${data.users.length} sampled)`);
  } catch (err) {
    console.log(`  [WARN] auth check threw — ${err instanceof Error ? err.message : String(err)}`);
  }

  console.log("\nSummary:");
  console.log(
    anyMissing001
      ? "  001_init.sql: NOT fully applied — run it in the Supabase SQL editor."
      : "  001_init.sql: fully applied."
  );
  console.log(
    anyMissing002
      ? "  002_ai_assist.sql: NOT fully applied (optional — AI assist degrades gracefully without it)."
      : "  002_ai_assist.sql: fully applied."
  );
}

main().catch((err) => {
  console.error("Check failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
