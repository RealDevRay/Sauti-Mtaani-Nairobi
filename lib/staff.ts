import { createSupabaseServiceClient } from "./supabase-server";

export async function writeAudit(entry: {
  actorUserId?: string | null;
  action: string;
  entity: string;
  entityId?: string;
  details?: Record<string, unknown>;
}) {
  try {
    const sb = await createSupabaseServiceClient();
    await sb.from("audit_log").insert({
      actor_user_id: entry.actorUserId ?? null,
      action: entry.action,
      entity: entry.entity,
      entity_id: entry.entityId ?? "",
      details: entry.details ?? {},
    });
  } catch {
    // Audit must never break the primary flow; failures are intentionally silent
    // here but the route should still return success. DB trigger keeps log append-only.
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
