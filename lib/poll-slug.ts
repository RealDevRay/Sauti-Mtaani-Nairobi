/**
 * Shareable, human-readable poll URLs.
 *
 * `/polls/55555555-…` keeps working everywhere (all existing links, receipts
 * and consent ?next= flows are id-based), but every UI link can now use
 * `/polls/nairobi-woman-rep-2027-survey` — shareable, pronounceable, and
 * stable across renames because slugs are DERIVED from the stored UUID, never
 * from the editable title.
 *
 * Collision rule: the first (ballot-order) poll claiming a slug owns it; later
 * claimants get a `-2` suffix. Both resolvers accept the id itself, so nothing
 * breaks even if titles change how the slug renders.
 */

import { isNationalPerformancePoll, NATIONAL_RESULTS_PATH } from "./national-constants";

const ARTICLE_WORDS = new Set(["a", "an", "the", "of", "and", "or", "to", "in", "on", "for"]);

/**
 * Deterministic slug for a poll id + title: lowercase, ASCII letters/digits
 * and single hyphens, stop-words dropped, hard-capped at 64 chars.
 */
export function pollSlug(id: string, title: string): string {
  const slug = title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\x20-\x7E]/g, "") // strip accents/emoji the DB may carry
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 0 && !ARTICLE_WORDS.has(w))
    .join("-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64)
    .replace(/-+$/g, "");
  return slug.length > 0 ? slug : `poll-${id.slice(0, 8).toLowerCase()}`;
}

/**
 * Slug → poll id map for a known poll list. First claimant wins; later
 * collisions get `-2`, `-3`, … appended. Also register no aliases: the id
 * itself is accepted by the resolver, not by this map.
 */
export function slugMap(polls: { id: string; title: string }[]): Map<string, string> {
  const used = new Map<string, number>();
  const out = new Map<string, string>();
  for (const p of polls) {
    const base = pollSlug(p.id, p.title);
    const n = (used.get(base) ?? 0) + 1;
    used.set(base, n);
    out.set(n === 1 ? base : `${base}-${n}`, p.id);
  }
  return out;
}

/**
 * Return the canonical slug for a poll within a known poll list.
 * Honors collision suffixes from slugMap.
 */
export function canonicalPollSlug(poll: { id: string; title: string }, polls?: { id: string; title: string }[]): string {
  if (!polls || polls.length === 0) return pollSlug(poll.id, poll.title);
  const map = slugMap(polls);
  for (const [slug, id] of map.entries()) {
    if (id === poll.id) return slug;
  }
  return pollSlug(poll.id, poll.title);
}

/** Canonical shareable href for a poll (used by every public UI link). */
export function pollHref(poll: { id: string; title: string }, polls?: { id: string; title: string }[]): string {
  return `/polls/${canonicalPollSlug(poll, polls)}`;
}

/** Canonical shareable results href for a poll. */
export function resultsHref(poll: { id: string; title: string }, pollsOrSlug?: { id: string; title: string }[] | string): string {
  if (isNationalPerformancePoll(poll)) return NATIONAL_RESULTS_PATH;
  const slug = typeof pollsOrSlug === "string" ? pollsOrSlug : canonicalPollSlug(poll, pollsOrSlug);
  return `/results/${slug}`;
}

/**
 * Resolve a URL parameter to a poll id: the UUID itself, or a registered
 * slug. Returns null for anything else (caller decides 404 vs lookup).
 */
export function resolvePollRef(ref: string, polls: { id: string; title: string }[]): string | null {
  const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (UUID_RE.test(ref)) return ref.toLowerCase();
  return slugMap(polls).get(ref.toLowerCase()) ?? null;
}
