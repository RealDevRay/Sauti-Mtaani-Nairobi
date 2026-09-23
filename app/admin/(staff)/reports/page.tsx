"use client";
import { useState } from "react";
import { Spinner } from "@/components/Spinner";
import { PageHeader } from "@/components/PageHeader";

export default function ReportsPage() {
  const [busy, setBusy] = useState<"pdf" | "docx" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function download(format: "pdf" | "docx") {
    setBusy(format);
    setMsg("Generating report… this can take up to 30 seconds.");
    try {
      const res = await fetch(`/api/admin/reports/combined?format=${format}`);
      if (!res.ok) {
        const d = (await res.json().catch(() => ({}))) as { message?: string };
        setMsg(d.message ?? "Report generation failed.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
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
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      setMsg("Downloaded. This report was audit-logged.");
    } catch {
      setMsg("Report generation failed. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports"
        description="One combined report across all polls. Aggregate counts only (names, written answers and identifiers are never included); small groups under the staff threshold are hidden. The summary is AI-drafted and must be reviewed before circulation. Every download is audit-logged."
      />
      <div className="card space-y-4">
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
    </div>
  );
}
