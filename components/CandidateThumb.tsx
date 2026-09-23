"use client";
import { useState } from "react";
import Image from "next/image";
import { candidateInitials } from "@/lib/candidate-images";

/**
 * Candidate thumbnail with a fallback chain: each registered filename is tried
 * in turn (so both "Esther Passaris.webp" and "esther-passaris-odm.webp" work),
 * and once all are exhausted — including when no file has been dropped in yet —
 * we render initials. A missing photo is never an error.
 *
 * Shared by the live leaderboard (LiveRanking) and the voting ballot
 * (PollForm), so a candidate looks the same in both places.
 */
export function CandidateThumb({ label, sources }: { label: string; sources: string[] }) {
  const [index, setIndex] = useState(0);
  const src = sources[index];
  if (src) {
    return (
      <Image
        src={src}
        alt=""
        width={40}
        height={40}
        loading="lazy"
        onError={() => setIndex((i) => i + 1)}
        className="h-10 w-10 shrink-0 rounded-full bg-stone-100 object-cover ring-1 ring-stone-200 dark:bg-white/10 dark:ring-white/10"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone-200 text-xs font-bold text-stone-600 dark:bg-white/10 dark:text-warm-sand"
    >
      {candidateInitials(label)}
    </span>
  );
}
