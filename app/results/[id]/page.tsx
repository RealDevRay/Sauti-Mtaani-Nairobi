import { getPublicAggregate } from "@/lib/aggregates";
import { getPoll } from "@/lib/polls";
import { getPublicThreshold } from "@/lib/threshold";
import { MethodologyBlock } from "@/components/MethodologyBlock";
import { ResultsDetailView } from "@/components/ResultsDetailView";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function PollResults({ params }: { params: { id: string } }) {
  const poll = await getPoll(params.id);
  if (!poll) notFound();
  let agg = null;
  try {
    agg = await getPublicAggregate(params.id, await getPublicThreshold());
  } catch {
    agg = null;
  }
  return (
    <div className="space-y-5">
      <ResultsDetailView poll={poll} agg={agg} />
      <MethodologyBlock />
    </div>
  );
}
