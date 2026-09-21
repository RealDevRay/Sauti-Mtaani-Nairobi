import { getPoll } from "@/lib/polls";
import { notFound } from "next/navigation";
import { PollStateButtons } from "@/components/PollStateButtons";

export const dynamic = "force-dynamic";

export default async function EditPoll({ params }: { params: { id: string } }) {
  const poll = await getPoll(params.id);
  if (!poll) notFound();
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-nairobi-deep">Edit poll</h1>
      <div className="card">
        <p className="font-bold">{poll.title}</p>
        <p className="text-sm text-muted-stone">{poll.description}</p>
        <p className="mt-1 text-xs">Status: {poll.status}</p>
        <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">
          {poll.questions.map((q) => (
            <li key={q.id}>{q.prompt} <span className="text-muted-stone">({q.type})</span></li>
          ))}
        </ol>
      </div>
      <PollStateButtons pollId={poll.id} status={poll.status} questionCount={poll.questions.length} />
    </div>
  );
}
