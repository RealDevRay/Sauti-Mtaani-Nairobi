"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Poll } from "@/lib/polls";
import { uaFamilyOf, screenClassOf } from "@/lib/browser-client";
import {
  buildAnswers,
  orderedQuestions,
  pollProgress,
  requiredValidationError,
  type AnswerDraftState,
} from "@/lib/poll-form-logic";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import { LanguageToggle } from "./LanguageToggle";
import { Spinner } from "./Spinner";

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
  const [lang] = useLang();
  const [already, setAlready] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<AnswerDraftState>({ choices: {}, ratings: {}, texts: {} });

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

  const questions = useMemo(() => orderedQuestions(poll.questions), [poll.questions]);
  const progress = useMemo(() => pollProgress(questions, draft), [questions, draft]);

  const charCounts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const [k, v] of Object.entries(draft.texts)) m[k] = [...v].length;
    return m;
  }, [draft.texts]);

  function updateChoice(qid: string, updater: (cur: string[]) => string[]) {
    setDraft((d) => ({ ...d, choices: { ...d.choices, [qid]: updater(d.choices[qid] ?? []) } }));
  }

  function setRating(qid: string, value: number) {
    setDraft((d) => ({ ...d, ratings: { ...d.ratings, [qid]: value } }));
  }

  function setText(qid: string, value: string) {
    setDraft((d) => ({ ...d, texts: { ...d.texts, [qid]: value.slice(0, 600) } }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    // Client mirror of the server's required-coverage rule (server stays authoritative).
    const blocking = requiredValidationError(questions, draft);
    if (blocking) {
      setError(t(lang, "poll.requiredError", { prompt: blocking.prompt }));
      return;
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
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          pollId: poll.id,
          voterUuid,
          browserSignal: signal,
          answers: buildAnswers(questions, draft),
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
        <h1 className="text-xl font-bold text-nairobi-deep dark:text-warm-sand">
          {t(lang, "poll.alreadyTitle")}
        </h1>
        <p className="mt-2">{t(lang, "poll.alreadyBody")}</p>
        <a href={`/results/${poll.id}`} className="btn-primary mt-4">
          {t(lang, "poll.alreadyLink")}
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate={false}>
      <LanguageToggle />

      {poll.intro && (
        <div className="card border-l-4 border-l-ngaaf-pink text-sm leading-relaxed">{poll.intro}</div>
      )}

      <div className="card space-y-2" aria-labelledby="poll-progress-label">
        <p id="poll-progress-label" className="text-sm font-semibold">
          {t(lang, "poll.progressLabel")}
        </p>
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-warm-sand dark:bg-white/10"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={progress.total}
          aria-valuenow={progress.answered}
          aria-labelledby="poll-progress-label"
        >
          <div className="h-2 rounded-full bg-civic-green" style={{ width: `${progress.percent}%` }} />
        </div>
        <p aria-live="polite" className="text-sm text-muted-stone">
          {t(lang, "poll.progress", { answered: progress.answered, total: progress.total })}
          {progress.allRequiredAnswered ? ` — ${t(lang, "poll.progressComplete")}` : ""}
        </p>
        {progress.requiredTotal < progress.total && (
          <p className="text-xs text-muted-stone">{t(lang, "poll.optionalHint")}</p>
        )}
      </div>


      {questions.map((q, qi) => (
        <fieldset key={q.id} className="card">
          <legend className="font-bold text-nairobi-deep dark:text-warm-sand">
            <span className="mr-2 inline-block rounded-full bg-nairobi-deep px-2 py-0.5 text-xs text-white">
              {qi + 1}
            </span>
            {q.prompt}
            <span className="ml-2 text-xs font-normal text-muted-stone">
              {q.isRequired
                ? `(${t(lang, "common.required")})`
                : `(${t(lang, "common.optional")}) — ${t(lang, "common.optionalLong")}`}
            </span>
          </legend>

          {(q.type === "single_choice" || q.type === "multi_choice") && (
            <div
              className="mt-3 space-y-2"
              role={q.type === "single_choice" ? "radiogroup" : "group"}
              aria-label={q.prompt}
            >
              {q.options.map((o) => {
                const checked = (draft.choices[q.id] ?? []).includes(o.id);
                return (
                  <label
                    key={o.id}
                    className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-lg border p-3 text-[15px] ${
                      checked ? "border-civic-green bg-civic-green/5" : "border-stone-300"
                    }`}
                  >
                    <input
                      type={q.type === "single_choice" ? "radio" : "checkbox"}
                      name={q.id}
                      value={o.id}
                      checked={checked}
                      onChange={() => {
                        updateChoice(q.id, (cur) => {
                          if (q.type === "single_choice") return [o.id];
                          const next = cur.includes(o.id)
                            ? cur.filter((x) => x !== o.id)
                            : [...cur, o.id];
                          if (q.maxChoices && next.length > q.maxChoices) return cur;
                          // "None of these" exclusivity
                          const isNone = (id: string) =>
                            q.options.find((x) => x.id === id)?.label.toLowerCase() === "none of these";
                          if (next.some(isNone) && next.length > 1) {
                            return isNone(o.id) ? [o.id] : next.filter((x) => !isNone(x));
                          }
                          return next;
                        });
                      }}
                      className="h-5 w-5 accent-[#1F6B52]"
                    />
                    {o.label}
                  </label>
                );
              })}
              {q.maxChoices && <p className="text-xs text-muted-stone">Select up to {q.maxChoices}.</p>}
            </div>
          )}

          {q.type === "star_rating" && (
            <div
              className="mt-3 flex flex-wrap gap-3"
              role="radiogroup"
              aria-label={`${q.prompt} (1 to 5 stars)`}
            >
              {[1, 2, 3, 4, 5].map((v) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={draft.ratings[q.id] === v}
                  aria-label={`${v} star${v > 1 ? "s" : ""}`}
                  onClick={() => setRating(q.id, v)}
                  className={`min-h-[48px] min-w-[48px] rounded-lg border text-xl ${
                    draft.ratings[q.id] && v <= draft.ratings[q.id]
                      ? "border-office-orange bg-office-orange/10"
                      : "border-stone-300"
                  }`}
                >
                  ★
                </button>
              ))}
            </div>
          )}

          {q.type === "emoji_scale" && (
            <div className="mt-3 flex flex-wrap gap-3" role="radiogroup" aria-label={q.prompt}>
              {EMOJI.map((m) => (
                <button
                  key={m.v}
                  type="button"
                  role="radio"
                  aria-checked={draft.ratings[q.id] === m.v}
                  aria-label={`${m.label} (${m.v} of 5)`}
                  title={m.label}
                  onClick={() => setRating(q.id, m.v)}
                  className={`flex min-h-[64px] w-[76px] flex-col items-center justify-center gap-1 rounded-lg border p-2 ${
                    draft.ratings[q.id] === m.v
                      ? "border-civic-green bg-civic-green/10"
                      : "border-stone-300"
                  }`}
                >
                  <span aria-hidden="true" className="text-2xl leading-none">
                    {m.e}
                  </span>
                  <span className="block w-full text-center text-[10px] leading-tight text-muted-stone">
                    {m.label}
                  </span>
                </button>
              ))}
            </div>
          )}



          {q.type === "open_text" && (
            <div className="mt-3">
              <label htmlFor={`t-${q.id}`} className="sr-only">
                {q.prompt}
              </label>
              <textarea
                id={`t-${q.id}`}
                className="input min-h-[120px]"
                maxLength={600}
                value={draft.texts[q.id] ?? ""}
                onChange={(e) => setText(q.id, e.target.value)}
                placeholder="Type your answer (max 500 characters)…"
                aria-describedby={`c-${q.id}`}
              />
              <p id={`c-${q.id}`} className="mt-1 text-xs text-muted-stone">
                {charCounts[q.id] ?? 0} / 500 characters. Never include your name, phone or address.
              </p>
            </div>
          )}
        </fieldset>
      ))}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm font-semibold text-red-800"
        >
          {error}
        </div>
      )}

      <button type="submit" disabled={submitting} className="btn-primary w-full">
        {submitting ? <Spinner label={t(lang, "poll.submitting")} /> : t(lang, "poll.submit")}
      </button>
      <p className="text-center text-xs text-muted-stone">{t(lang, "poll.receiptNote")}</p>
    </form>
  );
}
