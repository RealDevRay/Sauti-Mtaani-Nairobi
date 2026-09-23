import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getPoll, listPolls } from "@/lib/polls";
import { resolvePollRef } from "@/lib/poll-slug";
import { ThanksView } from "@/components/ThanksView";

export const dynamic = "force-dynamic";

/** Same id-or-slug resolution as the ballot page. */
export default async function Thanks({ params }: { params: { id: string } }) {
  const resolved = resolvePollRef(params.id, await listPolls());
  if (!resolved) notFound();
  if (resolved !== params.id.toLowerCase()) redirect(`/polls/${resolved}/thanks`);
  const poll = await getPoll(resolved);
  if (!poll) notFound();
  return <ThanksView pollId={poll.id} />;
}
