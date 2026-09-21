import type { Poll } from "@/lib/polls";
import Link from "next/link";

export function PollCard({ poll }: { poll: Poll }) {
  const isNgaaf = poll.ngaaf || poll.id.startsWith("3333");
  return (
    <article className={`card ${isNgaaf ? "border-l-4 border-l-ngaaf-pink" : "border-l-4 border-l-civic-green"}`}>
      {isNgaaf && (
        <p className="mb-2 inline-block rounded-full bg-ngaaf-pink/10 px-3 py-1 text-xs font-bold text-ngaaf-pink">
          NGAAF Nairobi County
        </p>
      )}
      {poll.isPerennial && (
        <p className="mb-2 inline-block rounded-full bg-civic-green/10 px-3 py-1 text-xs font-bold text-civic-green">
          Open all year
        </p>
      )}
      <h2 className="text-lg font-bold text-nairobi-deep">{poll.title}</h2>
      <p className="mt-1 text-sm text-muted-stone">{poll.description}</p>
      <p className="mt-1 text-xs text-muted-stone">
        {poll.questions.length} questions · Status: {poll.status}
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Link href={`/polls/${poll.id}`} className="btn-primary">
          Take part
        </Link>
        <Link href={`/results/${poll.id}`} className="btn-secondary">
          Live results
        </Link>
      </div>
    </article>
  );
}
