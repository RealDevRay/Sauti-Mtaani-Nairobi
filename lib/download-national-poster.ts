/** Fetch rankings poster PNG and trigger a browser download (works when `<a download>` does not). */
export async function downloadNationalPoster(top: number): Promise<{ ok: true } | { ok: false; message: string }> {
  const safeTop = Math.min(20, Math.max(5, Math.round(top) || 10));
  try {
    const res = await fetch(`/api/national/poster?top=${safeTop}`, { cache: "no-store", credentials: "same-origin" });
    if (!res.ok) {
      return { ok: false, message: res.status === 501 ? "Backend not configured." : `Download failed (${res.status}).` };
    }
    const blob = await res.blob();
    if (!blob.size) {
      return { ok: false, message: "Poster is empty — try again when rankings are live." };
    }
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `sauti-women-reps-top-${safeTop}.png`;
    anchor.rel = "noopener";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    return { ok: true };
  } catch {
    return { ok: false, message: "Could not download. Check your connection and try again." };
  }
}