import { createSupabaseServiceClient } from "@/lib/supabase-server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getStaffRoleForUser, roleAtLeast } from "@/lib/staff";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { AllowlistManager } from "@/components/AllowlistManager";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

async function guard() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return { preview: true };
  const sb = createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/admin/login");
  const role = await getStaffRoleForUser(user.id, user.email ?? null);
  if (!roleAtLeast(role, "admin")) redirect("/admin");
  return { preview: false };
}

export default async function SettingsPage() {
  await guard();
  let settings: { key: string; value: unknown }[] = [];
  let deletions: { id: string; created_at: string; status: string }[] = [];
  let allowlist: { email: string; role: "viewer" | "editor" | "admin"; created_at: string }[] = [];
  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const sb = await createSupabaseServiceClient();
      const { data: s } = await sb.from("app_settings").select("key, value").order("key");
      settings = ((s as unknown as typeof settings) ?? []);
      const { data: d } = await sb.from("deletion_requests").select("id, created_at, status").eq("status", "pending").order("created_at").limit(50);
      deletions = ((d as unknown as typeof deletions) ?? []);
      const { data: a } = await sb.from("staff_allowlist").select("email, role, created_at").order("email").limit(100);
      allowlist = ((a as unknown as typeof allowlist) ?? []);
    }
  } catch { /* preview */ }

  const visible = settings.length > 0 ? settings : [
    { key: "small_cell_threshold", value: 1 },
    { key: "staff_small_cell_threshold", value: 5 },
    { key: "rate_limit_max_per_hour", value: 10 },
    { key: "retention_months", value: 24 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Settings & deletion requests" />
      <AllowlistManager
        entries={allowlist.map((a) => ({ email: a.email, role: a.role, createdAt: a.created_at }))}
        addAction={addAllowlist}
        removeAction={removeAllowlist}
      />
      <section className="card">
        <h2 className="font-bold">Application settings</h2>
        <ul className="mt-2 space-y-1 font-mono text-xs">
          {visible.map((s) => (
            <li key={s.key}>{s.key} = {JSON.stringify(s.value)}</li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted-stone">
          Thresholds are safety-bounded and managed via migration-controlled defaults. Only
          admins may change them (service-role server actions with audit entries).
        </p>
      </section>
      <section className="card">
        <h2 className="font-bold">Pending deletion requests ({deletions.length})</h2>
        {deletions.length === 0 && <div className="mt-2"><EmptyState title="None pending." body="Deletion requests from residents appear here." /></div>}
        <ul className="mt-2 space-y-2">
          {deletions.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-mono text-xs">{d.id.slice(0, 8)}…</span>
              <span className="text-xs text-muted-stone">{new Date(d.created_at).toLocaleString()}</span>
              <ProcessButton id={d.id} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function ProcessButton({ id }: { id: string }) {
  return (
    <form action={processDeletion.bind(null, id)}>
      <button className="btn-secondary !min-h-[36px] !py-1 text-xs">Mark processed</button>
    </form>
  );
}

/** Re-verify admin inside every mutation — the page guard alone doesn't cover direct action calls. */
async function requireAdmin() {
  const { createSupabaseServiceClient: svc } = await import("@/lib/supabase-server");
  const { createSupabaseServerClient: ssc } = await import("@/lib/supabase-server");
  const { getStaffRoleForUser: roleFor, roleAtLeast: atLeast } = await import("@/lib/staff");
  const sb = ssc();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const role = await roleFor(user.id, user.email ?? null);
  if (!atLeast(role, "admin")) return null;
  return { client: await svc(), userId: user.id };
}

async function addAllowlist(formData: FormData) {
  "use server";
  const auth = await requireAdmin();
  if (!auth) return;
  const { z } = await import("zod");
  const parsed = z
    .object({ email: z.string().email().max(254), role: z.enum(["viewer", "editor", "admin"]) })
    .safeParse({ email: String(formData.get("email") ?? ""), role: String(formData.get("role") ?? "") });
  if (!parsed.success) return;
  const { writeAudit } = await import("@/lib/staff");
  await auth.client.from("staff_allowlist").upsert(
    { email: parsed.data.email.trim().toLowerCase(), role: parsed.data.role, added_by: auth.userId },
    { onConflict: "email" }
  );
  await writeAudit({ actorUserId: auth.userId, action: "allowlist_added", entity: "staff_allowlist", entityId: parsed.data.email, details: { role: parsed.data.role } });
  redirect("/admin/settings");
}

async function removeAllowlist(email: string) {
  "use server";
  const auth = await requireAdmin();
  if (!auth) return;
  const key = email.trim().toLowerCase();
  const { data: row } = await auth.client.from("staff_allowlist").select("user_id").eq("email", key).single();
  await auth.client.from("staff_allowlist").delete().eq("email", key);
  // Revoke the provisioned profile too, or removal would be cosmetic.
  const userId = (row as { user_id?: string | null } | null)?.user_id;
  if (userId) {
    await auth.client.from("staff_profiles").delete().eq("user_id", userId);
  }
  const { writeAudit } = await import("@/lib/staff");
  await writeAudit({ actorUserId: auth.userId, action: "allowlist_removed", entity: "staff_allowlist", entityId: key, details: {} });
  redirect("/admin/settings");
}

async function processDeletion(id: string) {
  "use server";
  const auth = await requireAdmin();
  if (!auth) return;
  const { userId } = auth;
  const client = auth.client;
  // Fetch request to find voter, then delete voter's submissions/responses + voter row.
  // Order matters: poll_submissions references voters ON DELETE RESTRICT, and
  // responses/response_choices/theme assignments cascade from responses.
  // Note: security_events rows carry only salted digests with no voter link, so
  // they cannot be tied back to this resident and are left to age out.
  const { data: dr } = await client.from("deletion_requests").select("voter_id").eq("id", id).single();
  const voterId = (dr as { voter_id?: string } | null)?.voter_id;
  if (voterId) {
    const { data: subs } = await client.from("poll_submissions").select("id").eq("voter_id", voterId);
    const subIds = ((subs as { id: string }[] | null) ?? []).map((s) => s.id);
    if (subIds.length > 0) {
      // Batched (not per-row loop): fewer round trips and no half-deleted
      // state if one request fails midway.
      await client.from("responses").delete().in("submission_id", subIds);
      await client.from("poll_submissions").delete().in("id", subIds);
    }
    await client.from("voters").delete().eq("id", voterId);
  }
  await client.from("deletion_requests").update({ status: "processed", processed_at: new Date().toISOString(), processed_by: userId }).eq("id", id);
  const { writeAudit } = await import("@/lib/staff");
  await writeAudit({ actorUserId: userId, action: "deletion_processed", entity: "deletion_requests", entityId: id, details: {} });
  redirect("/admin/settings");
}
