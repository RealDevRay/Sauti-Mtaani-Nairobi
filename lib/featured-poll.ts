import { NATIONAL_PERFORMANCE_POLL_ID } from "./national-constants";

/** Primary promoted poll across homepage, /polls order, and ticker. */
export const FEATURED_POLL_ID = NATIONAL_PERFORMANCE_POLL_ID;

export function comparePollsFeaturedFirst<T extends { id: string; created_at?: string }>(
  a: T,
  b: T
): number {
  if (a.id === FEATURED_POLL_ID && b.id !== FEATURED_POLL_ID) return -1;
  if (b.id === FEATURED_POLL_ID && a.id !== FEATURED_POLL_ID) return 1;
  if (b.created_at && a.created_at) {
    return b.created_at.localeCompare(a.created_at);
  }
  return 0;
}