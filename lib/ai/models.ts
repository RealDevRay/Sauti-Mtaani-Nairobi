/**
 * Groq model choices (see implementation.md §1.1). Kept in one place so the
 * privacy rationale stays next to the model id.
 */

/** Cheap, fast, JSON-mode classification against the fixed theme taxonomy. */
export const THEME_SUGGESTION_MODEL = "openai/gpt-oss-20b";

/** Safety/moderation model used as a pre-filter before staff ever read open text. */
export const MODERATION_MODEL = "openai/gpt-oss-safeguard-20b";

/** Higher-quality prose for low-volume, staff-only briefing notes (aggregates only). */
export const SUMMARY_MODEL = "llama-3.3-70b-versatile";

/** Every AI action is audited with this prefix so the daily call budget can be metered. */
export const AI_AUDIT_PREFIX = "ai_";

export const AI_ACTIONS = {
  themeSuggested: "ai_theme_suggested",
  moderationChecked: "ai_moderation_checked",
  summaryGenerated: "ai_summary_generated",
} as const;
