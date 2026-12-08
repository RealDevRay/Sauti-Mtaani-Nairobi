/**
 * Idempotent import of counties + women representatives + aliases from data/women-reps-2026.json
 * Usage: npx tsx scripts/import-women-reps.ts
 */
import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import directory from "../data/women-reps-2026.json";
import { womenRepLocalWebpPath, womenRepPortraitSources } from "../lib/women-reps-directory";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const sb = createClient(url, key, { auth: { persistSession: false } });

async function main() {
  for (const e of directory.entries) {
    const { error: cErr } = await sb.from("counties").upsert(
      { code: e.code, slug: e.slug, name: e.county },
      { onConflict: "code" }
    );
    if (cErr) throw cErr;

    const portraitPath = e.localPortrait ?? womenRepLocalWebpPath(e);
    const sourceUrl = womenRepPortraitSources(e)[0];

    const { error: wErr } = await sb.from("women_representatives").upsert(
      {
        id: e.repId,
        county_code: e.code,
        display_name: e.displayName,
        full_name: e.fullName,
        parliamentary_term: directory.meta.assessmentPeriod.replace("–", "–"),
        portrait_path: portraitPath,
        portrait_source_url: sourceUrl,
        image_verification_status:
          (directory.meta as { portraitReuseConsent?: { status?: string } }).portraitReuseConsent?.status ===
          "granted"
            ? "approved"
            : e.localPortrait
              ? "approved"
              : "pending",
        officeholder_verification_status: "seed",
        is_active: true,
      },
      { onConflict: "id" }
    );
    if (wErr) throw wErr;

    for (const alias of e.aliases) {
      await sb.from("women_rep_aliases").upsert(
        { representative_id: e.repId, alias },
        { onConflict: "representative_id,alias" }
      );
    }
  }
  console.log(`Imported ${directory.entries.length} counties/representatives.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});