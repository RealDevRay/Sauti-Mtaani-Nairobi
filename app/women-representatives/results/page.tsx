import Link from "next/link";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { getPoll } from "@/lib/polls";
import { NATIONAL_PERFORMANCE_POLL_ID, NATIONAL_RESULTS_PATH } from "@/lib/national-constants";
import { buildNationalAggregate } from "@/lib/national-aggregates";
import { LiveNationalResultsView } from "@/components/LiveNationalResultsView";
import { LANG_COOKIE, resolveLang } from "@/lib/lang-cookie";
import {
  leaderboardShareLines,
  NATIONAL_PERFORMANCE_POLL_TITLE,
  SITE_ORIGIN,
  nationalRankingsOgImageUrl,
  nationalRankingsPreviewVersion,
} from "@/lib/national-share";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const pageUrl = `${SITE_ORIGIN}${NATIONAL_RESULTS_PATH}`;
  let imageUrl = nationalRankingsOgImageUrl(SITE_ORIGIN);
  let description =
    "Live county-by-county rankings for Kenya Women Representatives 2026. Rate your Woman Representative — one vote per person.";
  let title = `${NATIONAL_PERFORMANCE_POLL_TITLE} — Live leaderboard`;
  try {
    const agg = await buildNationalAggregate();
    imageUrl = nationalRankingsOgImageUrl(SITE_ORIGIN, await nationalRankingsPreviewVersion(agg));
    const leaders = leaderboardShareLines(agg.rows, 3);
    if (leaders.length > 0) {
      title = `🏆 ${leaders[0]} — ${NATIONAL_PERFORMANCE_POLL_TITLE}`;
      description = `${leaders.join(" · ")}. ${agg.acceptedCount.toLocaleString()} accepted votes. See the live rankings and representative profiles.`;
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
      type: "website",
      images: [{ url: imageUrl, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function NationalResultsPage() {
  const initialLang = resolveLang(cookies().get(LANG_COOKIE)?.value);
  const poll = await getPoll(NATIONAL_PERFORMANCE_POLL_ID);
  let initial = null;
  try {
    initial = await buildNationalAggregate(NATIONAL_PERFORMANCE_POLL_ID);
  } catch {
    initial = null;
  }

  if (!poll) {
    return (
      <div className="card">
        <p>Poll not available.</p>
        <Link href="/women-representatives" className="btn-secondary mt-3">
          Back
        </Link>
      </div>
    );
  }

  return <LiveNationalResultsView poll={poll} initialAggregate={initial} initialLang={initialLang} />;
}
