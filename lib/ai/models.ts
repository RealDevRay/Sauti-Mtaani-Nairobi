/**
 * Groq model choices (see implementation.md §1.1). Kept in one place so the
 * privacy rationale stays next to the model id.
 */

/** Cheap, fast, JSON-mode classification against the fixed theme taxonomy. */
export const THEME_SUGGESTION_MODEL = "openai/gpt-oss-20b";

/** Safety/moderation model used as a pre-filter before staff ever read open text. */
export const MODERATION_MODEL = "openai/gpt-oss-safeguard-20b";

/**
 * Higher-quality prose for low-volume, staff-only briefing notes (aggregates only).
 * Note: `llama-3.3-70b-versatile` (and `llama-3.1-8b-instant` below) moved behind
 * Groq's Enterprise/"Contact Sales" tier and now 404 on standard developer keys
 * (see https://console.groq.com/docs/models) — use an `openai/gpt-oss-*` model,
 * which remains available on the free/developer tier.
 */
export const SUMMARY_MODEL = "openai/gpt-oss-120b";

/**
 * Resident-facing "Ask Sauti Mtaani" assistant. This is the highest-volume AI
 * surface in the app (any resident, not just staff, can call it), so it
 * deliberately uses Groq's smallest/fastest instant model to stay comfortably
 * inside a free-tier rate limit rather than the larger staff-only model above.
 */
export const RESIDENT_ASSIST_MODEL = "openai/gpt-oss-20b";

/** Every AI action is audited with this prefix so the daily call budget can be metered. */
export const AI_AUDIT_PREFIX = "ai_";

export const AI_ACTIONS = {
  themeSuggested: "ai_theme_suggested",
  moderationChecked: "ai_moderation_checked",
  summaryGenerated: "ai_summary_generated",
  assistAnswered: "ai_assist_answered",
  resultsExplained: "ai_results_explained",
  // Each combined report consumes from the same AI_MAX_CALLS_PER_DAY pool as
  // theme suggestions (metered by ai_ prefix in hasAiBudget) — intended, but
  // worth knowing before pulling twenty drafts and wondering why review stopped suggesting.
  combinedReportGenerated: "ai_combined_report_generated",
} as const;
