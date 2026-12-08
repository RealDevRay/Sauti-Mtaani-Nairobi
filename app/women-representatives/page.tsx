import Link from "next/link";
import { womenRepEntries } from "@/lib/women-reps-directory";
import { RepresentativePortrait } from "@/components/rankings/RepresentativePortrait";
import { portraitSourcesForRep } from "@/lib/women-reps-directory";

export default function WomenRepresentativesHubPage() {
  const entries = womenRepEntries();
  return (
    <div className="space-y-6">
      <header className="border-b border-border-subtle pb-4 dark:border-white/10">
        <p className="text-xs font-bold uppercase tracking-wider text-text-secondary">Sauti Mtaani</p>
        <h1 className="font-serif text-2xl font-bold uppercase tracking-tight text-nairobi-deep dark:text-warm-sand sm:text-3xl">
          Women Representatives Performance Rankings
        </h1>
        <p className="mt-1 text-sm font-semibold">2026 · All 47 Counties</p>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-text-primary">
          Two separate public experiences: a voluntary citizen performance poll and a documented achievements
          dashboard compiled from publicly available sources. They are never blended into a single unexplained
          score.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/women-representatives/poll" className="btn-primary">
            Take the poll
          </Link>
          <Link href="/women-representatives/results" className="btn-secondary">
            Citizen rankings
          </Link>
          <Link href="/women-representatives/evidence" className="btn-secondary">
            Evidence dashboard
          </Link>
          <Link href="/women-representatives/methodology" className="btn-secondary">
            Methodology
          </Link>
        </div>
      </header>

      <section>
        <h2 className="font-serif text-lg font-bold text-nairobi-deep dark:text-warm-sand">Directory</h2>
        <p className="mt-1 text-xs text-text-secondary">
          Officeholder names are a verified seed as of 8 December 2026 — not a performance ranking. Representative
          photographs courtesy of{" "}
          <a href="https://www.kewopa.org/women-representatives/" className="underline" rel="noopener noreferrer">
            KEWOPA
          </a>{" "}
          (reuse authorised for this civic platform).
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