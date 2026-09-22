import Link from "next/link";
import { notFound } from "next/navigation";
import { getPoll } from "@/lib/polls";
import { ThanksView } from "@/components/ThanksView";

export const dynamic = "force-dynamic";

export default async function Thanks({ params }: { params: { id: string } }) {
  const poll = await getPoll(params.id);
  if (!poll) notFound();
  return <ThanksView pollId={poll.id} />;
}
