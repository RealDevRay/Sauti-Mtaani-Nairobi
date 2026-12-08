"use client";

import { useLang } from "@/lib/use-lang";

const OPTIONS = [10, 20] as const;

export function NationalRankingPosterDownload() {
  const [lang] = useLang();
  const isSw = lang === "sw";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-semibold text-text-secondary">
        {isSw ? "Pakua bango:" : "Download poster:"}
      </span>
      {OPTIONS.map((n) => (
        <a
          key={n}
          href={`/api/national/poster?top=${n}`}
          download={`sauti-women-reps-top-${n}.png`}
          className="btn-secondary inline-flex px-3 py-1.5 text-xs"
        >
          {isSw ? `Bora ${n}` : `Top ${n}`}
        </a>
      ))}
    </div>
  );
}