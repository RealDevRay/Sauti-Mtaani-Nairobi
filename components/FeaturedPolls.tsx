"use client";

import Link from "next/link";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

const FEATURED_POLLS = [
  { id: "55555555-5555-4555-8555-555555555555", en: "Nairobi Woman Rep 2027 Survey", sw: "Utafiti wa Mwakilishi wa Wanawake Nairobi 2027" },
  { id: "66666666-6666-4666-8666-666666666666", en: "NGAAF economic empowerment", sw: "Uwezeshaji wa kiuchumi wa NGAAF" },
  { id: "77777777-7777-4777-8777-777777777777", en: "Sanitary towels in Nairobi schools", sw: "Taulo za usafi katika shule za Nairobi" },
  { id: "88888888-8888-4888-8888-888888888888", en: "Resources to address gender-based violence", sw: "Rasilimali za kupambana na ukatili wa kijinsia" },
  { id: "99999999-9999-4999-8999-999999999999", en: "National Assembly priorities for Nairobi", sw: "Vipaumbele vya Bunge la Kitaifa kwa Nairobi" },
] as const;

export function FeaturedPolls() {
  const [lang] = useLang();
  return (
    <section aria-labelledby="featured-polls" className="space-y-3">
      <h2 id="featured-polls" className="font-serif text-lg font-bold text-nairobi-deep dark:text-warm-sand">
        {t(lang, "home.featuredPolls")}
      </h2>
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURED_POLLS.map((poll) => (
          <li key={poll.id}>
            <Link
              href={`/polls/${poll.id}`}
              prefetch={false}
              className="flex h-full min-h-12 items-center justify-between gap-3 rounded-lg border border-border-subtle bg-civic-white px-3.5 py-2 text-sm font-semibold text-nairobi-deep hover:border-civic-orange/70 hover:text-[#9a3412] dark:border-white/15 dark:bg-white/5 dark:text-warm-sand dark:hover:text-orange-300"
            >
              {poll[lang]}
              <span aria-hidden="true" className="shrink-0 text-civic-orange">→</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
