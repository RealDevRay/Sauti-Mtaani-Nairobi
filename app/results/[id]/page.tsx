import { getPublicAggregate } from "@/lib/aggregates";
import { getPoll, listPolls } from "@/lib/polls";
import { resolvePollRef, canonicalPollSlug } from "@/lib/poll-slug";
import { getPublicThreshold } from "@/lib/threshold";
import { MethodologyBlock } from "@/components/MethodologyBlock";
import { LiveResultsView } from "@/components/LiveResultsView";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function PollResults({ params }: { params: { id: string } }) {
  const polls = await listPolls();
  const resolved = resolvePollRef(params.id, polls);
  if (!resolved) notFound();

  const poll = polls.find((p) => p.id === resolved) ?? (await getPoll(resolved));
  if (!poll) notFound();

  const canonical = canonicalPollSlug(poll, polls);
  if (params.id.toLowerCase() !== canonical.toLowerCase()) {
    redirect(`/results/${canonical}`);
  }

  const threshold = await getPublicThreshold();
  let agg = null;
  try {
    agg = await getPublicAggregate(poll.id, threshold);
  } catch {
    agg = null;
  }
  const currentIndex = polls.findIndex((p) => p.id === poll.id);
  const remainingPolls =
    currentIndex >= 0
      ? polls
          .slice(currentIndex + 1)
          .filter((p) => p.status === "live")
          .map((p) => ({
            id: p.id,
            slug: canonicalPollSlug(p, polls),
            title: p.title,
            titleSw: p.titleSw,
          }))
      : [];

  return (
    <div className="space-y-5">
      <LiveResultsView
        poll={poll}
        initialAgg={agg}
        threshold={threshold}
        remainingPolls={remainingPolls}
      />
      <MethodologyBlock />
    </div>
  );
}
