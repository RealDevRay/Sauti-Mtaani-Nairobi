import Link from "next/link";

const DIMENSIONS = [
  "Economic empowerment and sustainable livelihoods",
  "Education, scholarships and vocational training",
  "GBV prevention, women's rights and social protection",
  "Legislation, parliamentary representation and oversight",
  "Infrastructure and community development",
  "Geographical coverage and equitable distribution",
  "Financial accountability and resource utilisation",
  "Environmental conservation and sustainability",
];

export default function NationalEvidenceHubPage() {
  return (
    <div className="space-y-6 max-w-3xl">
      <Link href="/women-representatives" className="text-xs font-semibold uppercase tracking-wider text-muted-stone">
        ← Women Representatives 2026
      </Link>
      <h1 className="font-serif text-2xl font-bold text-nairobi-deep dark:text-warm-sand">
        Documented performance & accountability
      </h1>
      <p className="text-sm leading-relaxed text-text-primary">
        Documented achievements are compiled from publicly available sources. Public documentation varies across
        counties, and missing evidence should not be interpreted as absence of work.
      </p>
      <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-950 dark:border-sky-900/40 dark:bg-sky-950/30 dark:text-sky-100">
        This hub is <strong>read-only</strong> — there are no boxes or questions to fill in. To rate your Woman
        Representative, use the{" "}
        <Link href="/women-representatives/poll" className="font-semibold underline">
          performance poll
        </Link>
        .
      </p>
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100">
        Research ingestion is in progress on this branch. Unverified leads are withheld from publication. Open a
        county profile to see published records when available.
      </p>
      <h2 className="font-serif text-lg font-bold">Evidence dimensions</h2>
      <ol className="list-decimal space-y-2 pl-5 text-sm">
        {DIMENSIONS.map((d) => (
          <li key={d}>{d}</li>
        ))}
      </ol>
      <Link href="/women-representatives" className="btn-secondary">
        Browse county profiles
      </Link>
    </div>
  );
}