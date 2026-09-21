"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function PollStateButtons({ pollId, status, questionCount }: { pollId: string; status: string; questionCount: number }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function setStatus(next: "live" | "closed") {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/admin/polls/${pollId}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMsg(data.message ?? "Could not update status.");
        return;
      }
      setMsg(`Poll is now ${next}.`);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card space-y-3">
      <p className="text-sm">
        Publishing a poll makes it visible to residents. Closing stops new submissions but
        keeps aggregate results. Requires at least 1 question (this poll has {questionCount}).
      </p>
      <div className="flex flex-wrap gap-3">
        <button onClick={() => setStatus("live")} disabled={busy || status === "live"} className="btn-primary">Publish (go live)</button>
        <button onClick={() => setStatus("closed")} disabled={busy || status === "closed"} className="btn-secondary">Close poll</button>
      </div>
      {msg && <p role="status" className="text-sm font-semibold">{msg}</p>}
    </div>
  );
}
