import { getPoll } from "@/lib/polls";
import { PollDetailView } from "@/components/PollDetailView";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function PollDetail({ params }: { params: { id: string } }) {
  const poll = await getPoll(params.id);
  if (!poll) notFound();
  return <PollDetailView poll={poll} />;
}
