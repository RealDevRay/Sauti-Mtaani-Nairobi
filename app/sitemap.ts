import type { MetadataRoute } from "next";
import { listPolls } from "@/lib/polls";
import { canonicalPollSlug } from "@/lib/poll-slug";
import { NATIONAL_BALLOT_ENTRY_PATH } from "@/lib/national-share";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://sautimtaani.site";
  const now = new Date();
  const routes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/polls`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/results`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/women-representatives`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${baseUrl}${NATIONAL_BALLOT_ENTRY_PATH}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${baseUrl}/women-representatives/results`,
      lastModified: now,
      changeFrequency: "hourly",
      priority: 0.95,
    },
    {
      url: `${baseUrl}/women-representatives/about`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    },
  ];

  try {
    const polls = await listPolls();
    for (const poll of polls) {
      if (poll.status === "live" || poll.status === "closed") {
        const slug = canonicalPollSlug({ id: poll.id, title: poll.title });
        routes.push({
          url: `${baseUrl}/polls/${slug}`,
          lastModified: now,
          changeFrequency: "daily",
          priority: 0.8,
        });
        routes.push({
          url: `${baseUrl}/results/${slug}`,
          lastModified: now,
          changeFrequency: "daily",
          priority: 0.7,
        });
      }
    }
  } catch {
    /* fallback to core routes if DB is unreachable during build */
  }

  return routes;
}
