import { createSupabaseServiceClient } from "@/lib/supabase-server";
import { alertVoteCount, alertWindowMinutes } from "@/lib/env";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";

export const dynamic = "force-dynamic";

export default async function AnomaliesPage() {
  let events: { event_type: string; n: number }[] = [];
  let flagged = 0;
  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const sb = await createSupabaseServiceClient();
      const { data } = await sb.from("security_events").select("event_type").gte("created_at", new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString()).limit(2000);
      const m = new Map<string, number>();
      for (const r of (data as { event_type: string }[] | null) ?? []) m.set(r.event_type, (m.get(r.event_type) ?? 0) + 1);
      events = [...m.entries()].map(([event_type, n]) => ({ event_type, n }));
      const { count } = await sb.from("poll_submissions").select("id", { count: "exact", head: true }).eq("resubmission_suspected", true);
      flagged = count ?? 0;
    }
  } catch { /* preview */ }

  // Sane in-code defaults (mirrored in .env.local.example) so an unset value can
  // never silently disable the signal.
  let alertCount = 50;
  let alertWindow = 10;
  try {
    alertCount = alertVoteCount();
    alertWindow = alertWindowMinutes();
  } catch { /* invalid env: keep the safe defaults above */ }

  // The alert compares events inside the configured window (N events per M
  // minutes) — comparing 7-day totals against a per-minutes threshold was a
  // guaranteed false alarm at any real volume.
  let windowEvents: { event_type: string; n: number }[] = [];
  try {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      const sb = await createSupabaseServiceClient();
      const { data } = await sb
        .from("security_events")
        .select("event_type")
        .gte("created_at", new Date(Date.now() - alertWindow * 60 * 1000).toISOString())
        .limit(2000);
      const m = new Map<string, number>();
      for (const r of (data as { event_type: string }[] | null) ?? []) m.set(r.event_type, (m.get(r.event_type) ?? 0) + 1);
      windowEvents = [...m.entries()].map(([event_type, n]) => ({ event_type, n }));
    }
  } catch { /* preview */ }

  const showAlert = windowEvents.some((e) => e.n >= alertCount);

  return (
    <div className="space-y-6">
      <PageHeader title="Anomaly panel" />
      {showAlert ? (
        <p role="alert" className="card border-l-4 border-l-office-orange font-bold">
          Unusual activity detected — a signal type reached {alertCount} or more events in the last{" "}
          {alertWindow} minutes. This is a coordinated-activity signal,
          not proven fraud.
        </p>
      ) : (
        <EmptyState
          title="No unusual-activity signal."
          body={`At current thresholds (${alertCount} events / ${alertWindow} min, last 7 days). Most deployments will legitimately show zero here.`}
        />
      )}
      <div className="card">
        <p className="text-sm">Submissions with shared-network / repeat signal: <strong>{flagged}</strong></p>
        <ul className="mt-3 space-y-1 text-sm">
          {events.map((e) => (
            <li key={e.event_type}>{e.event_type}: <strong>{e.n}</strong></li>
          ))}
          {events.length === 0 && (
            <li className="text-muted-stone">
              No security events recorded in this window. Nothing needs your attention.
            </li>
          )}
        </ul>
      </div>
      <p className="card text-xs text-muted-stone">
        Aggregate signals only. Raw network identifiers and browser digests are never shown
        to staff. A signal here never removes a resident&apos;s submission and never affects any
        programme or benefit.
      </p>
    </div>
  );
}

