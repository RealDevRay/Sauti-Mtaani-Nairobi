import Link from "next/link";

export default function Thanks({ params }: { params: { id: string } }) {
  return (
    <div className="card text-center" role="status">
      <p className="text-4xl" aria-hidden="true">✓</p>
      <h1 className="mt-2 text-2xl font-extrabold text-nairobi-deep">
        Thank you for sharing your voice.
      </h1>
      <p className="mt-2 text-sm text-muted-stone">
        Your answers were recorded. This browser is now marked as participated for
        this poll.
      </p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-center">
        <Link href={`/results/${params.id}`} className="btn-primary">
          See live results
        </Link>
        <Link href="/polls" className="btn-secondary">
          More polls
        </Link>
      </div>
    </div>
  );
}
