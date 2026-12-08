import { describe, it, expect } from "vitest";
import { rankCandidates, formatShare } from "../lib/candidate-rank";

/**
 * The leaderboard's ordering contract. This is what guarantees "whoever has
 * more votes ranks higher" survives refactors — the UI never sorts for itself.
 */
describe("rankCandidates (vote-driven leaderboard)", () => {
  const ballot = [
    { label: "Esther Passaris — ODM", votes: 0 },
    { label: "Faith Nguthu — UDA", votes: 0 },
    { label: "Millicent Omanga — DCP", votes: 0 },
    { label: "Karen Nyamu — UDA", votes: 0 },
    { label: "Tabitha Mutinda — Wiper", votes: 0 },
    { label: "Chibeka Matara — KANU", votes: 0 },
    { label: "Crystal Asige — Linda Mwananchi", votes: 0 },
  ];

  it("ranks by votes descending, re-ordered away from the ballot order", () => {
    const rows = rankCandidates([
      { label: "A", votes: 3 },
      { label: "B", votes: 17 },
      { label: "C", votes: 9 },
    ]);
    expect(rows.map((r) => r.label)).toEqual(["B", "C", "A"]);
    expect(rows.map((r) => r.votes)).toEqual([17, 9, 3]);
  });

  it("re-ranks when the tally changes (a new vote moves the order)", () => {
    // Same ballot, three snapshots: order follows the votes, never the ballot.
    const lastSurges = rankCandidates(ballot.map((b, i) => (i === 6 ? { ...b, votes: 3 } : b)));
    expect(lastSurges[0]?.label).toBe("Crystal Asige — Linda Mwananchi");

    const secondSurges = rankCandidates(ballot.map((b, i) => (i === 1 ? { ...b, votes: 5 } : b)));
    expect(secondSurges[0]?.label).toBe("Faith Nguthu — UDA");

    const mixed = rankCandidates([
      { label: "A", votes: 12 },
      { label: "B", votes: 1 },
      { label: "C", votes: 7 },
      { label: "D", votes: 0 },
      { label: "E", votes: 0 },
    ]);
    expect(mixed.map((r) => r.label)).toEqual(["A", "C", "B", "D", "E"]);
  });

  it("keeps the office ballot order for ties (all zeros before the first vote)", () => {
    const rows = rankCandidates(ballot);
    expect(rows.map((r) => r.label)).toEqual(ballot.map((b) => b.label));
    expect(rows.every((r) => r.votes === 0)).toBe(true);
  });

  it("shows an always-present percentage — 0.0% before the first vote, real shares after", () => {
    const empty = rankCandidates(ballot);
    expect(empty.every((r) => r.share === 0)).toBe(true);
    expect(formatShare(empty[0]!.share)).toBe("0.0%");

    const rows = rankCandidates([
      { label: "A", votes: 3 },
      { label: "B", votes: 1 },
    ]);
    expect(rows[0]!.share).toBe(75);
    expect(formatShare(rows[0]!.share)).toBe("75.0%");
    expect(rows[1]!.share).toBe(25);
    expect(formatShare(rows[1]!.share)).toBe("25.0%");
  });

  it("sizes bars against the leader: leader 100%, trails scaled, zeros invisible", () => {
    const rows = rankCandidates([
      { label: "A", votes: 40 },
      { label: "B", votes: 20 },
      { label: "C", votes: 1 },
      { label: "D", votes: 0 },
    ]);
    expect(rows[0]!.barPct).toBe(100);
    expect(rows[1]!.barPct).toBe(50);
    // A single trailing vote still renders a visible (floored) bar.
    expect(rows[2]!.barPct).toBe(2);
    expect(rows[3]!.barPct).toBe(0);

    // With nothing cast, no bar is drawn for anyone.
    expect(rankCandidates(ballot).every((r) => r.barPct === 0)).toBe(true);
  });

  it("shareBarPct reflects actual vote share for absolute progress bars", () => {
    const rows = rankCandidates([
      { label: "A", votes: 893 },
      { label: "B", votes: 107 },
    ]);
    expect(rows[0]!.shareBarPct).toBeCloseTo(89.3, 1);
    expect(rows[1]!.shareBarPct).toBeCloseTo(10.7, 1);
    expect(rows[0]!.shareBarPct + rows[1]!.shareBarPct).toBeCloseTo(100, 5);
    expect(rankCandidates(ballot).every((r) => r.shareBarPct === 0)).toBe(true);
  });

  it("handles an empty ballot without NaN", () => {
    expect(rankCandidates([])).toEqual([]);
  });
});
