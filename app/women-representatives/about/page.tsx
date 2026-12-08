import Link from "next/link";
import { cookies } from "next/headers";
import { getNationalRankingEligibilityThreshold } from "@/lib/national-threshold";
import { NationalPerformanceRubric } from "@/components/NationalPerformanceRubric";
import { resolveLang, LANG_COOKIE } from "@/lib/lang-cookie";
import { t } from "@/lib/i18n";

export default async function NationalPollAboutPage() {
  const lang = resolveLang(cookies().get(LANG_COOKIE)?.value);
  const threshold = await getNationalRankingEligibilityThreshold();
  return (
    <div className="max-w-2xl space-y-4">
      <header className="space-y-1 border-b border-border-subtle pb-4 dark:border-white/10">
        <p className="text-xs font-bold uppercase tracking-wider text-civic-orange">{t(lang, "womenReps.sectionLabel")}</p>
        <h1 className="font-serif text-2xl font-bold text-nairobi-deep dark:text-warm-sand sm:text-3xl">
          How this poll works
        </h1>
      </header>
      <p className="text-sm leading-relaxed text-text-primary">
        This is a <strong>citizen performance scorecard</strong> in the spirit of public mandate reviews: you
        give <strong>one overall rating</strong> for your county Woman Representative for 2022–2026, thinking about
        Parliament and what you have seen in your county.
      </p>

      <section className="card space-y-2 text-sm">
        <h2 className="font-bold text-nairobi-deep dark:text-warm-sand">What you are asked to judge</h2>
        <p>The ballot does not ask about each project separately — it asks you to weigh the term as a whole, including:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Legislation, oversight, and representation in the National Assembly</li>
          <li>NGAAF-related programmes, devolution of funds, and county projects you know about</li>
          <li>Visible impact for women, youth, and vulnerable groups in your community</li>
        </ul>
        <p className="text-text-secondary">
          Mizani-style telephone polls use a similar idea (voters rating mandate performance) with a different sample and
          formula. Here, the score is your chosen label: Excellent, Good, Fair, Poor, Very poor, or Insufficient
          information.
        </p>
      </section>

      <NationalPerformanceRubric />

      <section className="card space-y-2 text-sm">
        <h2 className="font-bold text-nairobi-deep dark:text-warm-sand">Can AI fill in evidence or methodology?</h2>
        <p>
          <strong>Methodology</strong> on this poll is fixed and public: one vote, the rating meanings above, and the
          approval formula below. You do not need AI to generate it — it is already written here and on the ballot.
        </p>
        <p>
          <strong>Evidence dossiers</strong> about what a specific MP did are <strong>not auto-built by AI</strong> on
          this site. Letting AI invent project lists or NGAAF claims about individuals would be unreliable and unfair.
          Your rating is <em>your</em> judgment; rankings aggregate those votes only.
        </p>
        <p>
          <strong>Ask Sauti Mtaani</strong> (on the home page) can explain what Excellent/Good mean and how the national
          poll works, using these same published rules — it does not research or score MPs for you.
        </p>
      </section>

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
          A county&apos;s percentage is shown as soon as there is at least <strong>{threshold}</strong> substantive
          rating (typically from the first vote onward).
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