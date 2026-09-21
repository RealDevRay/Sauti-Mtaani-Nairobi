import { getPoll } from "@/lib/polls";
import { notFound } from "next/navigation";
import { PollStateButtons } from "@/components/PollStateButtons";
import { PollVersionButton } from "@/components/PollVersionButton";
import { createSupabaseServiceClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

async function responseCount(pollId: string): Promise<number | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return null;
  try {
    const sb = await createSupabaseServiceClient();
    const { count } = await sb
      .from("poll_submissions")
      .select("id", { count: "exact", head: true })
      .eq("poll_id", pollId);
    return count ?? 0;
  } catch {
    return null;
  }
}

export default async function EditPoll({ params }: { params: { id: string } }) {
  const poll = await getPoll(params.id);
  if (!poll) notFound();
  const responses = await responseCount(poll.id);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-nairobi-deep">Edit poll</h1>
      <div className="card">
        <p className="font-bold">{poll.title}</p>
        <p className="text-sm text-muted-stone">{poll.description}</p>
        <p className="mt-1 text-xs">
          Status: {poll.status}
          {responses === null ? "" : ` · ${responses} responses recorded`}
        </p>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
          {poll.questions.map((q) => (
            <li key={q.id}>
              {q.prompt} <span className="text-muted-stone">({q.type.replace("_", " ")}{q.isRequired ? ", required" : ", optional"})</span>
              {q.options.length > 0 && (
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-xs text-muted-stone">
                  {q.options.map((o) => (
                    <li key={o.id}>{o.label}</li>
                  ))}
                </ul>
              )}
              {q.maxChoices !== null && (
                <p className="text-xs text-muted-stone">Pick up to {q.maxChoices}.</p>
              )}
            </li>
          ))}
          {poll.questions.length === 0 && (
            <li className="text-muted-stone">No questions yet — this poll cannot be published.</li>
          )}
        </ol>
      </div>

      <PollStateButtons pollId={poll.id} status={poll.status} questionCount={poll.questions.length} />

      <PollVersionButton pollId={poll.id} responseCount={responses} />
    </div>
  );
}
