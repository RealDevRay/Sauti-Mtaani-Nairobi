import Link from "next/link";
import { getNationalRankingEligibilityThreshold } from "@/lib/national-threshold";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
  <section className="card space-y-3 !p-4 sm:!p-5">
      <h2 className="font-serif text-lg font-bold text-nairobi-deep dark:text-warm-sand">{title}</h2>
      <div className="space-y-2 text-sm leading-relaxed text-text-primary">{children}</div>
    </section>
  );
}

export default async function NationalMethodologyPage() {
  const threshold = await getNationalRankingEligibilityThreshold();
  return (
    <div className="space-y-4">
      <header className="space-y-2 border-b border-border-subtle pb-4 dark:border-white/10">
        <h1 className="font-serif text-2xl font-bold text-nairobi-deep dark:text-warm-sand sm:text-3xl">
          Methodology
        </h1>
        <p className="text-sm text-text-secondary">National Women Representatives Performance Poll · 2026</p>
      </header>

      <Section title="Citizen poll (this is where you vote)">
        <p>
          <strong>Question:</strong> How would you rate the overall performance of your county Woman Representative
          during the 2022–2026 assessment period?
        </p>
        <p>
          <strong>Options:</strong> Excellent · Good · Fair · Poor · Very poor · Insufficient information (Kiswahili on
          the ballot).
        </p>
        <p>
          <strong>Positive approval</strong> = (Excellent + Good) ÷ substantive ratings × 100. Substantive = Excellent,
          Good, Fair, Poor, Very poor. &ldquo;Insufficient information&rdquo; is counted separately.
        </p>
        <p>Publication requires at least {threshold} substantive responses per county before percentages are shown.</p>
        <Link href="/women-representatives/poll" className="btn-primary mt-2 inline-flex text-sm">
          Rate your Woman Representative
        </Link>
      </Section>

      <Section title="Evidence dashboard (read-only — not a form)">
        <p>
          Documented achievements are compiled from public sources across eight evidence dimensions. There is{" "}
          <strong>no questionnaire to fill in</strong> on evidence pages — they are research dossiers with sources,
          separate from citizen ratings.
        </p>
        <Link href="/women-representatives/evidence" className="font-semibold underline">
          Open evidence hub
        </Link>
      </Section>

      <Section title="Identity and limitations">
        <p>
          One submission per registered identity per poll. This is voluntary online participation — not a scientific
          sample of all Kenyans or all registered voters.
        </p>
      </Section>

      <Section title="Conflicts of interest">
        <p>
          Sauti Mtaani retains Nairobi institutional branding. National evidence uses published sources; Nairobi (047)
          receives extra scrutiny where office relationships exist.
        </p>
        <p className="text-text-secondary">
          Participation does not affect bursaries, NGAAF programmes, or government services.
        </p>
      </Section>
    </div>
  );
}