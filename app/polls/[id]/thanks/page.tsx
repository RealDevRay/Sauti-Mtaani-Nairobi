import { notFound, redirect } from "next/navigation";
import { getPoll, listPolls } from "@/lib/polls";
import { resolvePollRef, canonicalPollSlug, resultsHref } from "@/lib/poll-slug";
import { ThanksView } from "@/components/ThanksView";

export const dynamic = "force-dynamic";

/** Same canonical slug resolution as the ballot page. */
export default async function Thanks({ params }: { params: { id: string } }) {
  const polls = await listPolls();
  const resolved = resolvePollRef(params.id, polls);
  if (!resolved) notFound();

  const poll = polls.find((p) => p.id === resolved) ?? (await getPoll(resolved));
  if (!poll) notFound();

  const canonical = canonicalPollSlug(poll, polls);
  if (params.id.toLowerCase() !== canonical.toLowerCase()) {
    redirect(`/polls/${canonical}/thanks`);
  }

  const currentIndex = polls.findIndex((p) => p.id === poll.id);
  const orderedRemaining =
    currentIndex >= 0
      ? [...polls.slice(currentIndex + 1), ...polls.slice(0, currentIndex)]
      : polls;

  const remainingPolls = orderedRemaining
    .filter((p) => p.status === "live")
    .map((p) => ({
      id: p.id,
      slug: canonicalPollSlug(p, polls),
      title: p.title,
      titleSw: p.titleSw,
    }));

  return (
    <ThanksView
      pollId={poll.id}
      pollSlug={canonical}
      resultsLink={resultsHref(poll, canonical)}
      remainingPolls={remainingPolls}
    />
  );
}
