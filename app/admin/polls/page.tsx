import { listPolls } from "@/lib/polls";
import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Badge } from "@/components/Badge";

export const dynamic = "force-dynamic";

export default async function AdminPolls() {
  const polls = await listPolls();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Poll manager"
        action={<Link href="/admin/polls/new" className="btn-primary">New poll</Link>}
      />

      {polls.length === 0 && (
        <EmptyState
          title="No polls yet."
          body="Create your first poll — every question type is supported and new polls stay drafts until an admin publishes them."
          action={<Link href="/admin/polls/new" className="btn-primary mt-3">Create a poll</Link>}
        />
      )}

      {polls.map((p) => (
        <div key={p.id} className="card flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-bold">{p.title}</p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-stone">
              <Badge tone={p.status === "live" ? "live" : p.status === "draft" ? "draft" : "closed"}>{p.status}</Badge>
              <span>{p.questions.length} questions{p.isPerennial ? " · perennial" : ""}</span>
            </p>
          </div>
          <Link href={`/admin/polls/${p.id}`} className="btn-secondary">Edit / preview</Link>
          <Link href={`/results/${p.id}`} className="btn-secondary">Results</Link>
        </div>
      ))}

      <p className="card text-xs text-muted-stone">
        Destructive schema changes are blocked once responses exist, so published wording and
        response history can never drift apart. To fix a typo in a live poll, open it and create a
        new version — the original poll, its responses and its published results stay untouched.
      </p>
    </div>
  );
}
