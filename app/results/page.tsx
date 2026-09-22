import { MethodologyBlock } from "@/components/MethodologyBlock";
import { ResultsList, type ResultsListItem } from "@/components/ResultsList";
import { getPublicAggregate } from "@/lib/aggregates";
import { listPolls } from "@/lib/polls";

export const dynamic = "force-dynamic";

export default async function ResultsIndex() {
  const polls = await listPolls();
  const items: ResultsListItem[] = await Promise.all(
    polls.map(async (poll) => {
      let count: number | null = null;
      try {
        const agg = await getPublicAggregate(poll.id, 10);
        count = agg?.acceptedCount ?? null;
      } catch {
        count = null;
      }
      return { poll, count };
    })
  );
  return (
    <div className="space-y-5">
      <ResultsList items={items} />
      <MethodologyBlock />
    </div>
  );
}
