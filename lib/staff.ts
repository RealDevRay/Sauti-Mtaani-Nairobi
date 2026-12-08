import { isSupabaseConfigured } from "./env";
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

function asRole(value: unknown): StaffRole | null {
  return value === "viewer" || value === "editor" || value === "admin" ? value : null;
}

export async function getStaffRole(userId: string): Promise<StaffRole | null> {
  try {
    const sb = await createSupabaseServiceClient();
    const { data } = await sb
      .from("staff_profiles")
      .select("role")
      .eq("user_id", userId)
      .single();
    return asRole((data as { role?: string } | null)?.role);
  } catch {
    return null;
  }
}

/**
 * Pure precedence rule, unit-tested: an existing profile row wins (it may carry
 * a deliberately reduced role); otherwise the email allowlist applies.
 */
export function resolveStaffRole(
  profileRole: StaffRole | null,
  allowlistedRole: StaffRole | null
): StaffRole | null {
  return profileRole ?? allowlistedRole;
}

/**
 * Email-allowlist fallback for first login. A signed-in address with no profile
 * row yet gets the allowlisted role, and the profile row is provisioned so the
 * allowlist stays a pure onboarding list rather than a second source of truth.
 * Addresses absent from both get nothing — "Not authorized", zero data access.
 */
export async function provisionStaffFromAllowlist(userId: string, email: string): Promise<StaffRole | null> {
  try {
    const sb = await createSupabaseServiceClient();
    const { data } = await sb
      .from("staff_allowlist")
      .select("role")
      .eq("email", email.trim().toLowerCase())
      .single();
    const role = asRole((data as { role?: string } | null)?.role);
    if (!role) return null;
    await sb.from("staff_profiles").upsert(
      { user_id: userId, role },
      { onConflict: "user_id" }
    );
    await sb.from("staff_allowlist").update({ user_id: userId }).eq("email", email.trim().toLowerCase());
    return role;
  } catch {
    return null;
  }
}

const SUPER_ADMINS = new Set(["rayklanderman@gmail.com"]);

/** Profile role, falling back to allowlist provisioning on first login. */
export async function getStaffRoleForUser(userId: string, email: string | null): Promise<StaffRole | null> {
  const normalizedEmail = email?.trim().toLowerCase() ?? null;
  if (normalizedEmail && SUPER_ADMINS.has(normalizedEmail)) {
    // Guarantees permanent Super Admin access and automatically reconciles database tables
    try {
      const sb = await createSupabaseServiceClient();
      await sb.from("staff_profiles").upsert(
        { user_id: userId, role: "admin" },
        { onConflict: "user_id" }
      );
      await sb.from("staff_allowlist").upsert(
        { email: normalizedEmail, role: "admin", user_id: userId },
        { onConflict: "email" }
      );
    } catch {
      /* ignore */
    }
    return "admin";
  }

  const profile = await getStaffRole(userId);
  if (profile) return profile;
  if (!normalizedEmail) return null;
  return provisionStaffFromAllowlist(userId, normalizedEmail);
}

export function roleAtLeast(role: StaffRole | null, needed: StaffRole): boolean {
  const rank: Record<StaffRole, number> = { viewer: 1, editor: 2, admin: 3 };
  if (!role) return false;
  return rank[role] >= rank[needed];
}

export type StaffGuard =
  | { ok: true; userId: string }
  | { ok: false; status: 501 | 401 | 403; message: string };

/**
 * Single shared staff guard for API routes: backend-configured → signed in →
 * role at least `needed`. Returns a discriminated result so routes map it to
 * a response in one line and no route can check `viewer` where it meant `editor`.
 */
/**
 * Default role resolver for API routes: profile row first, allowlist fallback
 * via a service-side email lookup. Callers in tests keep injecting their own.
 */
async function profileOrAllowlistRole(userId: string): Promise<StaffRole | null> {
  const profile = await getStaffRole(userId);
  if (profile) return profile;
  try {
    const sb = await createSupabaseServiceClient();
    const { data } = await sb.auth.admin.getUserById(userId);
    const email = data?.user?.email ?? null;
    if (!email) return null;
    return provisionStaffFromAllowlist(userId, email);
  } catch {
    return null;
  }
}

export async function requireStaffRole(
  needed: StaffRole,
  getUserId: () => Promise<string | null>,
  getRole: (userId: string) => Promise<StaffRole | null> = profileOrAllowlistRole
): Promise<StaffGuard> {
  if (!isSupabaseConfigured()) {
    return { ok: false, status: 501, message: "Backend not configured." };
  }
  const userId = await getUserId();
  if (!userId) return { ok: false, status: 401, message: "Unauthorized." };
  const role = await getRole(userId);
  if (!roleAtLeast(role, needed)) {
    return { ok: false, status: 403, message: "Insufficient privilege." };
  }
  return { ok: true, userId };
}
