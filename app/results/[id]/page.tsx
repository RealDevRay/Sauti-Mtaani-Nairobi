import { getPublicAggregate } from "@/lib/aggregates";
import { getPoll, listPolls } from "@/lib/polls";
import { resolvePollRef, canonicalPollSlug } from "@/lib/poll-slug";
import { isNationalPerformancePoll, NATIONAL_RESULTS_PATH } from "@/lib/national-constants";
import { getPublicThreshold } from "@/lib/threshold";
import { MethodologyBlock } from "@/components/MethodologyBlock";
import { LiveResultsView } from "@/components/LiveResultsView";
import { notFound, redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { id: string } }) {
  try {
    const polls = await listPolls();
    const resolved = resolvePollRef(params.id, polls);
    const poll = resolved ? (polls.find((p) => p.id === resolved) ?? (await getPoll(resolved))) : null;
    if (!poll) return {};
    const canonical = canonicalPollSlug(poll, polls);

    let leaderInfo = "";
    try {
      const agg = await getPublicAggregate(poll.id, 1);
      if (agg && agg.acceptedCount > 0) {
        const q = poll.questions.find((quest) => quest.type === "single_choice") ?? poll.questions[0];
        if (q && q.options.length > 0) {
          const counts = agg.choiceCounts.filter((c) => c.questionId === q.id);
          counts.sort((a, b) => b.n - a.n);
          if (counts[0] && counts[0].n > 0) {
            const opt = q.options.find((o) => o.id === counts[0].optionId);
            if (opt) {
              const pct = Math.round((counts[0].n / agg.acceptedCount) * 100);
              leaderInfo = `🏆 Leader: ${opt.label} (${pct}% · ${counts[0].n} votes)`;
            }
          }
        }
      }
    } catch {
      /* ignore */
    }

    const pageUrl = `https://www.sautimtaani.site/results/${canonical}`;
    const imageUrl = `https://www.sautimtaani.site/results/${canonical}/opengraph-image`;
    const title = leaderInfo ? `${leaderInfo} — Live Results: ${poll.title}` : `Live Results: ${poll.title} — Sauti Mtaani Nairobi`;
    const description = leaderInfo
      ? `${leaderInfo}. Track real-time verified survey rankings across Nairobi's 17 constituencies and 85 wards.`
      : `Track real-time verified survey rankings across Nairobi's 17 constituencies and 85 wards.`;

    return {
      title,
      description,
      alternates: {
        canonical: pageUrl,
      },
      openGraph: {
        title,
        description,
        url: pageUrl,
        images: [
          {
            url: imageUrl,
            width: 1200,
            height: 630,
            alt: title,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [imageUrl],
      },
    };
  } catch {
    return {};
  }
}

export default async function PollResults({ params }: { params: { id: string } }) {
  const polls = await listPolls();
  const resolved = resolvePollRef(params.id, polls);
  if (!resolved) notFound();

  const poll = polls.find((p) => p.id === resolved) ?? (await getPoll(resolved));
  if (!poll) notFound();

  const canonical = canonicalPollSlug(poll, polls);
  if (isNationalPerformancePoll(poll)) {
    redirect(NATIONAL_RESULTS_PATH);
  }
  if (params.id.toLowerCase() !== canonical.toLowerCase()) {
    redirect(`/results/${canonical}`);
  }

  const threshold = await getPublicThreshold();
  let agg = null;
  try {
    agg = await getPublicAggregate(poll.id, threshold);
  } catch {
    agg = null;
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
    <div className="space-y-5">
      <LiveResultsView
        poll={poll}
        initialAgg={agg}
        threshold={threshold}
        remainingPolls={remainingPolls}
      />
      <MethodologyBlock />
    </div>
  );
}
