import { getPoll, listPolls } from "@/lib/polls";
import { resolvePollRef, canonicalPollSlug } from "@/lib/poll-slug";
import { getPublicAggregate } from "@/lib/aggregates";
import { PollDetailView } from "@/components/PollDetailView";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { isNationalPerformancePoll } from "@/lib/national-constants";
import { buildNationalAggregate } from "@/lib/national-aggregates";
import { leaderboardShareLines, nationalBallotOgImageUrl, nationalRankingsPreviewVersion, SITE_ORIGIN } from "@/lib/national-share";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { id: string } }) {
  try {
    const polls = await listPolls();
    const resolved = resolvePollRef(params.id, polls);
    const poll = resolved ? (polls.find((p) => p.id === resolved) ?? (await getPoll(resolved))) : null;
    if (!poll) return {};
    const canonical = canonicalPollSlug(poll, polls);

    if (isNationalPerformancePoll(poll)) {
      const pageUrl = `${SITE_ORIGIN}/polls/${canonical}`;
      let imageUrl = nationalBallotOgImageUrl(SITE_ORIGIN);
      let description =
        "Rate your county Woman Representative (2022–2027). One vote per person. See live county rankings on Sauti Mtaani.";
      let title = `${poll.title} — Vote now`;
      try {
        const national = await buildNationalAggregate(poll.id);
        imageUrl = nationalBallotOgImageUrl(SITE_ORIGIN, await nationalRankingsPreviewVersion(national));
        const leaders = leaderboardShareLines(national.rows, 3);
        if (leaders.length > 0) {
          title = `Vote now · Live: ${leaders.join(" · ")}`;
          description = `${leaders.join(" · ")}. ${national.acceptedCount.toLocaleString()} ratings so far. Add your judgment of Parliament, NGAAF & ground impact.`;
        }
      } catch {
        /* defaults */
      }
      return {
        title,
        description,
        alternates: { canonical: pageUrl },
        openGraph: {
          title,
          description,
          url: pageUrl,
          images: [{ url: imageUrl, width: 1200, height: 630, alt: poll.title }],
        },
        twitter: {
          card: "summary_large_image",
          title,
          description,
          images: [imageUrl],
        },
      };
    }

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
              leaderInfo = `🏆 Currently leading: ${opt.label} (${pct}% · ${counts[0].n} votes)`;
            }
          }
        }
      }
    } catch {
      /* ignore */
    }

    const pageUrl = `https://www.sautimtaani.site/polls/${canonical}`;
    const imageUrl = `https://www.sautimtaani.site/polls/${canonical}/opengraph-image`;
    const title = leaderInfo ? `${leaderInfo} — ${poll.title}` : `${poll.title} — Sauti Mtaani Nairobi`;
    const description = leaderInfo
      ? `${leaderInfo}. Cast your vote on Sauti Mtaani Nairobi — 1 vote per browser across 17 constituencies and 85 wards.`
      : `Official resident feedback survey. One submission per browser. Live verified tallies across Nairobi's 85 wards.`;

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

/**
 * Accepts either the canonical shareable name slug (e.g. /polls/nairobi-woman-representative-2027-survey)
 * or the raw poll UUID.
 *
 * Slugs are the permanent canonical URL: visitors accessing via raw UUID are
 * redirected to the human-readable shareable slug, while slug hits render directly
 * so the shareable URL is preserved in the browser address bar.
 */
export default async function PollDetail({ params }: { params: { id: string } }) {
  const polls = await listPolls();
  const resolved = resolvePollRef(params.id, polls);
  if (!resolved) notFound();

  const poll = polls.find((p) => p.id === resolved) ?? (await getPoll(resolved));
  if (!poll) notFound();

  const canonical = canonicalPollSlug(poll, polls);
  if (params.id.toLowerCase() !== canonical.toLowerCase()) {
    redirect(`/polls/${canonical}`);
  }

  const currentIndex = polls.findIndex((p) => p.id === poll.id);
  const remainingPolls =
    currentIndex >= 0
      ? polls
          .slice(currentIndex + 1)
          .filter((p) => p.status === "live")
          .map((p) => ({
            id: p.id,
            slug: canonicalPollSlug(p, polls),
            title: p.title,
            titleSw: p.titleSw,
          }))
      : [];

  const cookieStore = cookies();
  const rawReceipt = Boolean(cookieStore.get(`smn_receipt_${poll.id}`)?.value);
  const voterUuid = cookieStore.get("smn_voter")?.value;
  let hasReceipt = rawReceipt;
  if (rawReceipt && voterUuid && /^[0-9a-f-]{36}$/i.test(voterUuid)) {
    try {
      const { createSupabaseServiceClient } = await import("@/lib/supabase-server");
      const sb = await createSupabaseServiceClient();
      const { data: sub } = await sb
        .from("poll_submissions")
        .select("id")
        .eq("poll_id", poll.id)
        .eq("voter_id", voterUuid)
        .limit(1);
      hasReceipt = ((sub as unknown[] | null) ?? []).length > 0;
    } catch {
      hasReceipt = rawReceipt;
    }
  }

  return (
    <PollDetailView
      poll={poll}
      canonicalSlug={canonical}
      remainingPolls={remainingPolls}
      hasReceipt={hasReceipt}
    />
  );
}
