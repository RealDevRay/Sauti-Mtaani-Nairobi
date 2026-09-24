"use client";
import { useState } from "react";
import { useLang } from "@/lib/use-lang";

export function PollShareButton({
  title,
  slug,
  variant = "default",
}: {
  title: string;
  slug: string;
  variant?: "default" | "compact";
}) {
  const [lang] = useLang();
  const [copied, setCopied] = useState(false);

  function getShareUrl() {
    if (typeof window !== "undefined") {
      return `${window.location.origin}/polls/${slug}`;
    }
    return `${process.env.NEXT_PUBLIC_SITE_URL || "https://sautimtaani.site"}/polls/${slug}`;
  }

  const shareText =
    lang === "sw"
      ? `Toa maoni yako: "${title}" — Sauti Mtaani Nairobi:`
      : `Have your say: "${title}" — Sauti Mtaani Nairobi:`;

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
        /* user canceled or dismissed sheet */
      }
    }
    // Direct WhatsApp fallback if Web Share is unavailable
    const wa = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${url}`)}`;
    window.open(wa, "_blank", "noopener,noreferrer");
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(getShareUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  }

  const isSw = lang === "sw";

  if (variant === "compact") {
    return (
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={isSw ? "Nakili kiungo cha kura" : "Copy poll link"}
        title={isSw ? "Nakili kiungo cha kura" : "Copy poll link"}
        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-600 transition-colors hover:border-stone-400 hover:text-nairobi-deep dark:border-white/10 dark:bg-white/5 dark:text-stone-300 dark:hover:text-warm-sand"
      >
        {copied ? (
          <>
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5 text-emerald-600">
              <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
            </svg>
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">
              {isSw ? "Kimenakiliwa!" : "Link copied!"}
            </span>
          </>
        ) : (
          <>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
            <span>{isSw ? "Nakili Kiungo" : "Copy Link"}</span>
          </>
        )}
      </button>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5" role="group" aria-label={isSw ? "Chaguo za kushiriki" : "Share options"}>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={isSw ? "Nakili kiungo cha kura" : "Copy poll link to clipboard"}
        title={isSw ? "Nakili kiungo" : "Copy link"}
        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-stone-700 shadow-sm transition-colors hover:border-stone-400 hover:text-nairobi-deep dark:border-white/10 dark:bg-white/5 dark:text-warm-sand dark:hover:border-white/25"
      >
        {copied ? (
          <>
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-3.5 w-3.5 text-emerald-600">
              <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z" clipRule="evenodd" />
            </svg>
            <span className="text-emerald-700 dark:text-emerald-400">
              {isSw ? "Kimenakiliwa!" : "Link copied!"}
            </span>
          </>
        ) : (
          <>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 text-stone-500">
              <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
              <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
            </svg>
            <span>{isSw ? "Nakili Kiungo" : "Copy Link"}</span>
          </>
        )}
      </button>

      <button
        type="button"
        onClick={() => void share()}
        aria-label={isSw ? "Shiriki kura hii" : "Share this poll"}
        title={isSw ? "Shiriki" : "Share"}
        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-stone-700 shadow-sm transition-colors hover:border-stone-400 hover:text-nairobi-deep dark:border-white/10 dark:bg-white/5 dark:text-warm-sand dark:hover:border-white/25"
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 text-stone-500">
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
          <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
        </svg>
        <span>{isSw ? "Shiriki" : "Share"}</span>
      </button>
    </div>
  );
}
