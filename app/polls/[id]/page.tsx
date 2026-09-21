import { getPoll } from "@/lib/polls";
import { PollForm } from "@/components/PollForm";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function PollDetail({ params }: { params: { id: string } }) {
  const poll = await getPoll(params.id);
  if (!poll) notFound();
  if (poll.status !== "live") {
    return (
      <div className="card" role="status">
        <h1 className="text-xl font-bold">{poll.title}</h1>
        <p className="mt-2">
          {poll.status === "closed"
            ? "This poll has closed. Thank you to everyone who took part."
            : "This poll is not yet open."}
        </p>
        <Link href={`/results/${poll.id}`} className="btn-secondary mt-4">View results</Link>
      </div>
    );
  }
  return (
    <div className="space-y-5">
      <div>
        <Link href="/polls" className="text-sm font-semibold underline">← All polls</Link>
        <h1 className="mt-2 text-2xl font-extrabold text-nairobi-deep">{poll.title}</h1>
        <p className="mt-1 text-sm text-muted-stone">{poll.description}</p>
      </div>
      <PollForm poll={poll} />
    </div>
  );
}
