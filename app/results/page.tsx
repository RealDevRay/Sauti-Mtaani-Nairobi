import { MethodologyBlock } from "@/components/MethodologyBlock";
import { getPublicAggregate } from "@/lib/aggregates";
import { getPoll, listPolls } from "@/lib/polls";
import Link from "next/link";

export const dynamic = "force-dynamic";

async function PollSummary({ pollId, title }: { pollId: string; title: string }) {
  let count: number | null = null;
  try {
    const agg = await getPublicAggregate(pollId, 10);
    count = agg?.acceptedCount ?? null;
  } catch {
    count = null;
  }
  return (
    <article className="card">
      <h2 className="font-bold text-nairobi-deep">{title}</h2>
      <p className="mt-1 text-sm text-muted-stone">
        {count === null ? "Accepted responses: —" : `Accepted responses: ${count}`}
      </p>
      <Link href={`/results/${pollId}`} className="btn-secondary mt-3">
        View breakdown
      </Link>
    </article>
  );
}

export default async function ResultsIndex() {
  const polls = await listPolls();
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-nairobi-deep">Live results</h1>
      <p className="text-sm leading-relaxed">
        Privacy-safe aggregates only. Individual answers are never shown. Small groups
        (fewer than 10) are hidden.
      </p>
      {polls.map((p) => (
        <PollSummary key={p.id} pollId={p.id} title={p.title} />
      ))}
      <MethodologyBlock />
    </div>
  );
}
