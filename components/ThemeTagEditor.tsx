"use client";
import { useState } from "react";
import { moderationLabel, type ModerationCategory } from "@/lib/ai/moderation";
import type { ThemeSuggestion } from "@/lib/ai/theme-suggestion";

export interface ReviewTheme {
  id: string;
  slug: string;
  displayName: string;
}

export interface ReviewItem {
  id: string;
  text: string;
  pollTitle: string;
  questionPrompt: string;
  assignedThemeIds: string[];
  suggestions: (ThemeSuggestion & { cached: boolean })[];
  moderation: {
    flagged: boolean;
    categories: ModerationCategory[];
    source: string;
    reviewed: boolean;
  } | null;
}

/**
 * Open-text review card (replaces the previous inline <script> tag).
 *
 * AI behaviour is strictly staff-in-the-loop: a suggestion only ever fills the
 * local selection state. The assignment row is written by POST /api/admin/themes
 * when — and only when — a staff user clicks "Save tags", so `assigned_by` is
 * always a real staff user and the audit trail stays intact.
 */
export function ThemeTagEditor({ item, themes }: { item: ReviewItem; themes: ReviewTheme[] }) {
  const [selected, setSelected] = useState<string[]>(item.assignedThemeIds);
  const [chips, setChips] = useState(item.suggestions);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [moderation, setModeration] = useState(item.moderation);

  function toggle(themeId: string) {
    setSelected((cur) => (cur.includes(themeId) ? cur.filter((x) => x !== themeId) : [...cur, themeId]));
    setStatus("Unsaved changes — press “Save tags”.");
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/themes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ responseId: item.id, themeIds: selected }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError((data as { message?: string }).message ?? "Could not save the tags.");
        return;
      }
      setStatus("Saved ✓");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function askAi() {
    setBusy(true);
    setError(null);
    setStatus("Asking AI for suggestions…");
    try {
      const res = await fetch(`/api/admin/themes/suggest?responseId=${item.id}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setChips([]);
        setStatus((data as { message?: string }).message ?? "AI assist is unavailable — tag manually.");
        return;
      }
      setChips(
        ((data as { suggestions: ThemeSuggestion[] }).suggestions ?? []).map((s) => ({ ...s, cached: true }))
      );
      setStatus("Suggestions are advisory — accept, then save.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function runModeration() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/moderation", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ responseId: item.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setStatus((data as { message?: string }).message ?? "Could not run the check.");
        return;
      }
      const verdict = (data as {
        verdict: { flagged: boolean; categories: ModerationCategory[]; source: string };
      }).verdict;
      setModeration({
        flagged: verdict.flagged,
        categories: verdict.categories,
        source: verdict.source,
        reviewed: false,
      });
      setStatus(verdict.flagged ? "Check complete — see the advisory flag." : "Check complete — no signal found.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function reviewFlag(decision: "dismissed" | "actioned") {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/moderation", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ responseId: item.id, decision }),
      });
      if (!res.ok) {
        setError("Could not record your decision.");
        return;
      }
      setModeration((m) => (m ? { ...m, reviewed: true } : m));
      setStatus(decision === "dismissed" ? "Flag dismissed — no action needed." : "Flag marked for action.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card space-y-3">
      <p className="text-xs text-muted-stone">
        {item.pollTitle} — {item.questionPrompt}
      </p>
      <blockquote className="rounded bg-warm-sand p-3 text-sm dark:bg-white/5">{item.text}</blockquote>

      {moderation?.flagged && (
        <p
          className={`rounded-lg border p-3 text-xs font-semibold ${
            moderation.reviewed
              ? "border-stone-300 text-muted-stone"
              : "border-office-orange text-charcoal dark:text-warm-sand"
          }`}
        >
          <span aria-hidden="true">⚠ </span>
          Advisory flag: {moderationLabel(moderation.categories)} (
          {moderation.source === "heuristic" ? "automatic screen" : "screen + AI"})
          {moderation.reviewed ? " — reviewed" : ""}
          <span className="block font-normal text-muted-stone">
            This never changes what residents can see. It only tells you to read this response with
            care before tagging it.
          </span>
        </p>
      )}

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-muted-stone">Suggested:</span>
          {chips.map((c) => (
            <span
              key={c.slug}
              className="inline-flex items-center gap-2 rounded-full border border-civic-green px-3 py-1 text-xs"
            >
              {c.displayName} ({Math.round(c.confidence * 100)}%)
              <button
                type="button"
                className="font-bold underline"
                onClick={() => {
                  const match = themes.find((theme) => theme.slug === c.slug);
                  if (match && !selected.includes(match.id)) setSelected((cur) => [...cur, match.id]);
                  setStatus("Suggestion added — press “Save tags” to confirm.");
                }}
              >
                Accept
              </button>
              <button
                type="button"
                className="underline"
                onClick={() => setChips((cur) => cur.filter((x) => x.slug !== c.slug))}
              >
                Reject
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {themes.map((theme) => (
          <label
            key={theme.id}
            className="flex items-center gap-2 rounded-full border px-3 py-1 text-xs"
          >
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#1F6B52]"
              checked={selected.includes(theme.id)}
              onChange={() => toggle(theme.id)}
            />
            {theme.displayName}
          </label>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={save} disabled={busy} className="btn-primary !min-h-[44px] !py-2 text-sm">
          Save tags
        </button>
        <button type="button" onClick={askAi} disabled={busy} className="btn-secondary !min-h-[44px] !py-2 text-sm">
          Suggest themes (AI)
        </button>
        <button
          type="button"
          onClick={runModeration}
          disabled={busy}
          className="btn-secondary !min-h-[44px] !py-2 text-sm"
        >
          Run content check
        </button>
        {moderation?.flagged && !moderation.reviewed && (
          <>
            <button
              type="button"
              onClick={() => reviewFlag("dismissed")}
              disabled={busy}
              className="btn-secondary !min-h-[44px] !py-2 text-sm"
            >
              Dismiss flag
            </button>
            <button
              type="button"
              onClick={() => reviewFlag("actioned")}
              disabled={busy}
              className="btn-secondary !min-h-[44px] !py-2 text-sm"
            >
              Mark for action
            </button>
          </>
        )}
      </div>

      {status && (
        <p role="status" className="text-sm font-semibold">
          {status}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
      <p className="text-xs text-muted-stone">
        Reviewer sees poll, question, text, review state and theme tags only — never respondent
        identity. Do not infer political affiliation, voting intention, ethnicity or religion. AI
        suggestions are advisory: nothing is tagged until you save, and only aggregate themes appear
        publicly.
      </p>
    </div>
  );
}

