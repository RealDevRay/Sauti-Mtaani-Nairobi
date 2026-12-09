import { t, type Lang } from "./i18n";

export async function downloadNationalPoster(lang: Lang): Promise<{ ok: true } | { ok: false; message: string }> {
  const failed = { ok: false, message: t(lang, "national.poster.downloadFailed") } as const;
  try {
    const response = await fetch(`/women-representatives/results/poster?lang=${lang}`, { cache: "no-store" });
    if (!response.ok || !response.headers.get("content-type")?.includes("image/png")) return failed;

    const blob = await response.blob();
    if (!blob.size) return failed;

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "sauti-women-reps-rankings-poster.png";
    document.body.appendChild(anchor);
    try {
      anchor.click();
    } finally {
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30_000);
    }
    return { ok: true };
  } catch {
    return failed;
  }
}
