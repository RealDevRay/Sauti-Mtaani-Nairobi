import { loadReviewQueue } from "@/lib/review-queue";
import { ThemeTagEditor } from "@/components/ThemeTagEditor";
import { AiSummaryPanel } from "@/components/AiSummaryPanel";
import { isGroqConfigured } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function ReviewPage() {
  const { items, themes } = await loadReviewQueue();
  const aiEnabled = isGroqConfigured();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-nairobi-deep dark:text-warm-sand">Open-text review</h1>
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

      <AiSummaryPanel aiEnabled={aiEnabled} />

      {items.length === 0 && (
        <div className="card text-sm">
          <p className="font-semibold">Nothing to review right now.</p>
          <p className="mt-1 text-muted-stone">
            Written answers appear here as residents submit them. Most low-volume periods
            legitimately show none.
          </p>
        </div>
      )}

      {items.map((item) => (
        <ThemeTagEditor key={item.id} item={item} themes={themes} />
      ))}
    </div>
  );
}
