import Link from "next/link";
import { createSupabaseServiceClient } from "@/lib/supabase-server";
import { listPolls } from "@/lib/polls";

export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  let stats = { submissions: 0, today: 0, flagged: 0, deletions: 0, anomalies: 0 };
  let pollsCount = 0;
  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const sb = await createSupabaseServiceClient();
      const { count: subs } = await sb.from("poll_submissions").select("id", { count: "exact", head: true });
      const { count: flagged } = await sb.from("poll_submissions").select("id", { count: "exact", head: true }).eq("resubmission_suspected", true);
      const { count: dels } = await sb.from("deletion_requests").select("id", { count: "exact", head: true }).eq("status", "pending");
      const { count: anom } = await sb.from("security_events").select("id", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString());
      const { count: today } = await sb.from("poll_submissions").select("id", { count: "exact", head: true }).gte("submitted_at", new Date(new Date().setHours(0, 0, 0, 0)).toISOString());
      stats = { submissions: subs ?? 0, today: today ?? 0, flagged: flagged ?? 0, deletions: dels ?? 0, anomalies: anom ?? 0 };
    }
    pollsCount = (await listPolls()).length;
  } catch { /* preview */ }

  const cards = [
    ["Live polls", String(pollsCount)],
    ["Responses today", String(stats.today)],
    ["Accepted submissions", String(stats.submissions)],
    ["Suspected resubmissions", String(stats.flagged)],
    ["Unusual-activity signals (24h)", String(stats.anomalies)],
    ["Pending deletion requests", String(stats.deletions)],
  ];
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold text-nairobi-deep">Staff overview</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map(([k, v]) => (
          <div key={k} className="card">
            <p className="text-sm text-muted-stone">{k}</p>
            <p className="text-3xl font-extrabold text-nairobi-deep">{v}</p>
          </div>
        ))}
      </div>
      <div className="card text-sm">
        <p className="font-bold">Privacy rules for staff</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Never display respondent names, voter IDs or digests alongside answers.</li>
          <li>Anomaly panels show aggregate signals only — never raw identifiers.</li>
          <li>Exports exclude identity and security fields and are audit-logged.</li>
        </ul>
        <Link href="/admin/polls" className="mt-3 inline-block font-semibold underline">Manage polls →</Link>
      </div>
    </div>
  );
}
