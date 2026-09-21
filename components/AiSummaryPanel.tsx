"use client";
import { useState } from "react";

/**
 * Staff-only briefing-note assistant.
 *
 * Sends ONLY a poll id: the server builds the payload from already
 * small-cell-suppressed theme counts. No resident text and no identity field
 * ever reaches the model, and the returned note carries the methodology caveat.
 */
export function AiSummaryPanel({ aiEnabled = true }: { aiEnabled?: boolean }) {
  const [pollId, setPollId] = useState("");
  const [summary, setSummary] = useState<string | null>(null);
  const [methodology, setMethodology] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setStatus(null);
    setSummary(null);
    try {
      const res = await fetch("/api/admin/ai/summary", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ pollId: pollId.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setStatus((data as { message?: string }).message ?? "Could not draft a summary.");
        return;
      }
      setSummary((data as { summary: string }).summary);
      setMethodology((data as { methodology?: string }).methodology ?? null);
    } catch {
      setStatus("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={run} className="card space-y-3">
      <h2 className="font-bold text-nairobi-deep dark:text-warm-sand">Draft a briefing note (AI)</h2>
      <p className="text-xs text-muted-stone">
        {aiEnabled
          ? "Built from reviewed theme counts only — never from individual written answers, and never from respondent identity. Groups smaller than 10 stay hidden in the source data."
          : "AI assist is not enabled on this deployment, so this panel cannot run."}
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[16rem] flex-1">
          <label htmlFor="summary-poll" className="label">
            Poll ID
          </label>
          <input
            id="summary-poll"
            className="input font-mono text-xs"
            value={pollId}
            onChange={(e) => setPollId(e.target.value)}
            placeholder="11111111-1111-4111-8111-111111111111"
            disabled={!aiEnabled}
          />
        </div>
        <button type="submit" disabled={busy || !aiEnabled} className="btn-secondary !min-h-[44px] !py-2 text-sm">
          {busy ? "Drafting…" : "Draft note"}
        </button>
      </div>
      {status && (
        <p role="status" className="text-sm font-semibold">
          {status}
        </p>
      )}
      {summary && (
        <div className="rounded-lg bg-warm-sand p-3 text-sm leading-relaxed dark:bg-white/5">
          <p>{summary}</p>
          {methodology && <p className="mt-2 text-xs text-muted-stone">{methodology}</p>}
          <p className="mt-2 text-xs font-semibold text-muted-stone">
            Draft only — review before any external use. Nothing here is published automatically.
          </p>
        </div>
      )}
    </form>
  );
}
