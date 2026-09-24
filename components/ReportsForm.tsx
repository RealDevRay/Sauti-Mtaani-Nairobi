"use client";
import { useState } from "react";
import { Spinner } from "@/components/Spinner";

/**
 * Enhanced Report Generator with Combined & Selective Capabilities.
 *
 * Supports:
 * - Full Combined Omnibus Report (all active polls)
 * - Selective Targeted Report (arbitrary subsets of polls)
 * - 1-Click Sector Presets (Flagship 2027, NGAAF Portfolio, Civic Priorities)
 * - Real-time selection counters & audit-logged export
 */
export function ReportsForm({
  polls,
  initialSelected,
}: {
  polls: { id: string; title: string; status: string; responses: number | null }[];
  initialSelected?: string[];
}) {
  const [busy, setBusy] = useState<null | "pdf" | "docx">(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [picked, setPicked] = useState<Set<string>>(
    () => new Set(initialSelected && initialSelected.length > 0 ? initialSelected : [])
  );

  const selection = picked.size === 0 || picked.size === polls.length ? undefined : [...picked];
  const allSelected = picked.size === 0 || picked.size === polls.length;

  // Categorize polls for intuitive selection
  const flagshipId = "55555555-5555-4555-8555-555555555555";
  const ngaafIds = new Set([
    "33333333-3333-4333-8333-333333333333",
    "66666666-6666-4666-8666-666666666666",
    "77777777-7777-4777-8777-777777777777",
    "88888888-8888-4888-8888-888888888888",
    "99999999-9999-4999-8999-999999999999",
  ]);

  function toggle(id: string) {
    setPicked((cur) => {
      const next = new Set(cur);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectAll() {
    setPicked(new Set());
  }

  function selectPreset(type: "all" | "flagship" | "ngaaf" | "civic") {
    if (type === "all") {
      setPicked(new Set());
    } else if (type === "flagship") {
      setPicked(new Set([flagshipId]));
    } else if (type === "ngaaf") {
      setPicked(new Set(polls.filter((p) => ngaafIds.has(p.id)).map((p) => p.id)));
    } else if (type === "civic") {
      setPicked(new Set(polls.filter((p) => !ngaafIds.has(p.id) && p.id !== flagshipId).map((p) => p.id)));
    }
  }

  async function download(format: "pdf" | "docx") {
    setBusy(format);
    setMsg("Generating statistical report… compiling probability models and charts.");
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
      const date = new Date().toISOString().slice(0, 10);
      a.download = `sauti-mtaani-nairobi-report-${date}.${format === "pdf" ? "pdf" : "docx"}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setMsg(
        `✓ Downloaded successfully (${selection ? `${selection.length} poll${selection.length === 1 ? "" : "s"} selected` : "All 9 polls combined"}). Document generation audit-logged.`
      );
    } catch {
      setMsg("Report generation failed. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  const selectedCount = selection ? selection.length : polls.length;

  return (
    <div className="space-y-6">
      {/* SCOPE & PRESETS PANEL */}
      <div className="card space-y-4 border-l-4 border-l-nairobi-deep bg-warm-sand/30">
        <div>
          <h2 className="text-base font-extrabold text-nairobi-deep">Report Scope &amp; Presets</h2>
          <p className="mt-1 text-xs text-muted-stone">
            Select an executive preset or hand-pick individual polls below to generate a combined omnibus or focused report.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => selectPreset("all")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              allSelected
                ? "bg-nairobi-deep text-white"
                : "border border-stone-300 bg-white text-nairobi-deep hover:bg-stone-50"
            }`}
          >
            📑 All Polls (Combined Master)
          </button>
          <button
            type="button"
            onClick={() => selectPreset("flagship")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              picked.size === 1 && picked.has(flagshipId)
                ? "bg-office-orange text-white"
                : "border border-stone-300 bg-white text-office-orange hover:bg-orange-50"
            }`}
          >
            👑 Flagship: 2027 Survey
          </button>
          <button
            type="button"
            onClick={() => selectPreset("ngaaf")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              !allSelected && [...picked].every((id) => ngaafIds.has(id)) && picked.size > 1
                ? "bg-ngaaf-pink text-white"
                : "border border-stone-300 bg-white text-ngaaf-pink hover:bg-pink-50"
            }`}
          >
            🌸 NGAAF &amp; Social Welfare Focus
          </button>
          <button
            type="button"
            onClick={() => selectPreset("civic")}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
              !allSelected && [...picked].every((id) => !ngaafIds.has(id) && id !== flagshipId) && picked.size > 0
                ? "bg-stone-800 text-white"
                : "border border-stone-300 bg-white text-stone-700 hover:bg-stone-100"
            }`}
          >
            🏛️ Civic Priorities &amp; Governance
          </button>
        </div>

        <div className="flex items-center justify-between border-t border-stone-200 pt-3 text-xs">
          <span className="font-semibold text-nairobi-deep">
            Selected: <strong className="text-civic-orange">{selectedCount}</strong> of {polls.length} poll{polls.length === 1 ? "" : "s"} {allSelected ? "(Full Omnibus)" : "(Targeted Focus)"}
          </span>
          <button
            type="button"
            onClick={selectAll}
            className="text-xs font-semibold text-muted-stone underline hover:text-nairobi-deep"
          >
            Reset to All Polls
          </button>
        </div>
      </div>

      {/* POLL SELECTION CHECKLIST */}
      <div className="card space-y-4">
        <fieldset>
          <legend className="text-sm font-bold text-nairobi-deep">Available Surveys &amp; Audits</legend>
          <p className="mt-1 text-xs text-muted-stone">
            Ticking individual polls generates the statistical intelligence document specifically for those entries.
          </p>

          <label className="mt-3 flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border-2 border-nairobi-deep/20 bg-nairobi-deep/5 p-3 text-sm font-bold">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={selectAll}
              className="h-5 w-5 accent-civic-orange"
              aria-label="All polls"
            />
            <span className="flex-1">Select All Polls (Combined Comprehensive Document)</span>
            <span className="rounded-full bg-nairobi-deep px-2 py-0.5 text-xs font-bold text-white">
              {polls.length} Polls
            </span>
          </label>

          <div className="mt-3 space-y-2">
            {polls.map((p) => {
              const isFlagship = p.id === flagshipId;
              const isNgaaf = ngaafIds.has(p.id);
              const isChecked = picked.has(p.id);

              return (
                <label
                  key={p.id}
                  className={`flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-all ${
                    isChecked
                      ? "border-civic-orange bg-orange-50/40 dark:bg-orange-950/20"
                      : "border-stone-300 hover:border-stone-400"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => toggle(p.id)}
                    className="h-5 w-5 accent-civic-orange"
                    aria-label={p.title}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-nairobi-deep dark:text-warm-sand">{p.title}</span>
                      {isFlagship && (
                        <span className="rounded bg-office-orange/20 px-1.5 py-0.5 text-[10px] font-extrabold text-office-orange">
                          FLAGSHIP 2027
                        </span>
                      )}
                      {isNgaaf && (
                        <span className="rounded bg-ngaaf-pink/20 px-1.5 py-0.5 text-[10px] font-extrabold text-ngaaf-pink">
                          NGAAF
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-muted-stone capitalize">{p.status}</span>
                  <span className="rounded-full bg-nairobi-deep px-2.5 py-0.5 text-xs font-bold text-white">
                    {p.responses === null ? "—" : `${p.responses} vote${p.responses === 1 ? "" : "s"}`}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {/* REPORT FEATURES HIGHLIGHT */}
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-xs text-emerald-900">
          <p className="font-bold">📊 Professional Statistical Briefing Features Included:</p>
          <div className="mt-1.5 grid grid-cols-2 gap-2 text-[11px]">
            <span>✓ Distribution &amp; Ranking Bar Graphs</span>
            <span>✓ Wilson 95% Confidence Intervals (±MoE)</span>
            <span>✓ Laplace-Smoothed Probability Modeling</span>
            <span>✓ Executive Conclusion &amp; Policy Directives</span>
          </div>
        </div>

        {/* DOWNLOAD ACTION BUTTONS */}
        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            className="btn-primary flex items-center gap-2"
            disabled={busy !== null}
            onClick={() => download("pdf")}
          >
            {busy === "pdf" ? (
              <Spinner label="Rendering PDF Graphs…" />
            ) : (
              <>
                <span>Download Executive PDF</span>
                <span className="text-xs opacity-80">(Recommended)</span>
              </>
            )}
          </button>
          <button
            type="button"
            className="btn-secondary flex items-center gap-2"
            disabled={busy !== null}
            onClick={() => download("docx")}
          >
            {busy === "docx" ? <Spinner label="Generating DOCX…" /> : "Download Word (.docx)"}
          </button>
        </div>

        {msg && (
          <p role="status" className="rounded-lg bg-stone-100 p-3 text-sm font-semibold text-nairobi-deep dark:bg-stone-800 dark:text-warm-sand">
            {msg}
          </p>
        )}
      </div>
    </div>
  );
}
