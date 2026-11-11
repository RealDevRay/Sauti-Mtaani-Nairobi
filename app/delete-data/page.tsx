"use client";
import { useState } from "react";

export default function DeleteDataPage() {
  const [reason, setReason] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Destructive action on a small phone screen: first tap arms, second tap
  // sends — prevents a mis-tap from filing an irreversible request.
  const [armed, setArmed] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!armed) {
      setArmed(true);
      return;
    }
    setBusy(true);
    try {
      const statusRes = await fetch("/api/voter/status", { credentials: "same-origin" });
      const status = (await statusRes.json()) as { phase?: string };
      if (status.phase !== "registered") {
        setError("Please complete consent and registration on this browser before requesting deletion.");
        return;
      }
      const res = await fetch("/api/deletion-requests", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      if (!res.ok) throw new Error();
      setDone(true);
    } catch {
      setError("Could not record your request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="card" role="status">
        <h1 className="text-xl font-bold text-nairobi-deep">Request received</h1>
        <p className="mt-2 text-sm">
          Your deletion request has been recorded. Authorized staff will process it and it
          will appear in the audit log. Default retention is 24 months.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card space-y-4">
      <h1 className="text-2xl font-extrabold text-nairobi-deep">Delete My Data</h1>
      <p className="text-sm leading-relaxed">
        This creates a privacy-preserving deletion request linked to this browser&apos;s
        participation record. No public voter directory is exposed. You do not need to
        provide your name.
      </p>
      <div>
        <label htmlFor="reason" className="label">Reason (optional)</label>
        <textarea id="reason" className="input min-h-[100px]" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
      </div>
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? "Sending…" : armed ? "Tap again to confirm deletion request" : "Request deletion"}
      </button>
      {armed && !busy && (
        <button type="button" onClick={() => setArmed(false)} className="btn-secondary w-full">
          Cancel
        </button>
      )}
    </form>
  );
}
