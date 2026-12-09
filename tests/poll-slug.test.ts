import { describe, it, expect } from "vitest";
import { pollSlug, slugMap, resolvePollRef, pollHref, canonicalPollSlug, resultsHref } from "../lib/poll-slug";

/**
 * Shareable poll URLs: slugs are derived (id + title), collision-safe, and
 * every resolver still accepts the raw UUID so existing links never break.
 */
describe("pollSlug", () => {
  it("lowercases, hyphenates and drops stop-words", () => {
    expect(pollSlug("55555555-5555-4555-8555-555555555555", "Nairobi Woman Representative 2027 Survey")).toBe(
      "nairobi-woman-representative-2027-survey"
    );
    expect(pollSlug("x", "What should Nairobi prioritise?")).toBe("what-should-nairobi-prioritise");
    expect(pollSlug("x", "NGAAF programmes & funds: what do you know, what do you need?")).toBe(
      "ngaaf-programmes-funds-what-do-you-know-what-do-you-need"
    );
  });

  it("is deterministic and capped at 64 chars", () => {
    const long = "This is an extremely long poll title that goes on and on and should be truncated safely";
    const s = pollSlug("x", long);
    expect(s.length).toBeLessThanOrEqual(64);
    expect(s).toBe(pollSlug("x", long));
    expect(s.endsWith("-")).toBe(false);
  });

  it("never returns an empty slug (falls back to the id prefix)", () => {
    expect(pollSlug("ABCDEF00-0000-0000-0000-000000000000", "??? & ??")).toBe("poll-abcdef00");
  });
});

describe("slugMap + resolvePollRef", () => {
  const polls = [
    { id: "11111111-1111-4111-8111-111111111111", title: "Satisfaction check" },
    { id: "55555555-5555-4555-8555-555555555555", title: "Nairobi Woman Representative 2027 Survey" },
  ];

  it("resolves a slug to its poll id", () => {
    expect(resolvePollRef("nairobi-woman-representative-2027-survey", polls)).toBe(
      "55555555-5555-4555-8555-555555555555"
    );
  });

  it("passes a raw UUID through unchanged (case-insensitive)", () => {
    expect(resolvePollRef("55555555-5555-4555-8555-555555555555", polls)).toBe("55555555-5555-4555-8555-555555555555");
    expect(resolvePollRef("55555555-5555-4555-8555-555555555555".toUpperCase(), polls)).toBe(
      "55555555-5555-4555-8555-555555555555"
    );
  });

  it("returns null for unknown refs (caller decides 404)", () => {
    expect(resolvePollRef("not-a-poll", polls)).toBeNull();
    expect(resolvePollRef("99999999-9999-4999-8999-999999999999", polls)).toBe(
      "99999999-9999-4999-8999-999999999999"
    ); // well-formed UUID passes through; the DB decides existence
  });

  it("suffixes colliding slugs instead of silently shadowing", () => {
    const dupes = [
      { id: "11111111-1111-4111-8111-111111111111", title: "Survey" },
      { id: "22222222-2222-4222-8222-222222222222", title: "Survey" },
    ];
    const map = slugMap(dupes);
    expect(map.get("survey")).toBe("11111111-1111-4111-8111-111111111111");
    expect(map.get("survey-2")).toBe("22222222-2222-4222-8222-222222222222");
    expect(resolvePollRef("survey-2", dupes)).toBe("22222222-2222-4222-8222-222222222222");
  });

  it("canonicalPollSlug returns the deduplicated slug", () => {
    const dupes = [
      { id: "11111111-1111-4111-8111-111111111111", title: "Survey" },
      { id: "22222222-2222-4222-8222-222222222222", title: "Survey" },
    ];
    expect(canonicalPollSlug(dupes[0], dupes)).toBe("survey");
    expect(canonicalPollSlug(dupes[1], dupes)).toBe("survey-2");
    expect(resultsHref(dupes[1], "survey-2")).toBe("/results/survey-2");
  });

  it("pollHref and resultsHref use the slug, not the id", () => {
    const poll = { id: "55555555-5555-4555-8555-555555555555", title: "Nairobi Woman Representative 2027 Survey" };
    expect(pollHref(poll)).toBe("/polls/nairobi-woman-representative-2027-survey");
    expect(resultsHref(poll)).toBe("/results/nairobi-woman-representative-2027-survey");
  });

  it("national performance poll links to county rankings, not option breakdown", () => {
    const poll = {
      id: "a1111111-1111-4111-8111-111111111101",
      title: "Women Representatives Performance Rankings 2026",
    };
    expect(resultsHref(poll)).toBe("/women-representatives/results");
  });
});
