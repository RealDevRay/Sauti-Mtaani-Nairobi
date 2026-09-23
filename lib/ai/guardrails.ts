import { createSupabaseServiceClient } from "../supabase-server";
import { logError } from "../observability";
import { AI_AUDIT_PREFIX } from "./models";

/**
 * Cost/abuse guardrails for AI calls.
 *
 * - Idempotency is enforced by the `ai_suggestions` / `moderation_flags` primary
 *   keys (one row per response), so a reviewer refreshing the page cannot burn a
 *   second call for the same response.
 * - A rolling 24h ceiling (`AI_MAX_CALLS_PER_DAY`) is metered from `audit_log`,
 *   which is already append-only and service-role only — no new table needed.
 */

export function withinDailyBudget(used: number, budget: number): boolean {
  if (!Number.isFinite(used) || used < 0) return false;
  if (!Number.isFinite(budget) || budget <= 0) return false;
  return used < budget;
}

/** Count AI calls recorded in the last 24h. Returns `null` when it cannot be determined. */
export async function aiCallsInLast24h(): Promise<number | null> {
  try {
    const sb = await createSupabaseServiceClient();
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    // Combined-report generations carry their own lane: a day of pulling vital
    // briefings must never starve the review queue's theme suggestions (and the
    // report path always has a deterministic fallback, so metering it buys
    // nothing). See AI_ACTIONS.combinedReportGenerated.
    const { count, error } = await sb
      .from("audit_log")
      .select("id", { count: "exact", head: true })
      .like("action", `${AI_AUDIT_PREFIX}%`)
      .neq("action", "ai_combined_report_generated")
      .gte("created_at", since);
    if (error) return null;
    return count ?? 0;
  } catch (err) {
    logError("ai.guardrails.meter_failed", err);
    return null;
  }
}

/** Budget check that fails open when the meter is unreadable (availability over accounting). */
export async function hasAiBudget(budget: number): Promise<boolean> {
  const used = await aiCallsInLast24h();
  if (used === null) return true;
  return withinDailyBudget(used, budget);
}
