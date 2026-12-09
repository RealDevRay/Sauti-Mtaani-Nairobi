"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

const FEATURED_POLLS = [
  { href: "/women-representatives/results", en: "Women Representatives Performance Rankings 2026", sw: "Ukadiriaji wa Utendaji wa Wawakilishi wa Wanawake 2026" },
  { href: "/polls/55555555-5555-4555-8555-555555555555", en: "Nairobi Woman Rep 2027 Survey", sw: "Utafiti wa Mwakilishi wa Wanawake Nairobi 2027" },
  { href: "/polls/66666666-6666-4666-8666-666666666666", en: "NGAAF economic empowerment", sw: "Uwezeshaji wa kiuchumi wa NGAAF" },
  { href: "/polls/77777777-7777-4777-8777-777777777777", en: "Sanitary towels in Nairobi schools", sw: "Taulo za usafi katika shule za Nairobi" },
  { href: "/polls/88888888-8888-4888-8888-888888888888", en: "Resources to address gender-based violence", sw: "Rasilimali za kupambana na ukatili wa kijinsia" },
  { href: "/polls/99999999-9999-4999-8999-999999999999", en: "National Assembly priorities for Nairobi", sw: "Vipaumbele vya Bunge la Kitaifa kwa Nairobi" },
] as const;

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
    }, 8000);
    return () => window.clearInterval(timer);
  }, [autoAdvance]);

  function moveBy(direction: -1 | 1) {
    setIndex((current) => (current + direction + FEATURED_POLLS.length) % FEATURED_POLLS.length);
  }

  return (
    <section
      aria-labelledby="featured-polls"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(event) => setFocused(event.currentTarget.contains(event.relatedTarget))}
      className="flex flex-col gap-2 rounded-lg border border-border-subtle border-l-4 border-l-civic-orange bg-civic-white px-4 py-3 dark:border-white/15 dark:border-l-civic-orange dark:bg-white/5 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-5"
    >
      <div className="min-w-0">
        <h2 id="featured-polls" className="text-xs font-bold uppercase tracking-wider text-text-secondary">
          {t(lang, "home.featuredPolls")}
        </h2>
        <div aria-live={autoAdvance ? "off" : "polite"}>
          <Link href={poll.href} prefetch={false} className="inline-flex min-h-11 items-center gap-2 font-serif text-lg font-bold leading-snug text-nairobi-deep underline-offset-4 hover:underline dark:text-warm-sand">
            {poll[lang]} <span aria-hidden="true" className="text-civic-orange">→</span>
          </Link>
        </div>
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
