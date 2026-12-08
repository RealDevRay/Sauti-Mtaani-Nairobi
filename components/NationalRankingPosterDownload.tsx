"use client";

import { useState } from "react";
import { downloadNationalPoster } from "@/lib/download-national-poster";
import { NationalPosterDownloadButton } from "@/components/NationalPosterDownloadButton";

export function NationalRankingPosterDownload() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDownload() {
    setError(null);
    setBusy(true);
    const result = await downloadNationalPoster();
    setBusy(false);
    if (!result.ok) setError(result.message);
  }

  return <NationalPosterDownloadButton busy={busy} error={error} onClick={() => void onDownload()} />;
}