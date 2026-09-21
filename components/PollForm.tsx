"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Poll } from "@/lib/polls";
import { uaFamilyOf, screenClassOf } from "@/lib/browser-client";

const EMOJI = [
  { v: 1, e: "😞", label: "Very dissatisfied" },
  { v: 2, e: "🙁", label: "Dissatisfied" },
  { v: 3, e: "😐", label: "Neutral" },
  { v: 4, e: "🙂", label: "Satisfied" },
  { v: 5, e: "😀", label: "Very satisfied" },
];

function receiptKey(pollId: string) {
  return `smn_receipt_${pollId}`;
}

export function PollForm({ poll }: { poll: Poll }) {
  const router = useRouter();
  const [already, setAlready] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [choices, setChoices] = useState<Record<string, string[]>>({});
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [texts, setTexts] = useState<Record<string, string>>({});

  useEffect(() => {
    try {
      if (localStorage.getItem(receiptKey(poll.id))) setAlready(true);
    } catch { /* ignore */ }
    // IndexedDB mirror check (best effort)
    try {
      const req = indexedDB.open("smn", 1);
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("receipts")) return;
        const tx = db.transaction("receipts", "readonly");
        const get = tx.objectStore("receipts").get(receiptKey(poll.id));
        get.onsuccess = () => {
          if (get.result) setAlready(true);
        };
      };
    } catch { /* ignore */ }
  }, [poll.id]);

  const charCounts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const [k, v] of Object.entries(texts)) m[k] = [...v].length;
    return m;
  }, [texts]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    // Required validation (client mirrors server rules)
    for (const q of poll.questions) {
      if (!q.isRequired) continue;
      if (q.type === "single_choice" || q.type === "multi_choice") {
        if ((choices[q.id] ?? []).length === 0) {
          setError(`Please answer: ${q.prompt}`);
          return;
        }
      } else if (q.type === "star_rating" || q.type === "emoji_scale") {
        if (!ratings[q.id]) {
          setError(`Please answer: ${q.prompt}`);
          return;
        }
      }
    }
    setSubmitting(true);
    try {
      const voterUuid = localStorage.getItem("smn_voter") ?? "";
      if (!voterUuid) {
        router.push("/consent");
        return;
      }
      const signal = {
        uaFamily: uaFamilyOf(navigator.userAgent),
        screenClass: screenClassOf(window.innerWidth),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone ?? "unknown",
        language: navigator.language ?? "en",
      };
      const answers: unknown[] = [];
      for (const q of poll.questions) {
        if (q.type === "single_choice" || q.type === "multi_choice") {
          const ids = choices[q.id] ?? [];
          if (ids.length === 0 && !q.isRequired) continue;
          answers.push({ questionId: q.id, optionIds: ids });
        } else if (q.type === "star_rating" || q.type === "emoji_scale") {
          if (!ratings[q.id]) {
            if (!q.isRequired) continue;
          } else {
            answers.push({ questionId: q.id, ratingValue: ratings[q.id] });
          }
        } else {
          const t = (texts[q.id] ?? "").trim();
          if (!t && !q.isRequired) continue;
          answers.push({ questionId: q.id, textValue: t });
        }
      }
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          pollId: poll.id,
          voterUuid,
          browserSignal: signal,
          answers,
          receiptExists: Boolean(localStorage.getItem(receiptKey(poll.id))),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        if (data.code === "duplicate") {
          writeReceipt();
          setAlready(true);
          setError(null);
          return;
        }
        setError(data.message ?? "Could not save your answers. Please try again.");
        return;
      }
      // Server-confirmed success ONLY — then write receipt to localStorage + IndexedDB.
      writeReceipt();
      router.push(`/polls/${poll.id}/thanks`);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  function writeReceipt() {
    try {
      localStorage.setItem(receiptKey(poll.id), new Date().toISOString());
    } catch { /* ignore */ }
    try {
      const req = indexedDB.open("smn", 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore("receipts");
      };
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains("receipts")) return;
        const tx = db.transaction("receipts", "readwrite");
        tx.objectStore("receipts").put(new Date().toISOString(), receiptKey(poll.id));
      };
    } catch { /* ignore */ }
  }

  if (already) {
    return (
      <div className="card" role="status">
        <h1 className="text-xl font-bold text-nairobi-deep">Already participated</h1>
        <p className="mt-2">Thank you. This browser shows that you have already participated in this poll.</p>
        <a href={`/results/${poll.id}`} className="btn-primary mt-4">
          View live results
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate={false}>
      {poll.intro && (
        <div className="card border-l-4 border-l-ngaaf-pink text-sm leading-relaxed">{poll.intro}</div>
      )}
      {poll.questions
        .slice()
        .sort((a, b) => a.displayOrder - b.displayOrder)
        .map((q, qi) => (
          <fieldset key={q.id} className="card">
            <legend className="font-bold text-nairobi-deep">
              <span className="mr-2 inline-block rounded-full bg-nairobi-deep px-2 py-0.5 text-xs text-white">
                {qi + 1}
              </span>
              {q.prompt}
              {q.isRequired && <span aria-hidden="true"> *</span>}
            </legend>

            {(q.type === "single_choice" || q.type === "multi_choice") && (
              <div className="mt-3 space-y-2" role={q.type === "single_choice" ? "radiogroup" : "group"} aria-label={q.prompt}>
                {q.options.map((o) => {
                  const checked = (choices[q.id] ?? []).includes(o.id);
                  return (
                    <label
                      key={o.id}
                      className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-lg border p-3 text-[15px] ${checked ? "border-civic-green bg-civic-green/5" : "border-stone-300"}`}
                    >
                      <input
                        type={q.type === "single_choice" ? "radio" : "checkbox"}
                        name={q.id}
                        value={o.id}
                        checked={checked}
                        onChange={() => {
                          setChoices((prev) => {
                            if (q.type === "single_choice") return { ...prev, [q.id]: [o.id] };
                            const cur = prev[q.id] ?? [];
                            const next = cur.includes(o.id)
                              ? cur.filter((x) => x !== o.id)
                              : [...cur, o.id];
                            if (q.maxChoices && next.length > q.maxChoices) return prev;
                            // "None of these" exclusivity
                            const isNone = (id: string) =>
                              q.options.find((x) => x.id === id)?.label.toLowerCase() === "none of these";
                            if (next.some(isNone) && next.length > 1) {
                              return { ...prev, [q.id]: isNone(o.id) ? [o.id] : next.filter((x) => !isNone(x)) };
                            }
                            return { ...prev, [q.id]: next };
                          });
                        }}
                        className="h-5 w-5 accent-[#1F6B52]"
                        required={q.isRequired && (choices[q.id] ?? []).length === 0}
                      />
                      {o.label}
                    </label>
                  );
                })}
                {q.maxChoices && <p className="text-xs text-muted-stone">Select up to {q.maxChoices}.</p>}
              </div>
            )}

            {q.type === "star_rating" && (
              <div className="mt-3 flex gap-2" role="radiogroup" aria-label={`${q.prompt} (1 to 5 stars)`}>
                {[1, 2, 3, 4, 5].map((v) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={ratings[q.id] === v}
                    aria-label={`${v} star${v > 1 ? "s" : ""}`}
                    onClick={() => setRatings((p) => ({ ...p, [q.id]: v }))}
                    className={`min-h-[48px] min-w-[48px] rounded-lg border text-xl ${ratings[q.id] && v <= ratings[q.id] ? "border-office-orange bg-office-orange/10" : "border-stone-300"}`}
                  >
                    ★
                  </button>
                ))}
              </div>
            )}

            {q.type === "emoji_scale" && (
              <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label={q.prompt}>
                {EMOJI.map((m) => (
                  <button
                    key={m.v}
                    type="button"
                    role="radio"
                    aria-checked={ratings[q.id] === m.v}
                    aria-label={`${m.label} (${m.v} of 5)`}
                    title={m.label}
                    onClick={() => setRatings((p) => ({ ...p, [q.id]: m.v }))}
                    className={`min-h-[56px] min-w-[56px] rounded-lg border p-2 text-2xl ${ratings[q.id] === m.v ? "border-civic-green bg-civic-green/10" : "border-stone-300"}`}
                  >
                    {m.e}
                    <span className="block text-[10px] text-muted-stone">{m.label}</span>
                  </button>
                ))}
              </div>
            )}

            {q.type === "open_text" && (
              <div className="mt-3">
                <label htmlFor={`t-${q.id}`} className="sr-only">{q.prompt}</label>
                <textarea
                  id={`t-${q.id}`}
                  className="input min-h-[120px]"
                  maxLength={600}
                  value={texts[q.id] ?? ""}
                  onChange={(e) => setTexts((p) => ({ ...p, [q.id]: e.target.value.slice(0, 600) }))}
                  placeholder="Type your answer (max 500 characters)…"
                  aria-describedby={`c-${q.id}`}
                />
                <p id={`c-${q.id}`} className="mt-1 text-xs text-muted-stone">
                  {(charCounts[q.id] ?? 0)} / 500 characters. Never include your name, phone or address.
                </p>
              </div>
            )}
          </fieldset>
        ))}

      {error && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm font-semibold text-red-800">
          {error}
        </div>
      )}

      <button type="submit" disabled={submitting} className="btn-primary w-full">
        {submitting ? "Submitting…" : "Submit answers"}
      </button>
      <p className="text-center text-xs text-muted-stone">
        One submission per browser per poll. Clearing storage does not bypass duplicate detection.
      </p>
    </form>
  );
}
