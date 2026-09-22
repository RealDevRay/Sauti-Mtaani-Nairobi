import { describe, it, expect, beforeEach } from "vitest";
import { clearDraft, loadDraft, safeNextPath, saveDraft } from "../lib/flow";

function fakeStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k) as string : null),
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
  };
}

describe("safeNextPath (no open redirects)", () => {
  it("passes poll paths through", () => {
    expect(safeNextPath("/polls/11111111-1111-4111-8111-111111111111")).toBe(
      "/polls/11111111-1111-4111-8111-111111111111"
    );
  });
  it("falls back on null, empty, external and protocol-relative input", () => {
    expect(safeNextPath(null)).toBe("/polls");
    expect(safeNextPath("")).toBe("/polls");
    expect(safeNextPath("https://evil.example/polls")).toBe("/polls");
    expect(safeNextPath("//evil.example/polls")).toBe("/polls");
    expect(safeNextPath("/polls\\evil")).toBe("/polls");
    expect(safeNextPath("javascript://x")).toBe("/polls");
  });
});

describe("answer draft continuity", () => {
  beforeEach(() => {
    (globalThis as Record<string, unknown>).sessionStorage = fakeStorage();
  });
  it("round-trips a draft and isolates polls", () => {
    const draft = { choices: { q1: ["o1"] }, ratings: { q2: 4 }, texts: { q3: "more water" } };
    saveDraft("poll-a", draft);
    expect(loadDraft("poll-a")).toEqual(draft);
    expect(loadDraft("poll-b")).toBeNull();
  });
  it("clearDraft removes without touching other polls", () => {
    saveDraft("poll-a", { choices: {}, ratings: {}, texts: {} });
    saveDraft("poll-b", { choices: { q: ["o"] }, ratings: {}, texts: {} });
    clearDraft("poll-a");
    expect(loadDraft("poll-a")).toBeNull();
    expect(loadDraft("poll-b")).not.toBeNull();
  });
  it("malformed stored JSON loads as null, never throws", () => {
    (globalThis.sessionStorage as Storage).setItem("smn_draft_poll-x", "{not json");
    expect(loadDraft("poll-x")).toBeNull();
  });
});
