import Link from "next/link";
import { notFound } from "next/navigation";
import { womenRepBySlug, portraitSourcesForRep } from "@/lib/women-reps-directory";
import { RepresentativePortrait } from "@/components/rankings/RepresentativePortrait";

export default function CountyRepresentativeProfilePage({
  params,
}: {
  params: { "county-slug": string };
}) {
  const entry = womenRepBySlug(params["county-slug"]);
  if (!entry) notFound();

  return (
    <div className="space-y-6 max-w-3xl">
      <Link href="/women-representatives" className="text-xs font-semibold uppercase tracking-wider text-muted-stone">
        ← Directory
      </Link>
      <div className="flex flex-wrap gap-4">
        <RepresentativePortrait label={entry.displayName} sources={portraitSourcesForRep(entry)} />
        <div>
          <h1 className="font-serif text-2xl font-bold text-nairobi-deep dark:text-warm-sand">{entry.displayName}</h1>
          <p className="text-sm text-text-secondary">
            Woman Representative · {entry.county} ({entry.code}) · Term 2022–2027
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
        <h2 className="font-bold">Citizen poll results</h2>
        <p className="text-text-secondary">
          County approval percentages appear on the{" "}
          <Link href="/women-representatives/results" className="underline">
            national rankings
          </Link>{" "}
          once eligibility thresholds are met. They are separate from documented achievements below.
        </p>
      </section>
      <section id="evidence" className="card scroll-mt-24 space-y-2 text-sm">
        <h2 className="font-bold">Documented evidence (read-only)</h2>
        <p className="text-xs font-medium text-text-secondary">
          No questions to answer here — this section is for published research records only. To rate performance, use the
          poll ballot.
        </p>
        <p className="text-text-secondary">
          Verified evidence records for this county will appear here as research imports are approved. Unverified
          material is not published.
        </p>
        {entry.code === "047" ? (
          <p className="text-xs text-text-secondary">
            Nairobi (Esther Passaris) dossier research is tracked in the evidence register — publication pending
            independent source verification per financial year and constituency.
          </p>
        ) : null}
      </section>
      <Link href="/women-representatives/poll" className="btn-primary">
        Rate your Woman Representative
      </Link>
    </div>
  );
}