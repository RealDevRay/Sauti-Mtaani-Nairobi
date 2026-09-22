import { loadReviewQueue } from "@/lib/review-queue";
import { listPolls } from "@/lib/polls";
import { ThemeTagEditor } from "@/components/ThemeTagEditor";
import { AiSummaryPanel } from "@/components/AiSummaryPanel";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { isGroqConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  const [{ items, themes }, polls] = await Promise.all([loadReviewQueue(), listPolls()]);
  const aiEnabled = isGroqConfigured();

  return (
    <div className="space-y-6">
      <PageHeader title="Open-text review" />
      <p className="card text-sm leading-relaxed">
        Reviewer sees poll, question, text, review state and theme tags only — never respondent
        identity. Do not infer political affiliation, voting intention, ethnicity, religion or other
        sensitive attributes. Only aggregate themes appear publicly. Written answers are never
        published individually.
      </p>
      {!aiEnabled && (
        <p className="card text-xs text-muted-stone">
          AI assist is not enabled on this deployment (no server-side Groq key). Everything on this
          page works fully manually — tagging, content checks and exporting are unaffected.
        </p>
      )}

      <AiSummaryPanel
        aiEnabled={aiEnabled}
        polls={polls.map((p) => ({ id: p.id, title: p.title, status: p.status }))}
      />

      {items.length === 0 && (
        <EmptyState
          title="Nothing to review right now."
          body="Written answers appear here as residents submit them. Most low-volume periods legitimately show none."
        />
      )}

      {items.map((item) => (
        <ThemeTagEditor key={item.id} item={item} themes={themes} />
      ))}
    </div>
  );
}
