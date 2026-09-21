import { listPolls } from "@/lib/polls";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminPolls() {
  const polls = await listPolls();
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-nairobi-deep">Poll manager</h1>
        <Link href="/admin/polls/new" className="btn-primary">New poll</Link>
      </div>
      {polls.map((p) => (
        <div key={p.id} className="card flex flex-wrap items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-bold">{p.title}</p>
            <p className="text-xs text-muted-stone">{p.status} · {p.questions.length} questions{p.isPerennial ? " · perennial" : ""}</p>
          </div>
          <Link href={`/admin/polls/${p.id}`} className="btn-secondary">Edit / preview</Link>
          <Link href={`/results/${p.id}`} className="btn-secondary">Results</Link>
        </div>
      ))}
      <p className="card text-xs text-muted-stone">
        Destructive schema changes are blocked once responses exist — close the poll and
        create a new version instead.
      </p>
    </div>
  );
}
