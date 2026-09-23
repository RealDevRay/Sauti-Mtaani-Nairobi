import { getPoll, listPolls } from "@/lib/polls";
import { resolvePollRef } from "@/lib/poll-slug";
import { PollDetailView } from "@/components/PollDetailView";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/**
 * Accepts the raw poll UUID or a shareable name slug
 * (e.g. /polls/nairobi-woman-rep-2027-survey). Slug hits redirect to their
 * canonical id URL so receipts, consent ?next= flows and analytics keep one
 * stable canonical address per poll.
 */
export default async function PollDetail({ params }: { params: { id: string } }) {
  const resolved = resolvePollRef(params.id, await listPolls());
  if (!resolved) notFound();
  if (resolved !== params.id.toLowerCase()) redirect(`/polls/${resolved}`);
  const poll = await getPoll(resolved);
  if (!poll) notFound();
  return <PollDetailView poll={poll} />;
}
