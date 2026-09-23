import type { AnswerDraftState } from "./poll-form-logic";

/**
 * Resident voting-flow continuity: consent → register → back to the same poll
 * with answers intact, then a visible done state.
 *
 * `next` is a plain path carried through ?next= so registration returns the
 * resident to the poll they started. It is validated strictly — an open
 * redirect would let a crafted link bounce residents to a lookalike page.
 */

/** Allow only same-origin absolute paths ("/polls/…"). Anything else → fallback. */
export function safeNextPath(raw: string | null, fallback = "/polls"): string {
  if (!raw) return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) return fallback;
  if (raw.includes("://")) return fallback;
  return raw;
}

function draftKey(pollId: string): string {
  return `smn_draft_${pollId}`;
}

/** Persist in-progress answers before leaving for consent/registration. */
export function saveDraft(pollId: string, draft: AnswerDraftState): void {
  try {
    sessionStorage.setItem(draftKey(pollId), JSON.stringify(draft));
  } catch { /* storage unavailable — resident re-answers, flow still works */ }
}

/** Restore answers saved by saveDraft. Returns null when none exist. */
export function loadDraft(pollId: string): AnswerDraftState | null {
  try {
    const raw = sessionStorage.getItem(draftKey(pollId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AnswerDraftState>;
    if (!parsed || typeof parsed !== "object") return null;
    const out: AnswerDraftState = {
      choices: parsed.choices && typeof parsed.choices === "object" ? parsed.choices : {},
      ratings: parsed.ratings && typeof parsed.ratings === "object" ? parsed.ratings : {},
      texts: parsed.texts && typeof parsed.texts === "object" ? parsed.texts : {},
    };
    // Only attach when the stored draft has it, so round-trips preserve shape.
    if (parsed.others && typeof parsed.others === "object") out.others = parsed.others;
    return out;
  } catch {
    return null;
  }
}

/** Discard the saved draft after a server-confirmed submission. */
export function clearDraft(pollId: string): void {
  try {
    sessionStorage.removeItem(draftKey(pollId));
  } catch { /* ignore */ }
}
