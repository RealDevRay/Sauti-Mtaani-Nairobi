import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  candidateImageLabels,
  candidateImageSources,
  splitCandidateLabel,
} from "../lib/candidate-images";
import { SEED_POLLS } from "../lib/polls";

/**
 * Drift guard for candidate thumbnails.
 *
 * The mapping in lib/candidate-images.ts can silently rot in two ways:
 *   1. the .webp file is never committed / is renamed — every deploy then
 *      renders initials instead of photos and nobody notices, or
 *   2. a candidate is renamed in the ballot (or dropped from it) and the
 *      mapping keeps a stale label forever.
 *
 * This test fails the build on both, so photos can never silently disappear
 * again. Each label needs at least ONE of its registered filename variants on
 * disk — the two-variant convention (friendly name + party slug) stays legal.
 */
const PUBLIC_CANDIDATES_DIR = join(process.cwd(), "public", "candidates");

describe("candidate thumbnails (drift guard)", () => {
  it("has at least one registered .webp on disk for every candidate", () => {
    for (const label of candidateImageLabels()) {
      const files = candidateImageSources(label).map((src) => decodeURIComponent(src.replace("/candidates/", "")));
      const existing = files.filter((f) => existsSync(join(PUBLIC_CANDIDATES_DIR, f)));
      expect(existing.length, `${label}: none of [${files.join(", ")}] exist in public/candidates/`).toBeGreaterThanOrEqual(1);
    }
  });

  it("splits ballot labels into name and party subtitle", () => {
    expect(splitCandidateLabel("Esther Passaris — ODM")).toEqual({
      name: "Esther Passaris",
      subtitle: "ODM",
    });
    expect(splitCandidateLabel("Plain Name")).toEqual({ name: "Plain Name", subtitle: null });
  });

  it("maps only labels that are actual options of the 2027 ranking ballot", () => {
    const RANKING_POLL_ID = "55555555-5555-4555-8555-555555555555";
    const ballotLabels = new Set(
      SEED_POLLS.find((p) => p.id === RANKING_POLL_ID)?.questions[0].options.map((o) => o.label) ?? []
    );
    for (const label of candidateImageLabels()) {
      expect(ballotLabels.has(label), `mapping key "${label}" is not an option of the 2027 ranking poll`).toBe(true);
    }
  });
});
