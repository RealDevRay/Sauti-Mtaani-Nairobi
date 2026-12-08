"use client";

import { useState } from "react";
import { useLang } from "@/lib/use-lang";
import type { NationalCountyPublicRow } from "@/lib/national-aggregates";
import {
  nationalBallotShareText,
  nationalBallotUrl,
  nationalRankingsShareText,
  nationalRankingsUrl,
} from "@/lib/national-share";

function whatsAppHref(text: string, url: string) {
  return `https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`;
}

export function NationalShareBar({
  rows,
  acceptedCount,
  focus = "rankings",
}: {
  rows: NationalCountyPublicRow[];
  acceptedCount: number;
  /** Which link to emphasise in the primary WhatsApp button. */
  focus?: "rankings" | "ballot";
}) {
  const [lang] = useLang();
  const isSw = lang === "sw";
  const [copied, setCopied] = useState<"rankings" | "ballot" | null>(null);

  const rankingsUrl = typeof window !== "undefined" ? nationalRankingsUrl(window.location.origin) : nationalRankingsUrl();
  const ballotUrl = typeof window !== "undefined" ? nationalBallotUrl(window.location.origin) : nationalBallotUrl();

  const rankingsText = nationalRankingsShareText(rows, acceptedCount, isSw ? "sw" : "en");
  const ballotText = nationalBallotShareText(isSw ? "sw" : "en");

  async function copy(url: string, which: "rankings" | "ballot") {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(which);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      /* ignore */
    }
  }

  async function share(url: string, text: string) {
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title: "Sauti Mtaani", text, url });
        return;
      } catch {
        /* cancelled */
      }
    }
    window.open(whatsAppHref(text, url), "_blank", "noopener,noreferrer");
  }

  const primaryUrl = focus === "rankings" ? rankingsUrl : ballotUrl;
  const primaryText = focus === "rankings" ? rankingsText : ballotText;

  return (
    <section
      className="rounded-xl border border-border-subtle bg-civic-white p-4 dark:border-white/10 dark:bg-white/5 sm:p-5"
      aria-label={isSw ? "Shiriki na pakua" : "Share and download"}
    >
      <h2 className="font-serif text-lg font-bold text-nairobi-deep dark:text-warm-sand sm:text-xl">
        {isSw ? "Shiriki viwango na mwaliko wa kura" : "Share the leaderboard & invite votes"}
      </h2>
      <p className="mt-1 text-sm text-text-secondary">
        {isSw
          ? "Tuma kiungo cha WhatsApp chenye nafasi za mwanzo — au mwaliko wa kupiga kura."
          : "Send a WhatsApp link with the top rankings — or invite others to rate their county Woman Rep."}
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          onClick={() => void share(primaryUrl, primaryText)}
          className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-lg border border-[#128C4B] bg-[#25D366] px-4 py-3 text-base font-bold text-white shadow-sm hover:bg-[#20bd5a]"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
          {focus === "rankings"
            ? isSw
              ? "Shiriki viwango kwa WhatsApp"
              : "Share rankings on WhatsApp"
            : isSw
              ? "Alika kupiga kura kwa WhatsApp"
              : "Invite to vote on WhatsApp"}
        </button>
        <button
          type="button"
          onClick={() => void copy(primaryUrl, focus)}
          className="btn-secondary min-h-[48px] flex-1 justify-center text-base"
        >
          {copied === focus
            ? isSw
              ? "Kimenakiliwa!"
              : "Link copied!"
            : isSw
              ? "Nakili kiungo"
              : "Copy link"}
        </button>
      </div>
      <div className="mt-3 flex flex-wrap gap-2 text-sm">
        {focus === "rankings" ? (
          <button
            type="button"
            onClick={() => void share(ballotUrl, ballotText)}
            className="font-semibold text-nairobi-deep underline dark:text-warm-sand"
          >
            {isSw ? "Shiriki kiungo cha kura badala yake →" : "Share ballot link instead →"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void share(rankingsUrl, rankingsText)}
            className="font-semibold text-nairobi-deep underline dark:text-warm-sand"
          >
            {isSw ? "Shiriki viwango badala yake →" : "Share live rankings instead →"}
          </button>
        )}
      </div>
    </section>
  );
}