import Link from "next/link";
import { getPoll } from "@/lib/polls";
import { NATIONAL_PERFORMANCE_POLL_ID } from "@/lib/national-constants";
import { buildNationalAggregate } from "@/lib/national-aggregates";
import { LiveNationalResultsView } from "@/components/LiveNationalResultsView";

export default async function NationalResultsPage() {
  const poll = await getPoll(NATIONAL_PERFORMANCE_POLL_ID);
  let initial = null;
  try {
    initial = await buildNationalAggregate(NATIONAL_PERFORMANCE_POLL_ID);
  } catch {
    initial = null;
  }

  if (!poll) {
    return (
      <div className="card">
        <p>Poll not available.</p>
        <Link href="/women-representatives" className="btn-secondary mt-3">
          Back
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Link href="/women-representatives" className="text-xs font-semibold uppercase tracking-wider text-muted-stone">
        ← Women Representatives 2026
      </Link>
      <LiveNationalResultsView poll={poll} initialAggregate={initial} />
    </div>
  );
}