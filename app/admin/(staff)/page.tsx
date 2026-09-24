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
  let perPoll: { id: string; title: string; status: string; count: number | null; leader: string | null }[] = [];
  try {
    const polls = await listPolls();
    pollsCount = polls.length;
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

      // Per-poll tally from the first vote: exact accepted counts for every
      // poll (never suppressed in the staff tier), so a single response is
      // already visible here and in the PDF/DOCX report.
      const { data: tallyRows } = await sb.from("v_poll_accepted_counts").select("poll_id, accepted_count");
      const tally = new Map(
        (((tallyRows as { poll_id: string; accepted_count: number | string }[] | null) ?? [])).map((r) => [
          r.poll_id,
          Number(r.accepted_count),
        ])
      );
      perPoll = polls.map((p) => ({
        id: p.id,
        title: p.title,
        status: p.status,
        count: tally.has(p.id) ? (tally.get(p.id) as number) : 0,
        leader: null,
      }));

      // Per-poll leader (choice questions only), batched in three queries for
      // ALL polls — the same facts the PDF/DOCX probability section prints.
      const pollIds = polls.map((p) => p.id);
      if (pollIds.length > 0) {
        const { data: qRows } = await sb.from("questions").select("id, poll_id").in("poll_id", pollIds);
        const qids = ((qRows as { id: string }[] | null) ?? []).map((q) => q.id);
        if (qids.length > 0) {
          const qToPoll = new Map((((qRows as { id: string; poll_id: string }[] | null) ?? [])).map((q) => [q.id, q.poll_id]));
          const { data: optRows } = await sb.from("question_options").select("id, label").in("question_id", qids);
          const optLabel = new Map((((optRows as { id: string; label: string }[] | null) ?? [])).map((o) => [o.id, o.label]));
          const { data: choiceRows } = await sb.from("v_choice_counts").select("question_id, option_id, n").in("question_id", qids);
          // Sum each option across the poll's questions (a poll usually has one
          // choice question; multi-question polls get a combined leader).
          const perPollOptions = new Map<string, Map<string, number>>();
          for (const c of (choiceRows as { question_id: string; option_id: string; n: number }[] | null) ?? []) {
            const pid = qToPoll.get(c.question_id);
            const label = optLabel.get(c.option_id);
            if (!pid || !label) continue;
            const m = perPollOptions.get(pid) ?? new Map<string, number>();
            m.set(label, (m.get(label) ?? 0) + Number(c.n));
            perPollOptions.set(pid, m);
          }
          for (const p of perPoll) {
            const m = perPollOptions.get(p.id);
            if (!m || p.count === null || p.count <= 0) continue;
            const [topLabel, topN] = [...m.entries()].sort((a, b) => b[1] - a[1])[0] ?? [];
            if (topLabel && topN > 0) {
              p.leader = `${topLabel} · ${Math.round((topN / p.count) * 100)}%`;
            }
          }
        }
      }
    } else {
      // Preview without a backend: list polls with unknown counts.
      perPoll = polls.map((p) => ({ id: p.id, title: p.title, status: p.status, count: null, leader: null }));
    }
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

      {/* STATISTICAL REPORTING & EXECUTIVE INTELLIGENCE BANNER */}
      <section className="card border-l-4 border-l-civic-orange bg-warm-sand/20">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-extrabold text-nairobi-deep dark:text-warm-sand">
              📊 Sauti Mtaani Nairobi Report Generator
            </h2>
            <p className="mt-1 text-xs text-muted-stone">
              Export professional statistical briefings with vector graphs, Wilson 95% CI, Laplace probabilities, and strategic conclusions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/reports"
              className="rounded-lg bg-nairobi-deep px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
            >
              📑 Omnibus Report (All 9 Polls)
            </Link>
            <Link
              href="/admin/reports?polls=55555555-5555-4555-8555-555555555555"
              className="rounded-lg bg-office-orange px-3 py-1.5 text-xs font-bold text-white hover:bg-orange-600"
            >
              👑 2027 Survey Report
            </Link>
            <Link
              href="/admin/reports?polls=66666666-6666-4666-8666-666666666666,77777777-7777-4777-8777-777777777777,88888888-8888-4888-8888-888888888888,99999999-9999-4999-8999-999999999999"
              className="rounded-lg bg-ngaaf-pink px-3 py-1.5 text-xs font-bold text-white hover:bg-pink-600"
            >
              🌸 NGAAF Portfolio Report
            </Link>
          </div>
        </div>
      </section>

      <section className="card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold text-nairobi-deep dark:text-warm-sand">Poll tallies — live from the first vote</h2>
            <p className="mt-0.5 text-xs text-muted-stone">
              Exact accepted responses per poll (staff tier, never suppressed). Even a single response appears here and in reports.
            </p>
          </div>
          <Link href="/admin/reports" className="text-xs font-bold text-civic-orange underline hover:text-orange-700">
            Open Report Builder →
          </Link>
        </div>

        {perPoll.length === 0 ? (
          <p className="mt-2 text-sm text-muted-stone">No polls yet.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {perPoll.map((p) => {
              const isFlagship = p.id === "55555555-5555-4555-8555-555555555555";
              const isNgaaf = [
                "33333333-3333-4333-8333-333333333333",
                "66666666-6666-4666-8666-666666666666",
                "77777777-7777-4777-8777-777777777777",
                "88888888-8888-4888-8888-888888888888",
                "99999999-9999-4999-8999-999999999999",
              ].includes(p.id);

              return (
                <li key={p.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-stone-200 p-2.5 text-sm dark:border-stone-800">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-semibold text-nairobi-deep dark:text-warm-sand">{p.title}</span>
                      {isFlagship && (
                        <span className="rounded bg-office-orange/20 px-1.5 py-0.5 text-[10px] font-extrabold text-office-orange">
                          FLAGSHIP 2027
                        </span>
                      )}
                      {isNgaaf && (
                        <span className="rounded bg-ngaaf-pink/20 px-1.5 py-0.5 text-[10px] font-extrabold text-ngaaf-pink">
                          NGAAF
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-muted-stone capitalize">{p.status}</span>
                  {p.leader && (
                    <span className="max-w-[16rem] truncate rounded-full bg-emerald-50 px-3 py-0.5 text-xs font-bold text-emerald-800 border border-emerald-200">
                      Leading: {p.leader}
                    </span>
                  )}
                  <span className="rounded-full bg-nairobi-deep px-3 py-0.5 text-xs font-bold text-white">
                    {p.count === null ? "—" : `${p.count} vote${p.count === 1 ? "" : "s"}`}
                  </span>
                  <Link href={`/results/${p.id}`} className="rounded bg-stone-100 px-2 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-200 dark:bg-stone-800 dark:text-stone-300">
                    Results
                  </Link>
                  <Link href={`/admin/reports?polls=${p.id}`} className="rounded bg-civic-orange/10 px-2 py-1 text-xs font-bold text-civic-orange hover:bg-civic-orange/20">
                    Report
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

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
