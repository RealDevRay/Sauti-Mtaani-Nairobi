"use client";
import { useState } from "react";
import { PollPicker } from "./PollPicker";
import { Spinner } from "./Spinner";

export function ExportsForm({
  polls,
}: {
  polls: { id: string; title: string; status: string }[];
}) {
  const [pollId, setPollId] = useState(polls[0]?.id ?? "");
  const [format, setFormat] = useState<"csv" | "json">("csv");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/exports?pollId=${pollId}&format=${format}`);
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { message?: string };
        setMsg(d.message ?? "Export failed.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sauti-mtaani-${pollId}.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setMsg("Downloaded. This export was audit-logged.");
    } catch {
      setMsg("Export failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={run} className="card space-y-4">
      <PollPicker polls={polls} value={pollId} onChange={setPollId} id="export-poll" />
      <div>
        <label htmlFor="f" className="label">Format</label>
        <select id="f" className="input" value={format} onChange={(e) => setFormat(e.target.value as "csv" | "json")}>
          <option value="csv">CSV</option>
          <option value="json">JSON</option>
        </select>
      </div>
      {msg && <p role="status" className="text-sm font-semibold">{msg}</p>}
      <button className="btn-primary w-full" disabled={busy || !pollId}>
        {busy ? <Spinner label="Preparing export…" /> : "Download export"}
      </button>
    </form>
  );
}
