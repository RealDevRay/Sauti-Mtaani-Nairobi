export type PosterTransferResult = { ok: true } | { ok: false; message: string };

async function fetchNationalPosterBlob(
  top: number
): Promise<{ ok: true; blob: Blob; filename: string } | { ok: false; message: string }> {
  const raw = Math.round(top) || 14;
  const safeTop = raw >= 20 ? 20 : 14;
  try {
    const res = await fetch(`/women-representatives/results/poster?top=${safeTop}`, {
      cache: "no-store",
      credentials: "same-origin",
    });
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
    return {
      ok: true,
      blob,
      filename:
        safeTop === 20 ? `sauti-women-reps-story-top-20.png` : `sauti-women-reps-story-top-14.png`,
    };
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

/** Save poster PNG to the device (1080px, WhatsApp-friendly). */
export async function downloadNationalPoster(top: number): Promise<PosterTransferResult> {
  const fetched = await fetchNationalPosterBlob(top);
  if (!fetched.ok) return fetched;
  triggerDownload(fetched.blob, fetched.filename);
  return { ok: true };
}

/**
 * Prefer attaching the PNG in the system share sheet (WhatsApp on mobile);
 * fall back to download when file share is unavailable (typical desktop).
 */
export async function shareOrDownloadNationalPoster(
  top: number,
  caption: string
): Promise<PosterTransferResult> {
  const fetched = await fetchNationalPosterBlob(top);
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