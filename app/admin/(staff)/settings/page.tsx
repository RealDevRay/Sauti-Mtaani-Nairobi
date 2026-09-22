import { createSupabaseServiceClient } from "@/lib/supabase-server";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getStaffRole, roleAtLeast } from "@/lib/staff";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

async function guard() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return { preview: true };
  const sb = createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/admin/login");
  const role = await getStaffRole(user.id);
  if (!roleAtLeast(role, "admin")) redirect("/admin");
  return { preview: false };
}

export default async function SettingsPage() {
  await guard();
  let settings: { key: string; value: unknown }[] = [];
  let deletions: { id: string; created_at: string; status: string }[] = [];
  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const sb = await createSupabaseServiceClient();
      const { data: s } = await sb.from("app_settings").select("key, value").order("key");
      settings = ((s as unknown as typeof settings) ?? []);
      const { data: d } = await sb.from("deletion_requests").select("id, created_at, status").eq("status", "pending").order("created_at").limit(50);
      deletions = ((d as unknown as typeof deletions) ?? []);
    }
  } catch { /* preview */ }

  const visible = settings.length > 0 ? settings : [
    { key: "small_cell_threshold", value: 10 },
    { key: "rate_limit_max_per_hour", value: 10 },
    { key: "retention_months", value: 24 },
  ];

  return (
    <div className="space-y-6">
      <PageHeader title="Settings & deletion requests" />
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

async function processDeletion(id: string) {
  "use server";
  const { createSupabaseServiceClient: svc } = await import("@/lib/supabase-server");
  const { createSupabaseServerClient: ssc } = await import("@/lib/supabase-server");
  const sb = ssc();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return;
  const client = await svc();
  // Fetch request to find voter, then delete voter's submissions/responses + voter row.
  const { data: dr } = await client.from("deletion_requests").select("voter_id").eq("id", id).single();
  const voterId = (dr as { voter_id?: string } | null)?.voter_id;
  if (voterId) {
    const { data: subs } = await client.from("poll_submissions").select("id").eq("voter_id", voterId);
    for (const s of (subs as { id: string }[] | null) ?? []) {
      await client.from("responses").delete().eq("submission_id", s.id);
      await client.from("poll_submissions").delete().eq("id", s.id);
    }
    await client.from("voters").delete().eq("id", voterId);
  }
  await client.from("deletion_requests").update({ status: "processed", processed_at: new Date().toISOString(), processed_by: user.id }).eq("id", id);
  const { writeAudit } = await import("@/lib/staff");
  await writeAudit({ actorUserId: user.id, action: "deletion_processed", entity: "deletion_requests", entityId: id, details: {} });
  redirect("/admin/settings");
}
