import { createSupabaseServiceClient } from "@/lib/supabase-server";
import { listPolls } from "@/lib/polls";
import { PageHeader } from "@/components/PageHeader";
import { ReportsForm } from "@/components/ReportsForm";

export const dynamic = "force-dynamic";

/**
 * Reports page. The poll list (with exact staff-tier tallies) feeds the
 * selection form; generation itself happens in the API route, which re-checks
 * staff auth and audit-logs every download with the chosen selection.
 */
export default async function ReportsPage({
  searchParams,
}: {
  searchParams?: Promise<{ polls?: string }> | { polls?: string };
}) {
  const sp = searchParams ? await Promise.resolve(searchParams) : undefined;
  const initialSelected = sp?.polls
    ? sp.polls.split(",").map((s) => s.trim()).filter(Boolean)
    : undefined;
  let polls: { id: string; title: string; status: string; responses: number | null }[] = [];

  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    try {
      const [pollList, sb] = await Promise.all([
        listPolls(),
        createSupabaseServiceClient(),
      ]);
      const { data: tallyRows } = await sb.from("v_poll_accepted_counts").select("poll_id, accepted_count");
      const tally = new Map(
        ((tallyRows as { poll_id: string; accepted_count: number | string }[] | null) ?? []).map((r) => [
          r.poll_id,
          Number(r.accepted_count),
        ])
      );
      polls = pollList.map((p) => ({
        id: p.id,
        title: p.title,
        status: p.status,
        responses: tally.has(p.id) ? tally.get(p.id)! : 0,
      }));
    } catch {
      polls = [];
    }
  } else {
    // Preview without a backend: list polls with unknown counts.
    polls = (await listPolls().catch(() => [])).map((p) => ({
      id: p.id,
      title: p.title,
      status: p.status,
      responses: null,
    }));
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="Statistical report across all polls — or just the ones you pick. Includes probability scores, an AI-drafted summary and deterministic recommendations. Aggregate counts only (names, written answers and identifiers are never included); small groups under the staff threshold are hidden. Every download is audit-logged."
      />
      <ReportsForm polls={polls} initialSelected={initialSelected} />
    </div>
  );
}
