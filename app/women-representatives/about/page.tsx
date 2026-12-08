import Link from "next/link";
import { getNationalRankingEligibilityThreshold } from "@/lib/national-threshold";

export default async function NationalPollAboutPage() {
  const threshold = await getNationalRankingEligibilityThreshold();
  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="font-serif text-2xl font-bold text-nairobi-deep dark:text-warm-sand sm:text-3xl">
        How this poll works
      </h1>
      <p className="text-sm leading-relaxed text-text-primary">
        This is a <strong>single-question citizen poll</strong>. You pick one rating for your county Woman
        Representative. Nothing else on this site adds to or replaces that vote.
      </p>

      <section className="card space-y-2 text-sm">
        <h2 className="font-bold text-nairobi-deep dark:text-warm-sand">What fills the rankings</h2>
        <p>
          Each accepted submission is saved with your county. The <Link href="/women-representatives/results" className="underline">rankings page</Link>{" "}
          counts how many people chose Excellent, Good, Fair, Poor, Very poor, or Insufficient information per county.
        </p>
        <p>
          <strong>Positive approval %</strong> = (Excellent + Good) ÷ (Excellent + Good + Fair + Poor + Very poor) ×
          100. &ldquo;Insufficient information&rdquo; is shown separately and is not in that fraction.
        </p>
        <p>
          A county&apos;s percentage is shown only after at least <strong>{threshold}</strong> substantive ratings
          (not counting &ldquo;Insufficient information&rdquo; alone toward that bar).
        </p>
      </section>

      <section className="card space-y-2 text-sm">
        <h2 className="font-bold text-nairobi-deep dark:text-warm-sand">What does not populate the rankings</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>County profile pages (name, photo, parliamentary link) — directory only, not scores.</li>
          <li>Any future research dossiers — <strong>not live</strong>; your one ballot answer is the only input today.</li>
          <li>Nairobi ward polls or the 2027 preference survey — separate polls, separate results.</li>
        </ul>
      </section>

      <section className="card space-y-2 text-sm text-text-secondary">
        <h2 className="font-bold text-text-primary">Limitations</h2>
        <p>
          Voluntary online participation — not a scientific sample of all voters. One submission per registered identity
          per poll. Participation does not affect bursaries, NGAAF programmes, or government services.
        </p>
      </section>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link href="/women-representatives/poll" className="btn-primary">
          Rate your Woman Representative
        </Link>
        <Link href="/women-representatives/results" className="btn-secondary">
          See rankings
        </Link>
      </div>
    </div>
  );
}