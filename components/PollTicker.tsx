"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useLang } from "@/lib/use-lang";

interface TickerItem {
  id: string;
  badgeEn: string;
  badgeSw: string;
  badgeColor: "orange" | "green" | "pink" | "purple";
  titleEn: string;
  titleSw: string;
  subtextEn: string;
  subtextSw: string;
  href: string;
}

const TICKER_ITEMS: TickerItem[] = [
  {
    id: "flagship-2027",
    badgeEn: "🔥 HIGH PROFILE",
    badgeSw: "🔥 MAONI MAARUFU",
    badgeColor: "orange",
    titleEn: "Nairobi Woman Rep 2027 Survey",
    titleSw: "Utafiti wa Mwakilishi wa Wanawake 2027",
    subtextEn: "Live candidate rankings across 17 constituencies · Esther Passaris leading",
    subtextSw: "Matokeo ya moja kwa moja ya wagombea katika maeneo bunge 17",
    href: "/polls/nairobi-woman-representative-2027-survey",
  },
  {
    id: "ngaaf-empowerment",
    badgeEn: "✨ NEW NGAAF POLL",
    badgeSw: "✨ KURA MPYA YA NGAAF",
    badgeColor: "pink",
    titleEn: "NGAAF Economic Empowerment: Equipment vs Grants",
    titleSw: "Uwezeshaji wa Kiuchumi: Vifaa dhidi ya Ruzuku",
    subtextEn: "Tell the Office what form of group support creates sustainable jobs",
    subtextSw: "Eleza ofisi msaada gani wa vikundi unajenga ajira endelevu",
    href: "/polls/ngaaf-economic-empowerment-what-works-best-for-nairobi-groups",
  },
  {
    id: "period-poverty",
    badgeEn: "✨ NEW POLL",
    badgeSw: "✨ KURA MPYA",
    badgeColor: "purple",
    titleEn: "Sanitary Towels in Nairobi Public Schools",
    titleSw: "Ugawaji wa Taulo za Usafi Shuleni Nairobi",
    subtextEn: "Are free government sanitary towels reaching girls in your ward's schools?",
    subtextSw: "Je, taulo za bure za serikali zinawafikia wasichana katika kata yako?",
    href: "/polls/menstrual-hygiene-sanitary-towel-supply-in-nairobi-schools",
  },
  {
    id: "gbv-support",
    badgeEn: "✨ NEW NGAAF POLL",
    badgeSw: "✨ KURA MPYA YA NGAAF",
    badgeColor: "green",
    titleEn: "Tackling GBV: Where Should Resources Go?",
    titleSw: "Kupambana na GBV: Rasilimali Zipelekwe Wapi?",
    subtextEn: "Directing affirmative action kitty to safe shelters, counseling, and justice",
    subtextSw: "Kuelekeza fedha za hatua maalum kwa vituo salama, ushauri na haki",
    href: "/polls/tackling-gbv-in-nairobi-where-should-ngaaf-resources-go",
  },
  {
    id: "parliamentary-advocacy",
    badgeEn: "✨ NEW POLL",
    badgeSw: "✨ KURA MPYA",
    badgeColor: "orange",
    titleEn: "National Assembly Priorities for Nairobi",
    titleSw: "Vipaumbele vya Bunge kwa Kaunti ya Nairobi",
    subtextEn: "What legislative bills should Mhe. Passaris champion in Parliament?",
    subtextSw: "Ni miswada gani Mhe. Passaris anapaswa kuipigania Bungeni?",
    href: "/polls/national-assembly-priorities-what-should-the-nairobi-woman-rep-champion",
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
    orange: "bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30",
    green: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
    pink: "bg-pink-500/15 text-pink-600 dark:text-pink-400 border-pink-500/30",
    purple: "bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30",
  }[current.badgeColor];

  return (
    <div
      role="region"
      aria-label="High profile and new polls ticker"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative overflow-hidden rounded-xl border border-nairobi-deep/15 bg-white p-3.5 shadow-sm transition-colors dark:border-white/10 dark:bg-nairobi-deep/70 sm:p-4"
    >
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        {/* Left: Indicator & Content */}
        <div className="flex items-start gap-3 sm:items-center">
          <div className="flex items-center gap-1.5 pt-0.5 sm:pt-0">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
            </span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[11px] font-bold tracking-wider ${badgeStyles}`}
            >
              {isSw ? current.badgeSw : current.badgeEn}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <Link
              href={current.href}
              className="group block font-bold text-nairobi-deep transition-colors hover:text-civic-orange dark:text-warm-sand dark:hover:text-civic-orange"
            >
              <span className="text-sm sm:text-base">
                {isSw ? current.titleSw : current.titleEn}
              </span>
              <span className="ml-2 hidden text-xs font-normal text-muted-stone dark:text-gray-400 md:inline">
                · {isSw ? current.subtextSw : current.subtextEn}
              </span>
            </Link>
          </div>
        </div>

        {/* Right: Actions & Dots */}
        <div className="flex items-center justify-between gap-3 sm:justify-end">
          <div className="flex items-center gap-1">
            {TICKER_ITEMS.map((item, i) => (
              <button
                key={item.id}
                onClick={() => setIndex(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={`h-1.5 transition-all rounded-full ${
                  i === index
                    ? "w-5 bg-civic-orange"
                    : "w-1.5 bg-gray-300 hover:bg-gray-400 dark:bg-gray-600 dark:hover:bg-gray-500"
                }`}
              />
            ))}
          </div>

          <Link
            href={current.href}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-nairobi-deep/10 px-3 py-1 text-xs font-bold text-nairobi-deep transition-colors hover:bg-civic-orange hover:text-white dark:bg-white/10 dark:text-warm-sand dark:hover:bg-civic-orange dark:hover:text-white"
          >
            <span>{isSw ? "Piga Kura" : "Vote Now"}</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="currentColor"
              className="h-3.5 w-3.5"
            >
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
