/**
 * Vote-driven ranking for the results leaderboard.
 *
 * Pure and unit-tested (tests/candidate-rank.test.ts) because the ordering is
 * the whole point of the leaderboard: whoever has more votes ranks higher, and
 * it re-ranks itself on every 30s refetch with no manual reordering anywhere.
 *
 * Contract:
 * - Ordered by votes descending, re-derived from the live tally each call.
 * - Ties keep the office-requested ballot order (explicit index tiebreak, so
 *   this holds even where `Array#sort` is not guaranteed stable).
 * - `share` is the percentage of votes actually cast — 0 until the first vote,
 *   never NaN.
 * - `barPct` is relative to the current leader (a single-vote leader is 100%),
 *   floored to an integer and raised to a 2% minimum for any candidate with at
 *   least one vote — legacy leader-relative bars only.
 * - `shareBarPct` is the true vote share (same numeric basis as `share`), for
 *   absolute progress bars in ranking cards.
 */
export interface RankedCandidate {
  label: string;
  votes: number;
  /** Share of votes cast, 0–100 (0 when no votes have been cast). */
  share: number;
  /** Bar width as a percentage of the leader, 0–100. */
  barPct: number;
  /** Bar width from actual vote share, 0–100. */
  shareBarPct: number;
}

export function rankCandidates(candidates: { label: string; votes: number }[]): RankedCandidate[] {
  const ordered = candidates
    .map((c, i) => ({ label: c.label, votes: c.votes, ballotIndex: i }))
    .sort((a, b) => b.votes - a.votes || a.ballotIndex - b.ballotIndex);

  const total = ordered.reduce((sum, c) => sum + c.votes, 0);
  const leaderVotes = ordered.length > 0 ? ordered[0].votes : 0;

  return ordered.map(({ label, votes }) => {
    const share = total > 0 ? (votes / total) * 100 : 0;
    return {
      label,
      votes,
      share,
      barPct: leaderVotes > 0 && votes > 0 ? Math.max(2, Math.floor((votes / leaderVotes) * 100)) : 0,
      shareBarPct: total > 0 ? share : 0,
    };
  });
}

/** Percentage for display, always shown ("0.0%" before the first vote). */
export function formatShare(share: number): string {
  return `${share.toFixed(1)}%`;
}