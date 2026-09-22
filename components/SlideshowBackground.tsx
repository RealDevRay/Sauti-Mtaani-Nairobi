"use client";
import { useEffect, useState } from "react";
import Image from "next/image";
import { PROGRAMME_PHOTOS } from "@/lib/programme-gallery";

/**
 * Decorative autoplay background for the homepage body only.
 *
 * A fixed layer behind the content (the opaque header/footer naturally mask it
 * top and bottom). Purely decorative — aria-hidden, no controls — the accessible
 * carousel with the same photos lives on /about. Autoplay never starts under
 * prefers-reduced-motion (first frame stays static) and ticks are skipped while
 * the tab is hidden. Renders nothing when the manifest is empty.
 */
export function SlideshowBackground() {
  const [index, setIndex] = useState(0);
  const count = PROGRAMME_PHOTOS.length;

  useEffect(() => {
    if (count <= 1) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => {
      if (document.visibilityState === "hidden") return;
      setIndex((i) => (i + 1) % count);
    }, 6000);
    return () => clearInterval(timer);
  }, [count]);

  if (count === 0) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {PROGRAMME_PHOTOS.map((p, i) => (
        <div
          key={p.src}
          className={`absolute inset-0 transition-opacity duration-1000 ${i === index ? "opacity-100" : "opacity-0"}`}
        >
          <Image
            src={p.src}
            alt=""
            fill
            sizes="100vw"
            priority={i === 0}
            loading={i === 0 ? undefined : "lazy"}
            className="object-cover"
          />
        </div>
      ))}
      {/* Warm tint keeps the cream feel and softens photos behind the cards. */}
      <div className="absolute inset-0 bg-warm-sand/60 dark:bg-charcoal/70" />
    </div>
  );
}
