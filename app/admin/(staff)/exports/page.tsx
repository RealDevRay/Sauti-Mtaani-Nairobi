import { listPolls } from "@/lib/polls";
import { PageHeader } from "@/components/PageHeader";
import { ExportsForm } from "@/components/ExportsForm";

export const dynamic = "force-dynamic";

export default async function ExportsPage() {
  const polls = await listPolls();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Exports"
        description="Aggregate CSV / JSON only, via explicit DTOs with small-cell suppression. Identity fields (voter ID, names, digests, consent timestamps, auth data) are structurally excluded and asserted in tests."
      />
      <ExportsForm polls={polls.map((p) => ({ id: p.id, title: p.title, status: p.status }))} />
    </div>
  );
}
