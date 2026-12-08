import Link from "next/link";
import { redirect } from "next/navigation";
import { getPoll } from "@/lib/polls";
import { NATIONAL_PERFORMANCE_POLL_ID } from "@/lib/national-constants";
import { pollSlug } from "@/lib/poll-slug";

export default async function NationalPollEntryPage() {
  const poll = await getPoll(NATIONAL_PERFORMANCE_POLL_ID);
  if (!poll) {
    return (
      <div className="card">
        <p>Poll not available.</p>
        <Link href="/women-representatives">Back</Link>
      </div>
    );
  }
  const slug = pollSlug(poll.id, poll.title);
  redirect(`/polls/${slug}?registerScope=national`);
}