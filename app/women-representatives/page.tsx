import Link from "next/link";
import { womenRepEntries, portraitSourcesForRep } from "@/lib/women-reps-directory";
import { RepresentativePortrait } from "@/components/rankings/RepresentativePortrait";

export default function WomenRepresentativesHubPage() {
  const entries = womenRepEntries();
  return (
    <div className="space-y-6">
      <header className="border-b border-border-subtle pb-4 dark:border-white/10">
        <h1 className="font-serif text-2xl font-bold text-nairobi-deep dark:text-warm-sand sm:text-3xl">
          Women Representatives performance · 2026
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-text-primary">
          <strong>One question, one vote</strong> per person — your judgment of the full 2022–2026 term:{" "}
          <strong>representation and Parliament</strong>, <strong>NGAAF funds and projects</strong>, and{" "}
          <strong>impact on the ground</strong> for women, youth, and vulnerable groups. The{" "}
          <Link href="/women-representatives/results" className="font-semibold underline">
            rankings
          </Link>{" "}
          are built only from those votes (not from a separate research file on this site).
        </p>
        <h2 className="mt-3 text-xs font-bold uppercase tracking-wider text-text-secondary">Your path</h2>
        <div className="mt-2 flex flex-wrap gap-3">
          <Link href="/women-representatives/poll" className="btn-primary">
            Vote now
          </Link>
          <Link href="/women-representatives/results" className="btn-secondary">
            View rankings
          </Link>
        </div>
        <p className="mt-3 text-xs text-text-secondary">
          <Link href="/women-representatives/about" className="underline">
            How the rankings are calculated
          </Link>
        </p>
      </header>

      <section>
        <h2 className="font-serif text-lg font-bold text-nairobi-deep dark:text-warm-sand">County directory</h2>
        <p className="mt-1 text-xs text-text-secondary">
          Names and photos for orientation only — not performance scores. Portraits courtesy of{" "}
          <a href="https://www.kewopa.org/women-representatives/" className="underline" rel="noopener noreferrer">
            KEWOPA
          </a>
          .
        </p>
        <ul className="mt-4 grid list-none gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((e) => (
            <li key={e.code}>
              <Link
                href={`/women-representatives/${e.slug}`}
                className="flex gap-3 rounded-lg border border-border-subtle p-3 transition hover:border-nairobi-deep/30 dark:border-white/10"
              >
                <RepresentativePortrait label={e.displayName} sources={portraitSourcesForRep(e)} />
                <div className="min-w-0">
                  <p className="font-bold text-nairobi-deep dark:text-warm-sand">{e.displayName}</p>
                  <p className="text-xs text-text-secondary">
                    {e.code} · {e.county}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}