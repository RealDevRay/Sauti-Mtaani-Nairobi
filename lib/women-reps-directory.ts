import directory from "@/data/women-reps-2026.json";

export interface WomenRepEntry {
  code: string;
  county: string;
  slug: string;
  displayName: string;
  fullName: string;
  aliases: string[];
  kewopaFile: string;
  kewopaBase?: string;
  localPortrait?: string;
  parliamentPath: string;
  repId: string;
}

const ENTRIES: WomenRepEntry[] = directory.entries;

export function womenRepEntries(): WomenRepEntry[] {
  return [...ENTRIES].sort((a, b) => a.code.localeCompare(b.code));
}

export function womenRepByCountyCode(code: string): WomenRepEntry | undefined {
  return ENTRIES.find((e) => e.code === code);
}

export function womenRepBySlug(slug: string): WomenRepEntry | undefined {
  return ENTRIES.find((e) => e.slug === slug);
}

export function womenRepProfilePath(slug: string): string {
  return `/women-representatives/${slug}`;
}

export function womenRepParliamentUrl(entry: WomenRepEntry): string {
  return `https://www.parliament.go.ke${entry.parliamentPath}`;
}

export function womenRepPortraitSources(entry: WomenRepEntry): string[] {
  if (entry.localPortrait) return [entry.localPortrait];
  const base = entry.kewopaBase ?? "2022/10";
  return [`https://www.kewopa.org/wp-content/uploads/${base}/${entry.kewopaFile}`];
}

export function womenRepLocalWebpPath(entry: WomenRepEntry): string {
  return `/images/women-reps/${entry.code}-${entry.slug}.webp`;
}

/** Published portraits: local WebP only when consent is recorded (see data meta). */
export function portraitSourcesForRep(entry: WomenRepEntry): string[] {
  const local = womenRepLocalWebpPath(entry);
  if (directory.meta.portraitReuseConsent?.status === "granted") {
    // Prefer URL-safe `/images/women-reps/` paths (required for OG poster image fetch).
    if (entry.localPortrait) return [local, entry.localPortrait];
    return [local];
  }
  return [local, ...womenRepPortraitSources(entry)];
}
