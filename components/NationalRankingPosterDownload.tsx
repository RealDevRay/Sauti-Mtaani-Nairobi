"use client";

import { useState } from "react";
import { downloadNationalPoster } from "@/lib/download-national-poster";
import { NationalPosterDownloadButton } from "@/components/NationalPosterDownloadButton";
import type { Lang } from "@/lib/i18n";

export function NationalRankingPosterDownload({ lang }: { lang: Lang }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onDownload() {
    setError(null);
    setBusy(true);
    const result = await downloadNationalPoster(lang);
    setBusy(false);
    if (!result.ok) setError(result.message);
  }

  return <NationalPosterDownloadButton busy={busy} error={error} onClick={() => void onDownload()} />;
}
