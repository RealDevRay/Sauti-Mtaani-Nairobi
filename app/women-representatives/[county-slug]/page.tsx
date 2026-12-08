import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { womenRepBySlug, portraitSourcesForRep } from "@/lib/women-reps-directory";
import { RepresentativePortrait } from "@/components/rankings/RepresentativePortrait";
import { resolveLang, LANG_COOKIE } from "@/lib/lang-cookie";
import { t } from "@/lib/i18n";
import { formatCountyWithCode } from "@/lib/county-display";

export default function CountyRepresentativeProfilePage({
  params,
}: {
  params: { "county-slug": string };
}) {
  const entry = womenRepBySlug(params["county-slug"]);
  if (!entry) notFound();
  const lang = resolveLang(cookies().get(LANG_COOKIE)?.value);

  return (
    <div className="space-y-6 max-w-3xl">
      <Link href="/women-representatives" className="text-xs font-semibold uppercase tracking-wider text-muted-stone">
        ← Directory
      </Link>
      <div className="flex flex-wrap gap-4 border-b border-border-subtle pb-4 dark:border-white/10">
        <RepresentativePortrait label={entry.displayName} sources={portraitSourcesForRep(entry)} />
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-civic-orange">{t(lang, "womenReps.sectionLabel")}</p>
          <h1 className="mt-1 font-serif text-2xl font-bold text-nairobi-deep dark:text-warm-sand">{entry.displayName}</h1>
          <p className="text-sm text-text-secondary">
            Woman Representative · {formatCountyWithCode(entry.code, entry.county)} · Term 2022–2027
          </p>
          <p className="mt-2 text-xs text-text-secondary">
            Parliamentary profile:{" "}
            <a
              className="underline"
              href="https://www.parliament.go.ke/the-national-assembly/mps"
              rel="noopener noreferrer"
              target="_blank"
            >
              National Assembly MPs directory
            </a>
          </p>
        </div>
      </div>
      <section className="card space-y-2 text-sm">
        <h2 className="font-bold">Rankings for {entry.county}</h2>
        <p className="text-text-secondary">
          Percentages on the{" "}
          <Link href="/women-representatives/results" className="underline">
            rankings page
          </Link>{" "}
          come only from residents&apos; poll votes (Excellent, Good, Fair, etc.) — not from this profile page.
        </p>
      </section>
      <p className="text-sm text-text-secondary">
        To rate {entry.displayName}, use <strong>Vote</strong> in the bar above.
      </p>
    </div>
  );
}