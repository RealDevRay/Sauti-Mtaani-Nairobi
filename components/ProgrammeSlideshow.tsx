"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { PROGRAMME_PHOTOS } from "@/lib/programme-gallery";
import { useLang } from "@/lib/use-lang";

/**
 * Programme photo slideshow. No carousel library (bundle budget).
 *
 * Motion: ~6s autoplay that never starts under prefers-reduced-motion, pauses
 * on hover/focus/hidden tab, stops permanently after manual navigation, with a
 * visible pause/play control. Degrades to a snap-x scroll strip before
 * hydration (usable with JS unavailable). Empty manifest renders nothing.
 */

function monthLabel(iso: string, lang: "en" | "sw"): string {
  const [y, m] = iso.split("-").map(Number);
  if (!y || !m) return iso;
  const d = new Date(Date.UTC(y, m - 1, 1));
  try {
    return d.toLocaleString(lang === "sw" ? "sw-KE" : "en-KE", { month: "long", year: "numeric", timeZone: "UTC" });
  } catch {
    return iso;
  }
}

export function ProgrammeSlideshow() {
  const [lang] = useLang();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [announce, setAnnounce] = useState("");
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const hoverPause = useRef(false);
  const focusPause = useRef(false);
  const reduced = useRef(false);
  const manualStop = useRef(false);
  const count = PROGRAMME_PHOTOS.length;

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  }, []);

  const go = useCallback(
    (next: number, manual: boolean) => {
      if (count === 0) return;
      const wrapped = (next + count) % count;
      setIndex(wrapped);
      if (manual) {
        manualStop.current = true;
        setPlaying(false);
        stop();
        setAnnounce(`Slide ${wrapped + 1} of ${count}`);
      }
    },
    [count, stop]
  );

  useEffect(() => {
    if (count === 0) return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => {
      reduced.current = mq.matches;
      if (mq.matches) {
        setPlaying(false);
        stop();
      }
    };
    apply();
    mq.addEventListener("change", apply);
    const onVis = () => {
      if (document.visibilityState === "hidden") stop();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      mq.removeEventListener("change", apply);
      document.removeEventListener("visibilitychange", onVis);
      stop();
    };
  }, [count, stop]);

  useEffect(() => {
    if (count === 0) return;
    if (!playing || reduced.current || manualStop.current || hoverPause.current || focusPause.current) return;
    if (document.visibilityState === "hidden") return;
    stop();
    timer.current = setInterval(() => {
      setIndex((i) => (i + 1) % count);
    }, 6000);
    return stop;
  }, [count, playing, stop]);

  useEffect(() => {
    if (count === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(index + 1, true);
      if (e.key === "ArrowLeft") go(index - 1, true);
    };
    const region = document.getElementById("programme-slideshow");
    region?.addEventListener("keydown", onKey);
    return () => region?.removeEventListener("keydown", onKey);
  }, [count, go, index]);

  if (count === 0) return null;

  const toggle = () => {
    if (playing) {
      setPlaying(false);
      manualStop.current = true;
      stop();
    } else if (!reduced.current) {
      manualStop.current = false;
      setPlaying(true);
    }
  };

  return (
    <section
      id="programme-slideshow"
      aria-roledescription="carousel"
      aria-label={lang === "sw" ? "Picha za programu" : "Programme photos"}
      className="card space-y-3"
      onMouseEnter={() => {
        hoverPause.current = true;
        stop();
      }}
      onMouseLeave={() => {
        hoverPause.current = false;
        if (playing && !manualStop.current && !reduced.current) {
          stop();
          timer.current = setInterval(() => setIndex((i) => (i + 1) % count), 6000);
        }
      }}
      onFocusCapture={() => {
        focusPause.current = true;
        stop();
      }}
      onBlurCapture={() => {
        focusPause.current = false;
      }}
    >
      <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto">
        {PROGRAMME_PHOTOS.map((p, i) => (
          <figure
            key={p.src}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            hidden={i !== index}
            className="w-full max-w-4xl shrink-0 snap-start"
          >
            <Image
              src={p.src}
              width={p.width}
              height={p.height}
              alt={lang === "sw" ? p.alt.sw : p.alt.en}
              sizes="(max-width: 56rem) 100vw, 56rem"
              priority={i === 0}
            />
            <figcaption className="mt-2 text-sm">
              {lang === "sw" ? p.caption.sw : p.caption.en}
              {p.date ? <span className="text-muted-stone"> · {monthLabel(p.date, lang)}</span> : null}
            </figcaption>
          </figure>
        ))}
      </div>
      <p className="sr-only" role="status">
        {announce}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-label="Previous slide" onClick={() => go(index - 1, true)} className="btn-secondary min-h-[44px] min-w-[44px]">
          ←
        </button>
        <button type="button" aria-label={playing ? "Pause autoplay" : "Play autoplay"} onClick={toggle} className="btn-secondary min-h-[44px] min-w-[44px]">
          {playing ? "❚❚" : "▶"}
        </button>
        <button type="button" aria-label="Next slide" onClick={() => go(index + 1, true)} className="btn-secondary min-h-[44px] min-w-[44px]">
          →
        </button>
        <span className="ml-auto flex gap-2" role="presentation">
          {PROGRAMME_PHOTOS.map((p, i) => (
            <button
              key={p.src}
              type="button"
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              onClick={() => go(i, true)}
              className={`h-[44px] min-w-[44px] rounded ${i === index ? "bg-nairobi-deep text-white" : "bg-black/5"}`}
            >
              {i + 1}
            </button>
          ))}
        </span>
      </div>
    </section>
  );
}
