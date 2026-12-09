import { t, type Lang } from "./i18n";
import { nationalPosterFilename, NATIONAL_RESULTS_PATH, type NationalPosterFormat } from "./national-constants";

export async function downloadNationalPoster(lang: Lang, format: NationalPosterFormat): Promise<{ ok: true } | { ok: false; message: string }> {
  const failed = { ok: false, message: t(lang, "national.poster.downloadFailed") } as const;
  try {
    const params = new URLSearchParams({ lang, format });
    const response = await fetch(`${NATIONAL_RESULTS_PATH}/poster?${params}`, { cache: "no-store" });
    if (!response.ok || !response.headers.get("content-type")?.includes("image/png")) return failed;

    const blob = await response.blob();
    if (!blob.size) return failed;

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = nationalPosterFilename(format);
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
