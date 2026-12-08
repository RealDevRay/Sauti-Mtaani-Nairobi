"use client";

import { useState } from "react";
import { downloadNationalPoster } from "@/lib/download-national-poster";
import { NationalPosterFormatPicker, type PosterTopParam } from "@/components/NationalPosterFormatPicker";

/** Rankings toolbar — one control; pick format after opening. */
export function NationalRankingPosterDownload() {
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onDownload(top: PosterTopParam) {
    setError(null);
    setBusy(top);
    const result = await downloadNationalPoster(top);
    setBusy(null);
    if (!result.ok) setError(result.message);
  }

  return <NationalPosterFormatPicker busy={busy} error={error} onPick={(top) => void onDownload(top)} />;
}