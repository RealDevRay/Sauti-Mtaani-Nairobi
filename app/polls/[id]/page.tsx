import { getPoll, listPolls } from "@/lib/polls";
import { resolvePollRef, canonicalPollSlug } from "@/lib/poll-slug";
import { PollDetailView } from "@/components/PollDetailView";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { id: string } }) {
  try {
    const polls = await listPolls();
    const resolved = resolvePollRef(params.id, polls);
    const poll = resolved ? (polls.find((p) => p.id === resolved) ?? (await getPoll(resolved))) : null;
    if (!poll) return {};
    const canonical = canonicalPollSlug(poll, polls);
    return {
      title: `${poll.title} — Sauti Mtaani Nairobi`,
      description: poll.description,
      openGraph: {
        title: `${poll.title} — Sauti Mtaani Nairobi`,
        description: `Official resident feedback survey. One submission per browser. Live verified tallies across Nairobi's 85 wards.`,
        url: `https://www.sautimtaani.site/polls/${canonical}`,
      },
      twitter: {
        card: "summary_large_image",
        title: `${poll.title} — Sauti Mtaani Nairobi`,
        description: poll.description,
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
