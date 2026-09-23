/**
 * Candidate thumbnails for the "Nairobi Woman Representative 2027 Survey"
 * ballot, keyed by the exact option label stored in the database
 * (see `RAW_SEED_POLLS`, `supabase/seed.sql` and `lib/candidate-images.ts`).
 *
 * DROP FILES HERE: public/candidates/<file>.webp — served at /candidates/<file>.webp.
 * Filenames are fixed (see public/candidates/README.md). A missing file is not
 * an error: the leaderboard falls back to an initials avatar until you add it,
 * so this feature ships before the photographs do.
 *
 * Sizing guidance for the drop-in files: square WebP, 256×256 (min 128×128),
 * cropped to a face/shoulders portrait, ideally <=60 KB. They render as a
 * 40×40 round thumbnail with `object-cover`, so a square crop always fits.
 */

const FILE_BY_LABEL: Record<string, string> = {
  "Esther Passaris — ODM": "esther-passaris-odm.webp",
  "Faith Nguthu — UDA": "faith-nguthu-uda.webp",
  "Millicent Omanga — DCP": "millicent-omanga-dcp.webp",
  "Karen Nyamu — UDA": "karen-nyamu-uda.webp",
  "Tabitha Mutinda — Wiper": "tabitha-mutinda-wiper.webp",
  "Chibeka Matara — KANU": "chibeka-matara-kanu.webp",
  "Crystal Asige — Linda Mwananchi": "crystal-asige-linda-mwananchi.webp",
};

/** Absolute public path of a candidate's thumbnail, or null when unregistered. */
export function candidateImageSrc(label: string): string | null {
  const file = FILE_BY_LABEL[label];
  return file ? `/candidates/${file}` : null;
}

/** Every label that has a registered filename — used by the drift test. */
export function candidateImageLabels(): string[] {
  return Object.keys(FILE_BY_LABEL);
}

/**
 * Initials from the name half of a label ("Esther Passaris — ODM" -> "EP").
 * Used as the fallback thumbnail when the file has not been dropped in yet.
 */
export function candidateInitials(label: string): string {
  const name = label.split("—")[0] ?? label;
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("");
  return letters.length > 0 ? letters : label.charAt(0).toUpperCase();
}