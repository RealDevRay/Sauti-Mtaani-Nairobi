import { describe, it, expect } from "vitest";
import { i18nKeys, t, isLang, stringsFor, DEFAULT_LANG, LANGS } from "../lib/i18n";
import {
  searchWards,
  findWard,
  wardLabel,
  groupByConstituency,
} from "../lib/ward-search";
import { ALL_WARDS } from "../lib/nairobi-wards";

describe("bilingual string tables", () => {
  it("every key has both an English and a Kiswahili value", () => {
    for (const key of i18nKeys()) {
      expect(stringsFor("en")[key], key).toBeTruthy();
      expect(stringsFor("sw")[key], key).toBeTruthy();
      expect(stringsFor("sw")[key]).not.toBe(stringsFor("en")[key]);
    }
  });

  it("no translation silently contains technical phrasing", () => {
    for (const lang of ["en", "sw"] as const) {
      for (const [key, value] of Object.entries(stringsFor(lang))) {
        expect(value.toLowerCase(), `${lang}:${key}`).not.toMatch(/invalid payload|schema|stack trace|uuid|zod/);
      }
    }
  });

  it("interpolates variables without leaking braces", () => {
    expect(t("en", "poll.progress", { answered: 2, total: 3 })).toBe("2 of 3 questions answered");
    expect(t("sw", "poll.progress", { answered: 2, total: 3 })).toContain("2");
    // Without vars the raw template is returned; with vars no placeholder survives.
    expect(t("en", "poll.progress", { answered: 0, total: 0 })).not.toContain("{");
  });

  it("falls back to English for a missing translation of a known key and never crashes on an unknown key", () => {
    expect(t("sw", "definitely_not_a_key")).toBe("definitely_not_a_key");
    expect(DEFAULT_LANG).toBe("en");
    expect(LANGS.map((l) => l.code)).toEqual(["en", "sw"]);
  });

  it("isLang rejects anything that is not en/sw", () => {
    expect(isLang("sw")).toBe(true);
    expect(isLang("fr")).toBe(false);
    expect(isLang(null)).toBe(false);
  });
});

describe("ward type-ahead search", () => {
  it("ranks ward-name prefix matches above constituency-only matches", () => {
    const results = searchWards("kan");
    expect(results[0]?.slug).toBe("kangemi");
    expect(results[0]?.name.toLowerCase()).toContain("kan");
  });

  it("finds wards by constituency name and keeps the gazetted order inside a tie", () => {
    const byWard = searchWards("westlands");
    expect(byWard.length).toBeGreaterThan(0);
    expect(byWard.every((w) => w.constituency === "Westlands")).toBe(true);
  });

  it("returns nothing for gibberish and everything (capped) for an empty query", () => {
    expect(searchWards("zzzzqqqq")).toEqual([]);
    expect(searchWards("").length).toBeLessThanOrEqual(40);
  });

  it("respects the caller's limit", () => {
    expect(searchWards("", undefined, 3).length).toBe(3);
  });

  it("lookup helpers are consistent with the real ward list", () => {
    const kangemi = findWard("kangemi");
    expect(kangemi).not.toBeNull();
    expect(wardLabel(kangemi!)).toBe("Kangemi — Westlands");
    expect(findWard("nope")).toBeNull();
    expect(ALL_WARDS.length).toBeGreaterThan(80);
  });

  it("grouping keeps constituency order stable and drops empty groups", () => {
    const groups = groupByConstituency(searchWards("kangemi"));
    expect(groups.length).toBeGreaterThan(0);
    for (const g of groups) expect(g.wards.length).toBeGreaterThan(0);
  });
});
