"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function NewPollPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [q1, setQ1] = useState("");
  const [q2, setQ2] = useState("");
  const [q3, setQ3] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 5) return setError("Title must be at least 5 characters.");
    setBusy(true);
    try {
      const res = await fetch("/api/admin/polls", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title, description, questions: [q1, q2, q3].filter(Boolean) }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message ?? "Could not create poll.");
        return;
      }
      router.push("/admin/polls");
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-4">
      <h1 className="text-xl font-extrabold text-nairobi-deep">Create a draft poll</h1>
      <div>
        <label htmlFor="t" className="label">Title</label>
        <input id="t" className="input" value={title} onChange={(e) => setTitle(e.target.value)} required minLength={5} maxLength={200} />
      </div>
      <div>
        <label htmlFor="d" className="label">Description</label>
        <textarea id="d" className="input min-h-[80px]" value={description} onChange={(e) => setDescription(e.target.value)} maxLength={2000} />
      </div>
      {[["Question 1", q1, setQ1], ["Question 2", q2, setQ2], ["Question 3", q3, setQ3]].map(([label, val, set]) => (
        <div key={label as string}>
          <label className="label">{label as string} (open text)</label>
          <input className="input" value={val as string} onChange={(e) => (set as (v: string) => void)(e.target.value)} maxLength={500} />
        </div>
      ))}
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? "Saving…" : "Save draft"}</button>
    </form>
  );
}
