import { listPolls } from "@/lib/polls";
import { PollCard } from "@/components/PollCard";
import { PollsIntro } from "@/components/PollsIntro";

export const dynamic = "force-dynamic";

export default async function PollsPage() {
  const polls = await listPolls();
  return (
    <div className="space-y-5">
      <PollsIntro />
      {polls.map((p) => (
        <PollCard key={p.id} poll={p} />
      ))}
    </div>
  );
}
