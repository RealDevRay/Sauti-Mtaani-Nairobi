import { listPolls } from "@/lib/polls";
import { PollCard } from "@/components/PollCard";
import { PollsIntro } from "@/components/PollsIntro";
import { EmptyState } from "@/components/EmptyState";
import { canonicalPollSlug } from "@/lib/poll-slug";

export const dynamic = "force-dynamic";

export default async function PollsPage() {
  const polls = await listPolls();
  return (
    <div className="space-y-5">
      <PollsIntro />
      {polls.length === 0 && (
        <EmptyState
          title="No open polls right now."
          body="New polls open regularly — check back soon or see past results."
        />
      )}
      {polls.map((p) => (
        <PollCard key={p.id} poll={p} canonicalSlug={canonicalPollSlug(p, polls)} />
      ))}
    </div>
  );
}
