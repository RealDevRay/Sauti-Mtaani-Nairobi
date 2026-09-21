"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

/**
 * Version-and-fork. Blocking edits on a poll that already has responses leaves
 * staff stuck with a typo in live wording, so this creates a copy as a new draft
 * instead. The original poll and its responses are never touched.
 */
export function PollVersionButton({ pollId, responseCount }: { pollId: string; responseCount: number | null }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function createVersion() {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/polls/${pollId}/version`, { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg((data as { message?: string }).message ?? "Could not create a new version.");
        return;
      }
      router.push(`/admin/polls/${(data as { id: string }).id}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card space-y-3">
      <h2 className="font-bold text-nairobi-deep">Change wording without losing responses</h2>
      {responseCount !== null && responseCount > 0 ? (
        <p className="text-sm leading-relaxed">
          Responses already exist ({responseCount}), so this poll&apos;s wording and structure are
          frozen — that keeps published results honest. Create a new version to fix wording: it
          copies the questions into a fresh draft and leaves this poll, its responses and its
          published results exactly as they are.
        </p>
      ) : (
        <p className="text-sm leading-relaxed">
          There is no in-place editing of a poll&apos;s questions, by design: changing a question
          under existing results would silently change what those results mean. Create a new
          version to reword or restructure — it copies the questions into a fresh draft.
        </p>
      )}
      <button
        type="button"
        onClick={createVersion}
        disabled={busy}
        className="btn-secondary"
        aria-describedby="version-note"
      >
        {busy ? "Creating version…" : "Create new version (draft)"}
      </button>
      <p id="version-note" className="text-xs text-muted-stone">
        Admin only. The action is recorded in the audit log.
      </p>
      {msg && (
        <p role="status" className="text-sm font-semibold text-red-700">
          {msg}
        </p>
      )}
    </div>
  );
}
