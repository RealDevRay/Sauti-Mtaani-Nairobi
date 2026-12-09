"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

const FEATURED_POLLS = [
  {
    href: "/women-representatives/results",
    tone: "live",
    badge: { en: "National · Live", sw: "Kitaifa · Moja kwa moja" },
    title: { en: "Women Representatives Performance Rankings 2026", sw: "Ukadiriaji wa Utendaji wa Wawakilishi wa Wanawake 2026" },
    summary: { en: "Follow the approval rankings across all 47 counties.", sw: "Fuatilia nafasi za wawakilishi katika kaunti zote 47." },
  },
  {
    href: "/polls/55555555-5555-4555-8555-555555555555",
    tone: "live",
    badge: { en: "Nairobi · 2027", sw: "Nairobi · 2027" },
    title: { en: "Nairobi Woman Rep 2027 Survey", sw: "Utafiti wa Mwakilishi wa Wanawake Nairobi 2027" },
    summary: { en: "Share your preference in the voluntary survey for Nairobi constituencies.", sw: "Toa maoni yako katika utafiti wa hiari wa maeneo bunge ya Nairobi." },
  },
  {
    href: "/polls/66666666-6666-4666-8666-666666666666",
    tone: "ngaaf",
    badge: { en: "NGAAF priority", sw: "Kipaumbele cha NGAAF" },
    title: { en: "NGAAF economic empowerment", sw: "Uwezeshaji wa kiuchumi wa NGAAF" },
    summary: { en: "Which would help Nairobi groups create lasting jobs, equipment or grants?", sw: "Ni nini kitasaidia vikundi vya Nairobi kuunda ajira za kudumu, vifaa au ruzuku?" },
  },
  {
    href: "/polls/77777777-7777-4777-8777-777777777777",
    tone: "education",
    badge: { en: "Public education", sw: "Elimu ya umma" },
    title: { en: "Sanitary towels in Nairobi schools", sw: "Taulo za usafi katika shule za Nairobi" },
    summary: { en: "Are free sanitary towels reaching students in your ward?", sw: "Je, taulo za usafi za bure zinawafikia wanafunzi katika kata yako?" },
  },
  {
    href: "/polls/88888888-8888-4888-8888-888888888888",
    tone: "ngaaf",
    badge: { en: "Community welfare", sw: "Ustawi wa jamii" },
    title: { en: "Resources to address gender-based violence", sw: "Rasilimali za kupambana na ukatili wa kijinsia" },
    summary: { en: "Help set priorities for safe shelters, counselling and access to justice.", sw: "Saidia kuweka vipaumbele vya makazi salama, ushauri nasaha na upatikanaji wa haki." },
  },
  {
    href: "/polls/99999999-9999-4999-8999-999999999999",
    tone: "parliament",
    badge: { en: "Parliament", sw: "Bunge" },
    title: { en: "National Assembly priorities for Nairobi", sw: "Vipaumbele vya Bunge la Kitaifa kwa Nairobi" },
    summary: { en: "Which bills should the Nairobi Woman Representative champion?", sw: "Mwakilishi wa Wanawake wa Nairobi anapaswa kutetea miswada gani?" },
  },
] as const;

const BADGE_STYLE = {
  live: "border-emerald-200 bg-emerald-100 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-200",
  ngaaf: "border-pink-200 bg-pink-100 text-pink-900 dark:border-pink-700 dark:bg-pink-950 dark:text-pink-200",
  education: "border-sky-200 bg-sky-100 text-sky-900 dark:border-sky-700 dark:bg-sky-950 dark:text-sky-200",
  parliament: "border-violet-200 bg-violet-100 text-violet-900 dark:border-violet-700 dark:bg-violet-950 dark:text-violet-200",
};

const CONTROL_STYLE = "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-border-subtle text-nairobi-deep hover:bg-surface-muted dark:border-white/15 dark:text-warm-sand dark:hover:bg-white/10";

export function PollTicker() {
  const [lang] = useLang();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const autoAdvance = playing && !hovered && !focused;
  const poll = FEATURED_POLLS[index];

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setPlaying(!motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!autoAdvance) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        setIndex((current) => (current + 1) % FEATURED_POLLS.length);
      }
    }, 4500);
    return () => window.clearInterval(timer);
  }, [autoAdvance]);

  function moveBy(direction: -1 | 1) {
    setIndex((current) => (current + direction + FEATURED_POLLS.length) % FEATURED_POLLS.length);
  }

  return (
    <section
      aria-labelledby="featured-polls"
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setHovered(true); }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse") setHovered(false); }}
      onFocus={() => setFocused(true)}
      onBlur={(event) => setFocused(event.currentTarget.contains(event.relatedTarget))}
      className="flex flex-col gap-3 rounded-lg border border-border-subtle border-l-4 border-l-civic-orange bg-civic-white px-4 py-3 shadow-sm dark:border-white/15 dark:border-l-civic-orange dark:bg-white/5 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-5"
    >
      <h2 id="featured-polls" className="sr-only">{t(lang, "home.featuredPolls")}</h2>
      <div aria-live={autoAdvance ? "off" : "polite"} className="min-w-0">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="relative flex h-2.5 w-2.5 shrink-0">
            {autoAdvance && <span className="absolute inset-0 rounded-full bg-red-500/70 motion-safe:animate-ping" />}
            <span className="relative h-full w-full rounded-full bg-red-600 dark:bg-red-400" />
          </span>
          <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${BADGE_STYLE[poll.tone]}`}>
            {poll.badge[lang]}
          </span>
        </div>
        <Link href={poll.href} prefetch={false} className="inline-flex min-h-11 items-center gap-2 font-serif text-lg font-bold leading-snug text-nairobi-deep underline-offset-4 hover:underline dark:text-warm-sand">
          {poll.title[lang]} <span aria-hidden="true" className="text-civic-orange">→</span>
        </Link>
        <p className="text-sm leading-snug text-text-secondary">{poll.summary[lang]}</p>
      </div>
      <div className="flex shrink-0 gap-1.5">
        <button type="button" onClick={() => moveBy(-1)} aria-label={t(lang, "home.tickerPrevious")} className={CONTROL_STYLE}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}><path d="m15 6-6 6 6 6" /></svg>
        </button>
        <button type="button" onClick={() => setPlaying((current) => !current)} aria-label={t(lang, playing ? "home.tickerPause" : "home.tickerPlay")} className={CONTROL_STYLE}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor">
            <path d={playing ? "M8 5h3v14H8zm5 0h3v14h-3z" : "M8 5v14l11-7z"} />
          </svg>
        </button>
        <button type="button" onClick={() => moveBy(1)} aria-label={t(lang, "home.tickerNext")} className={CONTROL_STYLE}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2}><path d="m9 6 6 6-6 6" /></svg>
        </button>
      </div>
    </section>
  );
}
