import Link from "next/link";
import { createSupabaseServiceClient } from "@/lib/supabase-server";
import { listPolls } from "@/lib/polls";
import { buildDailyTrend } from "@/lib/aggregates";
import { StatTrend, TrendArrow } from "@/components/StatTrend";
import { PageHeader } from "@/components/PageHeader";

export const dynamic = "force-dynamic";

export default async function AdminOverview() {
  let stats = { submissions: 0, today: 0, flagged: 0, deletions: 0, anomalies: 0 };
  let pollsCount = 0;
  let trend: { day: string; n: number }[] = [];
  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const sb = await createSupabaseServiceClient();
      const { count: subs } = await sb.from("poll_submissions").select("id", { count: "exact", head: true });
      const { count: flagged } = await sb.from("poll_submissions").select("id", { count: "exact", head: true }).eq("resubmission_suspected", true);
      const { count: dels } = await sb.from("deletion_requests").select("id", { count: "exact", head: true }).eq("status", "pending");
      const { count: anom } = await sb.from("security_events").select("id", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString());
      const { count: today } = await sb.from("poll_submissions").select("id", { count: "exact", head: true }).gte("submitted_at", new Date(new Date().setHours(0, 0, 0, 0)).toISOString());
      stats = { submissions: subs ?? 0, today: today ?? 0, flagged: flagged ?? 0, deletions: dels ?? 0, anomalies: anom ?? 0 };

      // 7-day trend for the sparse-activity trend arrow. Timestamps only.
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - 6);
      const { data: recent } = await sb
        .from("poll_submissions")
        .select("submitted_at")
        .gte("submitted_at", start.toISOString())
        .limit(5000);
      trend = buildDailyTrend((recent as { submitted_at: string }[] | null) ?? [], 7);
    }
    pollsCount = (await listPolls()).length;
  } catch { /* preview: fall through to zeroed cards */ }

  const yesterday = trend.length >= 2 ? trend[trend.length - 2].n : 0;

  const cards = [
    ["Live polls", String(pollsCount), null as string | null],
    ["Responses today", String(stats.today), null],
    ["Accepted submissions", String(stats.submissions), null],
    ["Suspected resubmissions", String(stats.flagged), null],
    ["Unusual-activity signals (24h)", String(stats.anomalies), null],
    ["Pending deletion requests", String(stats.deletions), null],
  ] as const;

  const preview = !process.env.NEXT_PUBLIC_SUPABASE_URL;
  return (
    <div className="space-y-6">
      <PageHeader title="Staff overview" />

      {stats.submissions === 0 && (
        <p className="card text-sm text-muted-stone">
          No responses yet —{" "}
          {preview
            ? "the backend is not configured, so this deployment is showing preview content."
            : "nobody has voted yet. Share the poll link to get started."}
        </p>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map(([k, v]) => (
          <div key={k} className="card">
            <p className="text-sm text-muted-stone">{k}</p>
            <p className="text-3xl font-extrabold text-nairobi-deep dark:text-warm-sand">{v}</p>
            {k === "Responses today" && trend.length > 0 && (
              <TrendArrow today={stats.today} yesterday={yesterday} />
            )}
          </div>
        ))}
      </div>

      {trend.length > 0 ? (
        <StatTrend data={trend} label="Responses per day (last 7 days)" />
      ) : (
        <p className="card text-sm text-muted-stone">
          No trend data yet. Daily activity appears here once the backend is configured and the
          first responses arrive.
        </p>
      )}

      <div className="card text-sm">
        <p className="font-bold">Privacy rules for staff</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Never display respondent names, voter IDs or digests alongside answers.</li>
          <li>Anomaly panels show aggregate signals only — never raw identifiers.</li>
          <li>Exports exclude identity and security fields and are audit-logged.</li>
          <li>AI suggestions are advisory: a theme is only assigned when a staff user confirms it.</li>
        </ul>
        <div className="mt-3 flex flex-wrap gap-4 font-semibold">
          <Link href="/admin/polls" className="underline">Manage polls →</Link>
          <Link href="/admin/review" className="underline">Review open text →</Link>
        </div>
      </div>
    </div>
  );
}
