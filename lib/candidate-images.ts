/**
 * Candidate thumbnails for the "Nairobi Woman Representative 2027 Survey"
 * ballot, keyed by the exact option label stored in the database.
 *
 * DROP FILES HERE: public/candidates/*.webp — served at /candidates/<file>.webp.
 * Two filename conventions are accepted per candidate, tried in order, so the
 * images render whichever way you name them:
 *   1. friendly name            — "Esther Passaris.webp"   (files as dropped)
 *   2. slug including the party  — "esther-passaris-odm.webp"
 * A missing file is never an error: LiveRanking walks this list on `onError`
 * and falls back to an initials avatar, so the ranking ships before the photos do.
 *
 * Images: square WebP — the office set is 320×320 (anywhere from 128 to 512 is
 * fine), rendered as a 40×40 round thumbnail with `object-cover`, ≤60 KB each.
 */

const FILES_BY_LABEL: Record<string, string[]> = {
  "Esther Passaris — ODM": ["Esther Passaris.webp", "esther-passaris-odm.webp"],
  "Faith Nguthu — UDA": ["Faith Nguthu.webp", "faith-nguthu-uda.webp"],
  "Millicent Omanga — DCP": ["Millicent Omanga.webp", "millicent-omanga-dcp.webp"],
  "Karen Nyamu — UDA": ["Karen Nyamu.webp", "karen-nyamu-uda.webp"],
  "Tabitha Mutinda — Wiper": ["Tabitha Mutinda.webp", "tabitha-mutinda-wiper.webp"],
  "Chibeka Matara — KANU": ["Chibeka Matara.webp", "chibeka-matara-kanu.webp"],
  "Crystal Asige — Linda Mwananchi": ["Crystal Asige.webp", "crystal-asige-linda-mwananchi.webp"],
};

/** URLs to try in order (percent-encoded — the friendly names contain spaces). */
export function candidateImageSources(label: string): string[] {
  const files = FILES_BY_LABEL[label];
  return files ? files.map((f) => `/candidates/${encodeURI(f)}`) : [];
}

/** First URL to try, or null when this label has no registered file. */
export function candidateImageSrc(label: string): string | null {
  return candidateImageSources(label)[0] ?? null;
}

/** Every label with a registered filename — used by the drift test. */
export function candidateImageLabels(): string[] {
  return Object.keys(FILES_BY_LABEL);
}

/**
 * Initials from the name half of a label ("Esther Passaris — ODM" -> "EP").
 * Used as the fallback thumbnail when no file has been dropped in yet.
 */
/** Split ballot label into display name and party/subtitle (" — " separator). */
export function splitCandidateLabel(label: string): { name: string; subtitle: string | null } {
  const idx = label.indexOf("—");
  if (idx === -1) return { name: label.trim(), subtitle: null };
  const name = label.slice(0, idx).trim();
  const subtitle = label.slice(idx + 1).trim();
  return { name: name || label.trim(), subtitle: subtitle || null };
}

export function candidateInitials(label: string): string {
  const name = label.split("—")[0] ?? label;
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("");
  return letters.length > 0 ? letters : label.charAt(0).toUpperCase();
}