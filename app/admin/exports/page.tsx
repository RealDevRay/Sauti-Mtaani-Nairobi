"use client";
import { useState } from "react";

export default function ExportsPage() {
  const [pollId, setPollId] = useState("11111111-1111-4111-8111-111111111111");
  const [format, setFormat] = useState<"csv" | "json">("csv");
  const [msg, setMsg] = useState<string | null>(null);

  async function run(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    const res = await fetch(`/api/admin/exports?pollId=${pollId}&format=${format}`);
    if (!res.ok) {
      const d = await res.json().catch(() => ({}));
      setMsg((d as { message?: string }).message ?? "Export failed.");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sauti-mtaani-${pollId}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg("Downloaded. This export was audit-logged.");
  }

  return (
    <form onSubmit={run} className="card space-y-4">
      <h1 className="text-2xl font-extrabold text-nairobi-deep">Exports</h1>
      <p className="text-sm text-muted-stone">
        Aggregate CSV / JSON only, via explicit DTOs with small-cell suppression. Identity
        fields (voter ID, names, digests, consent timestamps, auth data) are structurally
        excluded and asserted in tests.
      </p>
      <div>
        <label htmlFor="p" className="label">Poll ID</label>
        <input id="p" className="input font-mono text-xs" value={pollId} onChange={(e) => setPollId(e.target.value)} required />
      </div>
      <div>
        <label htmlFor="f" className="label">Format</label>
        <select id="f" className="input" value={format} onChange={(e) => setFormat(e.target.value as "csv" | "json")}>
          <option value="csv">CSV</option>
          <option value="json">JSON</option>
        </select>
      </div>
      {msg && <p role="status" className="text-sm font-semibold">{msg}</p>}
      <button className="btn-primary w-full">Download export</button>
    </form>
  );
}
