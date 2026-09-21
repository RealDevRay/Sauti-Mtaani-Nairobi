import { createSupabaseServiceClient } from "./supabase-server";
import { logError } from "./observability";

export async function writeAudit(entry: {
  actorUserId?: string | null;
  action: string;
  entity: string;
  entityId?: string;
  details?: Record<string, unknown>;
}) {
  try {
    const sb = await createSupabaseServiceClient();
    const { error } = await sb.from("audit_log").insert({
      actor_user_id: entry.actorUserId ?? null,
      action: entry.action,
      entity: entry.entity,
      entity_id: entry.entityId ?? "",
      details: entry.details ?? {},
    });
    // Audit must never break the primary flow. Failures are surfaced as a
    // structured log line (visible in Netlify function logs) instead of being
    // silently swallowed — an invisible audit outage is an operational risk.
    if (error) {
      logError("audit.write_failed", error.message, { action: entry.action, entity: entry.entity });
    }
  } catch (err) {
    logError("audit.write_failed", err, { action: entry.action, entity: entry.entity });
  }
}

export type StaffRole = "viewer" | "editor" | "admin";

export async function getStaffRole(userId: string): Promise<StaffRole | null> {
  try {
    const sb = await createSupabaseServiceClient();
    const { data } = await sb
      .from("staff_profiles")
      .select("role")
      .eq("user_id", userId)
      .single();
    const role = (data as { role?: string } | null)?.role;
    if (role === "viewer" || role === "editor" || role === "admin") return role;
    return null;
  } catch {
    return null;
  }
}

export function roleAtLeast(role: StaffRole | null, needed: StaffRole): boolean {
  const rank: Record<StaffRole, number> = { viewer: 1, editor: 2, admin: 3 };
  if (!role) return false;
  return rank[role] >= rank[needed];
}
