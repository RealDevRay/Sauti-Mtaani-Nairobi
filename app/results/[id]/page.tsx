import { getPublicAggregate } from "@/lib/aggregates";
import { getPoll } from "@/lib/polls";
import { getPublicThreshold } from "@/lib/threshold";
import { MethodologyBlock } from "@/components/MethodologyBlock";
import { LiveResultsView } from "@/components/LiveResultsView";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function PollResults({ params }: { params: { id: string } }) {
  const poll = await getPoll(params.id);
  if (!poll) notFound();
  const threshold = await getPublicThreshold();
  let agg = null;
  try {
    agg = await getPublicAggregate(params.id, threshold);
  } catch {
    agg = null;
  }
  return (
    <div className="space-y-5">
      <LiveResultsView poll={poll} initialAgg={agg} threshold={threshold} />
      <MethodologyBlock />
    </div>
  );
}
