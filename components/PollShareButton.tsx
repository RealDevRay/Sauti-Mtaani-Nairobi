"use client";
import { useState } from "react";
import { useLang } from "@/lib/use-lang";

export function PollShareButton({
  title,
  slug,
}: {
  title: string;
  slug: string;
}) {
  const [lang] = useLang();
  const [copied, setCopied] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  function getShareUrl() {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/polls/${slug}`;
    }
    return `${process.env.NEXT_PUBLIC_SITE_URL || "https://sautimtaani.site"}/polls/${slug}`;
  }

  const shareText =
    lang === "sw"
      ? `Toa maoni yako: "${title}" kwenye Sauti Mtaani Nairobi:`
      : `Have your say: "${title}" on Sauti Mtaani Nairobi:`;

  async function share() {
    const url = getShareUrl();
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({
          title,
          text: shareText,
          url,
        });
        return;
      } catch {
        setShowOptions(true);
        return;
      }
    }
    setShowOptions(true);
    const wa = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${url}`)}`;
    window.open(wa, "_blank", "noopener,noreferrer");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(getShareUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => void share()}
        aria-label={lang === "sw" ? "Shiriki kura hii" : "Share this poll"}
        title={lang === "sw" ? "Shiriki kura hii" : "Share this poll"}
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-stone-300 bg-white px-3.5 py-1 text-xs font-bold text-nairobi-deep shadow-sm transition hover:bg-stone-50 dark:border-stone-700 dark:bg-stone-800 dark:text-warm-sand"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-3.5 w-3.5 shrink-0 text-civic-orange">
          <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z" />
        </svg>
        {lang === "sw" ? "Shiriki Kura" : "Share Poll"}
      </button>

      <button
        type="button"
        onClick={() => void copy()}
        aria-label={lang === "sw" ? "Nakili kiungo cha kura" : "Copy shareable poll link"}
        title={lang === "sw" ? "Nakili kiungo" : "Copy link"}
        className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-stone-300 bg-white px-3 py-1 text-xs font-medium text-muted-stone transition hover:text-nairobi-deep dark:border-stone-700 dark:bg-stone-800 dark:text-warm-sand"
      >
        {copied ? (
          <>
            <span className="text-green-600 font-bold" aria-hidden="true">✓</span>
            <span className="font-semibold text-green-700 dark:text-green-400">
              {lang === "sw" ? "Kimenakiliwa!" : "Link Copied!"}
            </span>
          </>
        ) : (
          <>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
            <span>{lang === "sw" ? "Nakili Kiungo" : "Copy Link"}</span>
          </>
        )}
      </button>
    </div>
  );
}
