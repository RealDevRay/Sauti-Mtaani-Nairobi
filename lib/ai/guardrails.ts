import { createSupabaseServiceClient } from "../supabase-server";
import { logError } from "../observability";
import { AI_AUDIT_PREFIX } from "./models";

/**
 * Cost/abuse guardrails for AI calls.
 *
 * - Idempotency is enforced by the `ai_suggestions` / `moderation_flags` primary
 *   keys (one row per response), so a reviewer refreshing the page cannot burn a
 *   second call for the same response.
 * - A rolling 24h ceiling (`AI_MAX_CALLS_PER_DAY`) is metered from `audit_log`
 *   plus in-flight holds in `ai_budget_holds` (migration 012).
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

/** Legacy read-only check — staff paths may fail open when the meter is unreadable. */
export async function hasAiBudget(budget: number): Promise<boolean> {
  const used = await aiCallsInLast24h();
  if (used === null) return true;
  return withinDailyBudget(used, budget);
}

export type AiBudgetReserveResult =
  | { ok: true; holdId: string }
  | { ok: false; reason: "exhausted" | "unavailable"; retryAfter?: number };

type RpcAiReserve = { allowed?: boolean; hold_id?: string | null; retry_after?: number | null };

/** Atomically reserve one AI call slot before a paid provider request. */
export async function reserveAiBudget(budget: number, failClosed: boolean): Promise<AiBudgetReserveResult> {
  try {
    const sb = await createSupabaseServiceClient();
    const { data, error } = await sb.rpc("reserve_ai_budget", { p_max: budget });
    if (error) {
      logError("ai.guardrails.reserve_failed", error);
      return failClosed ? { ok: false, reason: "unavailable" } : { ok: true, holdId: "" };
    }
    let row: unknown = data;
    if (typeof row === "string") {
      try {
        row = JSON.parse(row) as unknown;
      } catch {
        return failClosed ? { ok: false, reason: "unavailable" } : { ok: true, holdId: "" };
      }
    }
    const parsed = (row ?? {}) as RpcAiReserve;
    if (parsed.allowed === true && parsed.hold_id) {
      return { ok: true, holdId: parsed.hold_id };
    }
    const retry = Number(parsed.retry_after);
    return {
      ok: false,
      reason: "exhausted",
      retryAfter: Number.isFinite(retry) && retry > 0 ? Math.ceil(retry) : 300,
    };
  } catch (err) {
    logError("ai.guardrails.reserve_unavailable", err);
    return failClosed ? { ok: false, reason: "unavailable" } : { ok: true, holdId: "" };
  }
}

/** Release a hold when the provider call will not run or failed before audit logging. */
export async function releaseAiBudgetHold(holdId: string | null | undefined): Promise<void> {
  if (!holdId) return;
  try {
    const sb = await createSupabaseServiceClient();
    const { error } = await sb.rpc("release_ai_budget_hold", { p_hold_id: holdId });
    if (error) logError("ai.guardrails.release_failed", error);
  } catch (err) {
    logError("ai.guardrails.release_unavailable", err);
  }
}
