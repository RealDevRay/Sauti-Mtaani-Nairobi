import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { corePollRows, SEED_POLLS } from "../lib/polls";
import { candidateImageSrc, candidateImageSources, candidateInitials, candidateImageLabels } from "../lib/candidate-images";
import { t } from "../lib/i18n";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const RANKING_POLL_ID = "55555555-5555-4555-8555-555555555555";

/**
 * Guards the self-healing core-poll bootstrap in lib/polls.ts.
 *
 * The failure these prevent is the one that actually reached production: the
 * 2027 ranking poll existed in the app's own content but not in the database,
 * so /polls rendered four polls and the flagship was invisible (and, had it
 * been injected display-only, unvotable — submitPollAtomic rejects a poll with
 * no row). Every assertion here maps to a way provisioning can silently fail.
 */
describe("core poll provisioning rows", () => {
  const { polls, questions, options } = corePollRows();

  it("includes every poll the app ships with, including the 2027 ranking poll", () => {
    expect(polls.length).toBe(SEED_POLLS.length);
    const ids = polls.map((p) => p.id);
    expect(ids).toContain(RANKING_POLL_ID);
    expect(ids).toContain("11111111-1111-4111-8111-111111111111");
    expect(ids).toContain("22222222-2222-4222-8222-222222222222");
    expect(ids).toContain("33333333-3333-4333-8333-333333333333");
    expect(ids).toContain("44444444-4444-4444-8444-444444444444");
    // Every poll is live, so every one of them must be votable after provisioning.
    expect(polls.every((p) => p.status === "live")).toBe(true);
  });

  it("uses valid UUIDs — an ill-formed id would fail the whole upsert", () => {
    for (const p of polls) expect(p.id, p.title).toMatch(UUID_RE);
    for (const q of questions) expect(q.id, q.prompt).toMatch(UUID_RE);
    for (const o of options) expect(o.id, o.label).toMatch(UUID_RE);
  });

  it("never writes is_ngaaf, so provisioning works on a pre-migration-006 schema", () => {
    for (const p of polls) {
      expect(Object.keys(p)).not.toContain("is_ngaaf");
    }
    // NGAAF detection therefore still resolves via the 3333 id prefix.
    expect((polls.find((p) => p.id.startsWith("3333")) ?? null) !== null).toBe(true);
  });

  it("respects the FK order and unique constraints the upsert relies on", () => {
    const pollIds = new Set(polls.map((p) => p.id));
    const questionIds = new Set(questions.map((q) => q.id));
    for (const q of questions) expect(pollIds.has(q.poll_id), q.id).toBe(true);
    for (const o of options) expect(questionIds.has(o.question_id), o.id).toBe(true);

    // unique(poll_id, display_order) / unique(question_id, display_order): a
    // duplicate would make `ignoreDuplicates` discard a row without any error,
    // shipping a poll with missing questions or options.
    for (const pollId of pollIds) {
      const orders = questions.filter((q) => q.poll_id === pollId).map((q) => q.display_order);
      expect(new Set(orders).size, `poll ${pollId} question order`).toBe(orders.length);
    }
    for (const questionId of questionIds) {
      const orders = options.filter((o) => o.question_id === questionId).map((o) => o.display_order);
      expect(new Set(orders).size, `question ${questionId} option order`).toBe(orders.length);
    }
  });

  it("provisions the 2027 ranking poll as one required single-choice question", () => {
    const poll = SEED_POLLS.find((p) => p.id === RANKING_POLL_ID);
    expect(poll?.status).toBe("live");
    expect(poll?.questions).toHaveLength(1);
    expect(poll?.questions[0].type).toBe("single_choice");
    expect(poll?.questions[0].isRequired).toBe(true);
    expect(poll?.questions[0].options).toHaveLength(7);
    // Office-requested ballot order: Passaris, Nguthu, Omanga, Nyamu, Mutinda,
    // Matara, Asige.
    expect(poll?.questions[0].options.map((o) => o.label)).toEqual([
      "Esther Passaris — ODM",
      "Faith Nguthu — UDA",
      "Millicent Omanga — DCP",
      "Karen Nyamu — UDA",
      "Tabitha Mutinda — Wiper",
      "Chibeka Matara — KANU",
      "Crystal Asige — Linda Mwananchi",
    ]);
    // display_order must be a dense 0..n sequence or renders show gaps.
    expect(poll?.questions[0].options.map((o) => o.displayOrder)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("keeps each candidate's UUID pinned to its label across reorders", () => {
    // response_choices holds option_id as a foreign key: if a reorder ever
    // renumbered ids, existing votes would silently count for the wrong
    // candidate. This is the invariant migration 008 also preserves.
    const poll = SEED_POLLS.find((p) => p.id === RANKING_POLL_ID);
    const byLabel = new Map(poll?.questions[0].options.map((o) => [o.label, o.id]));
    expect(byLabel.get("Esther Passaris — ODM")).toBe("e0000000-0000-4000-8000-000000001001");
    expect(byLabel.get("Chibeka Matara — KANU")).toBe("e0000000-0000-4000-8000-000000001002");
    expect(byLabel.get("Faith Nguthu — UDA")).toBe("e0000000-0000-4000-8000-000000001003");
    expect(byLabel.get("Millicent Omanga — DCP")).toBe("e0000000-0000-4000-8000-000000001004");
    expect(byLabel.get("Crystal Asige — Linda Mwananchi")).toBe("e0000000-0000-4000-8000-000000001005");
    expect(byLabel.get("Karen Nyamu — UDA")).toBe("e0000000-0000-4000-8000-000000001006");
    expect(byLabel.get("Tabitha Mutinda — Wiper")).toBe("e0000000-0000-4000-8000-000000001007");
  });

  it("registers a drop-in thumbnail slot for every candidate", () => {
    const poll = SEED_POLLS.find((p) => p.id === RANKING_POLL_ID);
    const labels = poll?.questions[0].options.map((o) => o.label) ?? [];
    for (const label of labels) {
      const sources = candidateImageSources(label);
      expect(sources.length, label).toBeGreaterThanOrEqual(1);
      // URL-safe (the office's filenames contain spaces, so they are encoded).
      for (const src of sources) {
        expect(src, label).toMatch(/^\/candidates\/.+\.webp$/);
        expect(src, label).not.toContain(" ");
      }
      expect(candidateImageSrc(label), label).toBe(sources[0]);
    }
    expect(candidateImageLabels()).toHaveLength(labels.length);
    // Initials come from the name half only ("Esther Passaris — ODM" -> EP).
    expect(candidateInitials("Esther Passaris — ODM")).toBe("EP");
    expect(candidateInitials("Tabitha Mutinda — Wiper")).toBe("TM");
  });

  it("renders '1 question' (singular) for the single-question ballot", () => {
    expect(t("en", "pollcard.questionsStatusOne", { n: 1, status: "live" })).toBe("1 question · Status: live");
    expect(t("sw", "pollcard.questionsStatusOne", { n: 1, status: "inaendelea" })).toBe("Swali 1 · Hali: inaendelea");
    expect(t("en", "pollcard.questionsStatus", { n: 3, status: "live" })).toBe("3 questions · Status: live");
    expect(t("en", "pollcard.questionsStatusOne", { n: 1, status: "live" })).not.toContain("questions");
  });

  it("leads the polls list with the national performance poll (featured-first)", () => {
    expect(SEED_POLLS[0]?.id).toBe("a1111111-1111-4111-8111-111111111101");
  });

  it("cannot drift from supabase/seed.sql — every id exists in the SQL seed too", () => {
    const sql = readFileSync("supabase/seed.sql", "utf8");
    for (const p of polls) expect(sql, `poll ${p.id}`).toContain(p.id);
    for (const q of questions) expect(sql, `question ${q.id}`).toContain(q.id);
    for (const o of options) expect(sql, `option ${o.id}`).toContain(o.id);
  });
});
