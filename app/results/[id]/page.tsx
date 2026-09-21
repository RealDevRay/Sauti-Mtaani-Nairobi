import { getPublicAggregate } from "@/lib/aggregates";
import { getPoll } from "@/lib/polls";
import { MethodologyBlock } from "@/components/MethodologyBlock";
import { ResultsCharts } from "@/components/ResultsCharts";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function PollResults({ params }: { params: { id: string } }) {
  const poll = await getPoll(params.id);
  if (!poll) notFound();
  let agg = null;
  try {
    agg = await getPublicAggregate(params.id, 10);
  } catch {
    agg = null;
  }
  return (
    <div className="space-y-5">
      <Link href="/results" className="text-sm font-semibold underline">← All results</Link>
      <h1 className="text-2xl font-extrabold text-nairobi-deep">{poll.title}</h1>
      <p className="text-sm text-muted-stone">
        Accepted responses: {agg ? agg.acceptedCount : "—"}
      </p>
      {agg ? (
        <ResultsCharts poll={poll} aggregate={agg} />
      ) : (
        <div className="card text-sm">
          Detailed breakdowns are unavailable right now (backend not configured or no
          responses yet). Question structure is shown below.
          <ul className="mt-3 list-disc space-y-1 pl-5">
            {poll.questions.map((q) => (
              <li key={q.id}>{q.prompt}</li>
            ))}
          </ul>
        </div>
      )}
      <MethodologyBlock />
    </div>
  );
}
