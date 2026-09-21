import { listPolls } from "@/lib/polls";
import { PollCard } from "@/components/PollCard";
import { NO_EFFECT_NOTICE } from "@/lib/consent";

export const dynamic = "force-dynamic";

export default async function PollsPage() {
  const polls = await listPolls();
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-nairobi-deep">Open polls</h1>
        <p className="mt-2 text-sm leading-relaxed">
          Choose a poll. First-time participants complete a short consent notice and
          registration (ward, age band, gender).
        </p>
        <p className="mt-2 rounded-lg bg-white p-3 text-xs font-semibold">{NO_EFFECT_NOTICE}</p>
      </div>
      {polls.map((p) => (
        <PollCard key={p.id} poll={p} />
      ))}
    </div>
  );
}
