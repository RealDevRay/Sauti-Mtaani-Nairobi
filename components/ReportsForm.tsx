"use client";
import { useState } from "react";
import { Spinner } from "@/components/Spinner";

/**
 * Report generator with poll selection.
 *
 * No selection (or "all polls" ticked) -> the full combined report, as before.
 * Ticking individual polls -> ?polls=<uuid>,<uuid> and the report covers only
 * those. Every download stays audit-logged server-side with the selection.
 */
export function ReportsForm({
  polls,
}: {
  polls: { id: string; title: string; status: string; responses: number | null }[];
}) {
  const [busy, setBusy] = useState<null | "pdf" | "docx">(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const selection = picked.size === 0 || picked.size === polls.length ? undefined : [...picked];
  const allSelected = picked.size === 0 || picked.size === polls.length;

  function toggle(id: string) {
    setPicked((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setPicked(allSelected ? new Set() : new Set(polls.map((p) => p.id)));
  }

  async function download(format: "pdf" | "docx") {
    setBusy(format);
    setMsg("Generating report… this can take up to 30 seconds.");
    try {
      const params = new URLSearchParams({ format });
      if (selection) params.set("polls", selection.join(","));
      const res = await fetch(`/api/admin/reports/combined?${params.toString()}`);
      if (!res.ok) {
        let errorText = "Report generation failed.";
        try {
          const text = await res.text();
          try {
            const json = JSON.parse(text) as { message?: string };
            if (json.message) errorText = json.message;
          } catch {
            if (text && text.length < 200) errorText = text;
          }
        } catch { /* ignore */ }
        setMsg(errorText);
        return;
      }
      const rawBlob = await res.blob();
      const fileBlob = new Blob([rawBlob], {
        type: format === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });
      const url = URL.createObjectURL(fileBlob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sauti-mtaani-nairobi-report.${format === "pdf" ? "pdf" : "docx"}`;
      // Appended to the DOM: a detached anchor's click() is ignored by
      // Firefox/Safari, which is why PDFs "didn't work" for some staff.
      document.body.appendChild(a);
      a.click();
      a.remove();
      // Revoked on a delay: revoking synchronously can cancel the download
      // in Chrome before the stream starts.
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setMsg(
        `Downloaded (${selection ? `${selection.length} poll${selection.length === 1 ? "" : "s"} selected` : "all polls"}). This report was audit-logged.`
      );
    } catch {
      setMsg("Report generation failed. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="card space-y-4">
      <fieldset>
        <legend className="text-sm font-bold">Polls to include</legend>
        <p className="mt-1 text-xs text-muted-stone">
          Leave everything unticked (or tick the header) for the full combined report; tick
          individual polls to generate a report for just those.
        </p>
        <label className="mt-3 flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-stone-300 p-3 text-sm font-bold">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={toggleAll}
            className="h-5 w-5 accent-[#EA580C]"
            aria-label="All polls"
          />
          All polls ({polls.length})
        </label>
        <div className="mt-2 space-y-2">
          {polls.map((p) => (
            <label
              key={p.id}
              className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-stone-300 p-3 text-sm"
            >
              <input
                type="checkbox"
                checked={picked.has(p.id)}
                onChange={() => toggle(p.id)}
                className="h-5 w-5 accent-[#EA580C]"
                aria-label={p.title}
              />
              <span className="min-w-0 flex-1 font-semibold">{p.title}</span>
              <span className="text-xs text-muted-stone">{p.status}</span>
              <span className="rounded-full bg-nairobi-deep px-2 py-0.5 text-xs font-bold text-white">
                {p.responses === null ? "—" : `${p.responses} vote${p.responses === 1 ? "" : "s"}`}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-3">
        <button className="btn-primary" disabled={busy !== null} onClick={() => download("pdf")}>
          {busy === "pdf" ? <Spinner label="Generating PDF…" /> : "Download PDF"}
        </button>
        <button className="btn-primary" disabled={busy !== null} onClick={() => download("docx")}>
          {busy === "docx" ? <Spinner label="Generating DOCX…" /> : "Download DOCX"}
        </button>
      </div>
      {msg && (
        <p role="status" className="text-sm font-semibold">
          {msg}
        </p>
      )}
    </div>
  );
}
