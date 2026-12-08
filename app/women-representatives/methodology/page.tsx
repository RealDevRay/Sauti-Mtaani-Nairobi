import Link from "next/link";
import { getNationalRankingEligibilityThreshold } from "@/lib/national-threshold";

export default async function NationalMethodologyPage() {
  const threshold = await getNationalRankingEligibilityThreshold();
  return (
    <article className="prose prose-sm max-w-3xl dark:prose-invert">
      <Link href="/women-representatives" className="no-prose text-xs font-semibold uppercase tracking-wider">
        ← Women Representatives 2026
      </Link>
      <h1>Methodology — National Women Representatives Performance Poll 2026</h1>
      <h2>Citizen poll</h2>
      <p>
        Question: How would you rate the overall performance of your county Woman Representative during the
        2022–2026 assessment period?
      </p>
      <p>
        Options: Excellent; Good; Fair; Poor; Very poor; Insufficient information (Kiswahili translations appear
        in the ballot).
      </p>
      <p>
        Positive approval percentage = (Excellent + Good) ÷ substantive ratings × 100, where substantive ratings
        are Excellent, Good, Fair, Poor, and Very poor. Insufficient-information answers are counted separately
        and excluded from the approval denominator.
      </p>
      <p>
        County rankings use dense tie handling on identical positive approval percentages (lower county code
        sorts earlier for display order only).
      </p>
      <p>
        Publication eligibility: at least {threshold} substantive responses per county before approval percentages
        and ranks are published publicly. Counties below the threshold show honest empty states — not zero
        performance.
      </p>
      <h2>Identity and limitations</h2>
      <p>
        Participation uses the same voluntary registration and consent flow as other Sauti Mtaani polls. One
        submission per registered identity per poll is enforced server-side. This is not one-person-one-vote for all
        Kenyans; it reflects participating users only (self-selection bias, unequal county participation).
      </p>
      <h2>Evidence dashboard</h2>
      <p>
        Documented achievements are compiled from publicly available sources across eight evidence dimensions.
        Missing public documentation must not be interpreted as absence of work. Expenditure and announcements are
        not treated as independently verified outcomes unless sources substantiate them.
      </p>
      <h2>Conflicts of interest</h2>
      <p>
        Sauti Mtaani retains existing institutional branding tied to the Office of the Nairobi Woman Representative.
        National evidence for Nairobi (047) receives independent source review where institutional relationships
        exist; no claim of full external independence is made unless established.
      </p>
      <p className="text-sm text-text-secondary">
        Participation does not affect eligibility for government services, bursaries, NGAAF programmes or public
        benefits.
      </p>
    </article>
  );
}