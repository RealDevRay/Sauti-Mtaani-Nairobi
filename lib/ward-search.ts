import { ALL_WARDS, getWardInfo } from "./nairobi-wards";

/**
 * Ward type-ahead search (pure, testable).
 *
 * Scrolling a native <select> with 100+ wards grouped under 17 constituencies is
 * painful on the low-end Android phones most residents use, so the registration
 * form uses a combobox backed by this ranking instead.
 */

export interface WardMatch {
  slug: string;
  name: string;
  constituency: string;
  constituencySlug: string;
}

export const DEFAULT_WARD_LIMIT = 40;

function normalize(value: string): string {
  return (value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

/**
 * Rank matches: ward name prefix, then ward name substring, then constituency
 * prefix/substring. Ties keep the gazetted order so results are stable.
 */
export function searchWards(
  query: string,
  wards: WardMatch[] = ALL_WARDS as WardMatch[],
  limit: number = DEFAULT_WARD_LIMIT
): WardMatch[] {
  const q = normalize(query);
  const capped = Math.max(1, limit);
  if (q.length === 0) return wards.slice(0, capped);

  const scored: { w: WardMatch; rank: number }[] = [];
  for (const w of wards) {
    const name = normalize(w.name);
    const constituency = normalize(w.constituency);
    let rank = -1;
    if (name.startsWith(q)) rank = 0;
    else if (name.includes(q)) rank = 1;
    else if (constituency.startsWith(q)) rank = 2;
    else if (constituency.includes(q)) rank = 3;
    if (rank >= 0) scored.push({ w, rank });
  }
  scored.sort((a, b) => a.rank - b.rank);
  return scored.slice(0, capped).map((s) => s.w);
}

/** Display label: "Kangemi — Westlands". */
export function wardLabel(w: WardMatch): string {
  return `${w.name} — ${w.constituency}`;
}

export function findWard(slug: string, wards: WardMatch[] = ALL_WARDS as WardMatch[]): WardMatch | null {
  const direct = wards.find((w) => w.slug === slug) ?? null;
  if (direct) return direct;
  // Resolves pre-correction slugs (see WARD_SLUG_ALIASES) so stored
  // registrations keep displaying instead of reading as unselected.
  const aliased = getWardInfo(slug);
  return aliased ? { slug: aliased.slug, name: aliased.name, constituency: aliased.constituency, constituencySlug: aliased.constituencySlug } : null;
}

/**
 * Group matches by constituency for an accessible listbox presentation.
 * Only constituencies that actually have matches are included.
 */
export function groupByConstituency(
  matches: WardMatch[]
): { constituency: string; wards: WardMatch[] }[] {
  const groups: { constituency: string; wards: WardMatch[] }[] = [];
  const index = new Map<string, number>();
  for (const m of matches) {
    const at = index.get(m.constituency);
    if (at === undefined) {
      index.set(m.constituency, groups.length);
      groups.push({ constituency: m.constituency, wards: [m] });
    } else {
      groups[at].wards.push(m);
    }
  }
  return groups;
}
