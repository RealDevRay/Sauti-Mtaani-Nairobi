import { MethodologyBlock } from "@/components/MethodologyBlock";
import { ResultsList, type ResultsListItem } from "@/components/ResultsList";
import { EmptyState } from "@/components/EmptyState";
import { getPublicAggregate } from "@/lib/aggregates";
import { getPublicThreshold } from "@/lib/threshold";
import { listPolls } from "@/lib/polls";
import { resultsHref } from "@/lib/poll-slug";

export const dynamic = "force-dynamic";

export default async function ResultsIndex() {
  const polls = await listPolls();
  const threshold = await getPublicThreshold();
  const items: ResultsListItem[] = await Promise.all(
    polls.map(async (poll) => {
      let count: number | null = null;
      try {
        const agg = await getPublicAggregate(poll.id, threshold);
        count = agg?.acceptedCount ?? null;
      } catch {
        count = null;
      }
      return { poll, count, href: resultsHref(poll, polls) };
    })
  );
  return (
    <div className="space-y-5">
      <ResultsList items={items} />
      {items.length === 0 && (
        <EmptyState
          title="No results yet."
          body="Results appear here as soon as polls open and residents take part."
        />
      )}
      <MethodologyBlock />
    </div>
  );
}
