import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { WomanRepresentativeProfile } from "@/components/WomanRepresentativeProfile";
import { LANG_COOKIE, resolveLang } from "@/lib/lang-cookie";
import { buildNationalAggregate, type NationalCountyPublicRow } from "@/lib/national-aggregates";
import { SITE_ORIGIN } from "@/lib/national-share";
import { womenRepBySlug, womenRepProfilePath } from "@/lib/women-reps-directory";

type ProfilePageProps = { params: { "county-slug": string } };

export function generateMetadata({ params }: ProfilePageProps): Metadata {
  const entry = womenRepBySlug(params["county-slug"]);
  if (!entry) return {};
  const title = `${entry.displayName} | ${entry.county} Woman Representative`;
  const description = `View the ${entry.county} county profile, the current poll results, and ${entry.displayName}’s National Assembly record.`;
  const url = `${SITE_ORIGIN}${womenRepProfilePath(entry.slug)}`;
  const images = [{ url: `${SITE_ORIGIN}/api/og-portrait?code=${entry.code}`, alt: entry.displayName }];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, images },
    twitter: { card: "summary", title, description, images },
  };
}

export default async function CountyRepresentativeProfilePage({ params }: ProfilePageProps) {
  const entry = womenRepBySlug(params["county-slug"]);
  if (!entry) notFound();
  const initialLang = resolveLang(cookies().get(LANG_COOKIE)?.value);

  let result: NationalCountyPublicRow | undefined;
  try {
    const aggregate = await buildNationalAggregate();
    result = aggregate.rows.find((row) => row.countyCode === entry.code);
  } catch {
    // The directory and parliamentary links remain available during a results outage.
  }

  return <WomanRepresentativeProfile entry={entry} result={result} initialLang={initialLang} />;
}
