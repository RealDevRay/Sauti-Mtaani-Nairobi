"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useLang } from "@/lib/use-lang";

interface TickerItem {
  id: string;
  badgeEn: string;
  badgeSw: string;
  badgeType: "live" | "ngaaf" | "policy" | "parliament";
  titleEn: string;
  titleSw: string;
  subtextEn: string;
  subtextSw: string;
  href: string;
}

const TICKER_ITEMS: TickerItem[] = [
  {
    id: "national-performance-2026",
    badgeEn: "National · Live",
    badgeSw: "Kitaifa · Sasa",
    badgeType: "live",
    titleEn: "Women Representatives Performance Rankings 2026",
    titleSw: "Ukadiriaji wa Utendaji wa Mawakilishi wa Wanawake 2026",
    subtextEn: "Rate your county Woman Representative — all 47 counties",
    subtextSw: "Tathmini Mwakilishi wa Wanawake wa kaunti yako — kaunti 47",
    href: "/women-representatives/poll",
  },
  {
    id: "flagship-2027",
    badgeEn: "Nairobi · 2027",
    badgeSw: "Nairobi · 2027",
    badgeType: "live",
    titleEn: "Nairobi Woman Rep 2027 Survey",
    titleSw: "Utafiti wa Mwakilishi wa Wanawake 2027",
    subtextEn: "Voluntary preference survey across Nairobi constituencies",
    subtextSw: "Utafiti wa hiari wa mapendekezo katika maeneo bunge ya Nairobi",
    href: "/polls/nairobi-woman-representative-2027-survey",
  },
  {
    id: "ngaaf-empowerment",
    badgeEn: "NGAAF priority",
    badgeSw: "Kipaumbele cha NGAAF",
    badgeType: "ngaaf",
    titleEn: "NGAAF Economic Empowerment: Equipment vs Grants",
    titleSw: "Uwezeshaji wa Kiuchumi: Vifaa dhidi ya Ruzuku",
    subtextEn: "Tell the Office what form of group support creates sustainable jobs",
    subtextSw: "Eleza ofisi msaada gani wa vikundi unajenga ajira endelevu",
    href: "/polls/ngaaf-economic-empowerment-what-works-best-nairobi-groups",
  },
  {
    id: "period-poverty",
    badgeEn: "Public education",
    badgeSw: "Elimu ya umma",
    badgeType: "policy",
    titleEn: "Sanitary Towels in Nairobi Public Schools",
    titleSw: "Ugawaji wa Taulo za Usafi Shuleni Nairobi",
    subtextEn: "Are free government sanitary towels reaching girls in your ward's schools?",
    subtextSw: "Je, taulo za bure za serikali zinawafikia wasichana katika kata yako?",
    href: "/polls/menstrual-hygiene-sanitary-towel-supply-nairobi-schools",
  },
  {
    id: "gbv-support",
    badgeEn: "Community welfare",
    badgeSw: "Ustawi wa jamii",
    badgeType: "ngaaf",
    titleEn: "Tackling GBV: Where Should Resources Go?",
    titleSw: "Kupambana na GBV: Rasilimali Zipelekwe Wapi?",
    subtextEn: "Directing affirmative action kitty to safe shelters, counseling, and justice",
    subtextSw: "Kuelekeza fedha za hatua maalum kwa vituo salama, ushauri na haki",
    href: "/polls/tackling-gbv-nairobi-where-should-ngaaf-resources-go",
  },
  {
    id: "parliamentary-advocacy",
    badgeEn: "Parliament",
    badgeSw: "Bunge",
    badgeType: "parliament",
    titleEn: "National Assembly Priorities for Nairobi",
    titleSw: "Vipaumbele vya Bunge kwa Kaunti ya Nairobi",
    subtextEn: "What legislative bills should Mhe. Passaris champion in Parliament?",
    subtextSw: "Ni miswada gani Mhe. Passaris anapaswa kuipigania Bungeni?",
    href: "/polls/national-assembly-priorities-what-should-nairobi-woman-rep-champ",
  },
];

export function PollTicker() {
  const [lang] = useLang();
  const [index, setIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % TICKER_ITEMS.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [isPaused]);

  const current = TICKER_ITEMS[index];
  const isSw = lang === "sw";

  const badgeStyles = {
    live: "bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
    ngaaf: "bg-pink-50 text-pink-900 border-pink-200 dark:bg-pink-950/50 dark:text-pink-300 dark:border-pink-800",
    policy: "bg-sky-50 text-sky-900 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800",
    parliament: "bg-surface-muted text-text-primary border-border-subtle dark:bg-white/10 dark:text-warm-sand dark:border-white/20",
  }[current.badgeType];

  const pause = () => setIsPaused(true);
  const resume = () => setIsPaused(false);

  return (
    <div
      role="region"
      aria-label={isSw ? "Kura zinazojulikana" : "Featured polls"}
      aria-live="polite"
      onMouseEnter={pause}
      onMouseLeave={resume}
      onFocus={pause}
      onBlur={resume}
      className="overflow-hidden rounded-lg border border-border-subtle border-l-4 border-l-civic-orange bg-civic-white shadow-sm dark:border-white/10 dark:bg-white/5"
    >
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${badgeStyles}`}
          >
            {isSw ? current.badgeSw : current.badgeEn}
          </span>
          <span className="h-2 w-2 rounded-full bg-civic-orange" aria-hidden="true" title={isPaused ? (isSw ? "Imesimama" : "Paused") : undefined} />
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <p className="text-[11px] font-bold uppercase tracking-wider text-text-secondary">
            {isSw ? "Kura inayopendekezwa" : "Featured poll"}
          </p>
          <Link
            href={current.href}
            className="block font-serif text-lg font-bold leading-snug text-nairobi-deep hover:text-civic-orange dark:text-warm-sand dark:hover:text-civic-orange sm:text-xl"
          >
            {isSw ? current.titleSw : current.titleEn}
          </Link>
          <p className="text-sm leading-relaxed text-text-secondary dark:text-stone-400">
            {isSw ? current.subtextSw : current.subtextEn}
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-border-subtle pt-3 dark:border-white/10 sm:w-auto sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label={isSw ? "Kura zingine" : "Other polls"}>
            {TICKER_ITEMS.map((item, i) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={i === index}
                onClick={() => setIndex(i)}
                aria-label={`${isSw ? "Nenda kwa" : "Go to"} ${isSw ? item.titleSw : item.titleEn}`}
                className={`h-2 rounded-full transition-[width] ${
                  i === index
                    ? "w-6 bg-nairobi-deep dark:bg-warm-sand"
                    : "w-2 bg-stone-300 hover:bg-stone-400 dark:bg-stone-600"
                }`}
              />
            ))}
          </div>

          <Link href={current.href} className="btn-primary inline-flex min-h-[40px] px-4 py-2 text-sm">
            <span>{isSw ? "Piga kura" : "Vote now"}</span>
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="ml-1.5 h-4 w-4">
              <path
                fillRule="evenodd"
                d="M3 10a.75.75 0 01.75-.75h10.638L11.29 6.15a.75.75 0 111.02-1.1l4.5 4.25a.75.75 0 010 1.1l-4.5 4.25a.75.75 0 11-1.02-1.1l3.098-2.85H3.75A.75.75 0 013 10z"
                clipRule="evenodd"
              />
            </svg>
          </Link>
        </div>
      </div>
    </div>
  );
}
