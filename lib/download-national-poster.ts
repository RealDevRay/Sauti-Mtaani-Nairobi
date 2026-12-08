import { POSTER_LEADER_COUNT_COMPACT } from "@/lib/og-national-poster";

export type PosterTransferResult = { ok: true } | { ok: false; message: string };

const POSTER_FILENAME = "sauti-women-reps-rankings-poster.png";

async function fetchNationalPosterBlob(): Promise<
  { ok: true; blob: Blob; filename: string } | { ok: false; message: string }
> {
  try {
    const res = await fetch(
      `/women-representatives/results/poster?top=${POSTER_LEADER_COUNT_COMPACT}`,
      { cache: "no-store", credentials: "same-origin" }
    );
    if (!res.ok) {
      const asJson = res.headers.get("content-type")?.includes("application/json");
      if (asJson) {
        const body = (await res.json().catch(() => null)) as { message?: string } | null;
        return { ok: false, message: body?.message ?? `Download failed (${res.status}).` };
      }
      return { ok: false, message: res.status === 501 ? "Backend not configured." : `Download failed (${res.status}).` };
    }
    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("image/png")) {
      return { ok: false, message: "Server did not return a PNG. Try again shortly." };
    }
    const blob = await res.blob();
    if (!blob.size) {
      return { ok: false, message: "Poster is empty — try again when rankings are live." };
    }
    return { ok: true, blob, filename: POSTER_FILENAME };
  } catch {
    return { ok: false, message: "Could not load poster. Check your connection and try again." };
  }
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export async function downloadNationalPoster(): Promise<PosterTransferResult> {
  const fetched = await fetchNationalPosterBlob();
  if (!fetched.ok) return fetched;
  triggerDownload(fetched.blob, fetched.filename);
  return { ok: true };
}

export async function shareOrDownloadNationalPoster(caption: string): Promise<PosterTransferResult> {
  const fetched = await fetchNationalPosterBlob();
  if (!fetched.ok) return fetched;

  const file = new File([fetched.blob], fetched.filename, { type: "image/png" });
  if (typeof navigator !== "undefined" && typeof navigator.canShare === "function") {
    try {
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: "Sauti Mtaani — Women Reps rankings",
          text: caption,
          files: [file],
        });
        return { ok: true };
      }
    } catch {
      /* user dismissed or share failed — download below */
    }
  }

  triggerDownload(fetched.blob, fetched.filename);
  return { ok: true };
}