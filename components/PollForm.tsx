"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Poll } from "@/lib/polls";
import { pollSlug } from "@/lib/poll-slug";
import { optionLabel, pollIntro, questionPrompt } from "@/lib/poll-lang";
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
import { candidateImageSources } from "@/lib/candidate-images";
import { LanguageToggle } from "./LanguageToggle";
import { CandidateThumb } from "./CandidateThumb";
import { Spinner } from "./Spinner";
import { clearDraft, loadDraft, saveDraft } from "@/lib/flow";

const EMOJI = [
  { v: 1, e: "😞", key: "poll.emojiVeryDissatisfied" },
  { v: 2, e: "🙁", key: "poll.emojiDissatisfied" },
  { v: 3, e: "😐", key: "poll.emojiNeutral" },
  { v: 4, e: "🙂", key: "poll.emojiSatisfied" },
  { v: 5, e: "😀", key: "poll.emojiVerySatisfied" },
] as const;

function receiptKey(pollId: string) {
  return `smn_receipt_${pollId}`;
}

export interface RemainingPollSummary {
  id: string;
  slug: string;
  title: string;
  titleSw?: string;
}

export function PollForm({
  poll,
  canonicalSlug,
  remainingPolls = [],
  hasReceipt = false,
}: {
  poll: Poll;
  canonicalSlug?: string;
  remainingPolls?: RemainingPollSummary[];
  hasReceipt?: boolean;
}) {
  const router = useRouter();
  const [lang] = useLang();
  const slugRef = canonicalSlug ?? pollSlug(poll.id, poll.title);
  const [already, setAlready] = useState(hasReceipt);
  const [duplicateBlocked, setDuplicateBlocked] = useState(false);
  const [nextPoll, setNextPoll] = useState<RemainingPollSummary | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  const [draft, setDraft] = useState<AnswerDraftState>({ choices: {}, ratings: {}, texts: {}, others: {} });
  const errorRef = useRef<HTMLDivElement | null>(null);

  // Validation failures surface above the submit button — move focus there so
  // residents on long forms (and screen readers) actually encounter the message.
  useEffect(() => {
    if (error) errorRef.current?.focus();
  }, [error]);

  useEffect(() => {
    // Answers saved before the consent/registration detour are restored, so the
    // resident never re-answers the same poll.
    const saved = loadDraft(poll.id);
    if (saved && (Object.keys(saved.choices).length > 0 || Object.keys(saved.ratings).length > 0 || Object.keys(saved.texts).length > 0 || Object.keys(saved.others ?? {}).length > 0)) {
      setDraft(saved);
      setRestored(true);
    }
    try {
      if (hasReceipt === false) {
        localStorage.removeItem(receiptKey(poll.id));
        setAlready(false);
      } else if (localStorage.getItem(receiptKey(poll.id))) {
        setAlready(true);
      }
      const next = remainingPolls.find((p) => !localStorage.getItem(receiptKey(p.id))) ?? null;
      setNextPoll(next);
    } catch {
      setNextPoll(remainingPolls[0] ?? null);
    }
    // IndexedDB mirror check (best effort)
    if (hasReceipt !== false) {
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
    }
  }, [poll.id, hasReceipt, remainingPolls]);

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
    // Server caps open text at 500 chars (lib/validation.ts) — the input must
    // match or residents can type 501+ chars then fail on submit.
    setDraft((d) => ({ ...d, texts: { ...d.texts, [qid]: value.slice(0, 500) } }));
  }

  function setOther(qid: string, value: string) {
    setDraft((d) => ({ ...d, others: { ...(d.others ?? {}), [qid]: value.slice(0, 200) } }));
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
        // No identifier yet: keep the answers and continue to consent, then
        // registration, then straight back here (via ?next=).
        saveDraft(poll.id, draft);
        router.push(`/consent?next=${encodeURIComponent(`/polls/${slugRef}`)}`);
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
          setDuplicateBlocked(true);
          writeReceipt();
          setAlready(true);
          setError(null);
          return;
        }
        if (data.code === "unregistered") {
          // Identifier unknown to the server (e.g. fresh browser, cleared data):
          // same detour as above — answers kept, back here afterwards.
          saveDraft(poll.id, draft);
          router.push(`/consent?next=${encodeURIComponent(`/polls/${slugRef}`)}`);
          return;
        }
        setError(data.message ?? t(lang, "poll.saveError"));
        return;
      }
      // Server-confirmed success ONLY — then write receipt to localStorage + IndexedDB.
      writeReceipt();
      clearDraft(poll.id);
      router.push(`/polls/${slugRef}/thanks`);
    } catch {
      setError(t(lang, "poll.networkError"));
    } finally {
      setSubmitting(false);
    }
  }

  function writeReceipt() {
    try {
      localStorage.setItem(receiptKey(poll.id), new Date().toISOString());
    } catch { /* ignore */ }
    try {
      document.cookie = `${receiptKey(poll.id)}=1; path=/; max-age=31536000; SameSite=Lax`;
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
      <div className="card space-y-4" role="status">
        {duplicateBlocked && (
          <div className="rounded-lg border-l-4 border-l-amber-500 bg-amber-50 p-4 text-left text-sm dark:bg-amber-950/40" role="alert">
            <p className="font-bold text-amber-800 dark:text-amber-200">
              {t(lang, "poll.duplicateBlockedNotice")}
            </p>
          </div>
        )}
        <div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
            ✓ {t(lang, "pollcard.done")}
          </span>
          <h1 className="mt-2 text-xl font-bold text-nairobi-deep dark:text-warm-sand">
            {t(lang, "poll.alreadyTitle")}
          </h1>
          <p className="mt-1 text-sm text-muted-stone">{t(lang, "poll.alreadyBody")}</p>
        </div>

        {nextPoll && (
          <div className="rounded-xl border border-stone-200 bg-warm-sand/50 p-4 text-left dark:border-white/10 dark:bg-white/5 sm:p-5">
            <span className="rounded-full bg-civic-orange/15 px-2.5 py-0.5 text-xs font-bold text-civic-orange">
              {t(lang, "thanks.nextPollBadge")}
            </span>
            <p className="mt-1 text-base font-bold text-nairobi-deep dark:text-warm-sand">
              {lang === "sw" ? (nextPoll.titleSw ?? nextPoll.title) : nextPoll.title}
            </p>
            <p className="mt-0.5 text-xs text-muted-stone">
              {lang === "sw"
                ? "Bado hujashiriki kura hii. Endelea kutoa maoni yako."
                : "You haven't participated in this poll yet. Make your voice heard."}
            </p>
          </div>
        )}

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          {nextPoll && (
            <Link
              href={`/polls/${nextPoll.slug}`}
              className="btn-primary flex items-center justify-center gap-2"
            >
              <span>{t(lang, "thanks.nextPoll")}</span>
              <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                <path
                  fillRule="evenodd"
                  d="M3 10a.75.75 0 01.75-.75h10.638L10.23 5.29a.75.75 0 111.04-1.08l5.5 5.25a.75.75 0 010 1.08l-5.5 5.25a.75.75 0 11-1.04-1.08l4.158-3.96H3.75A.75.75 0 013 10z"
                  clipRule="evenodd"
                />
              </svg>
            </Link>
          )}
          <Link
            href={`/results/${slugRef}`}
            className={nextPoll ? "btn-secondary text-center" : "btn-primary text-center"}
          >
            {t(lang, "poll.alreadyLink")}
          </Link>
        </div>

        <div>
          <Link
            href="/polls"
            className="text-xs font-semibold text-muted-stone underline hover:text-nairobi-deep dark:hover:text-warm-sand"
          >
            {t(lang, "thanks.browseAll")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5" noValidate={false}>
      <LanguageToggle />

      {restored && !already && (
        <p role="status" className="card border-l-4 border-l-civic-orange text-sm font-semibold">
          {t(lang, "poll.draftRestored")}
        </p>
      )}

      {poll.intro && (
        <div className="card border-l-4 border-l-ngaaf-pink text-sm leading-relaxed">{pollIntro(poll, lang)}</div>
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
          <div className="h-2 rounded-full bg-civic-orange" style={{ width: `${progress.percent}%` }} />
        </div>
        <p aria-live="polite" className="text-sm text-muted-stone">
          {t(lang, "poll.progress", { answered: progress.answered, total: progress.total })}
          {progress.allRequiredAnswered ? ` — ${t(lang, "poll.progressComplete")}` : ""}
        </p>
        {progress.requiredTotal < progress.total && (
          <p className="text-sm text-muted-stone">{t(lang, "poll.optionalHint")}</p>
        )}
      </div>


      {questions.map((q, qi) => (
        <fieldset key={q.id} className="card">
          <legend className="sr-only">
            {questionPrompt(q, lang)}
            {q.isRequired ? ` (${t(lang, "common.required")})` : ` (${t(lang, "common.optional")})`}
          </legend>
          <div aria-hidden="true">
            <div className="flex items-start gap-2">
              <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-nairobi-deep text-xs font-bold text-white">
                {qi + 1}
              </span>
              <p className="min-w-0 flex-1 break-words font-bold leading-snug text-nairobi-deep dark:text-warm-sand">
                {questionPrompt(q, lang)}
              </p>
            </div>
            <p className="mt-1 pl-8 text-xs font-normal leading-snug text-muted-stone">
              {q.isRequired
                ? `(${t(lang, "common.required")})`
                : `(${t(lang, "common.optional")}) — ${t(lang, "common.optionalLong")}`}
            </p>
          </div>

          {(q.type === "single_choice" || q.type === "multi_choice") && (
            <div
              className="mt-3 space-y-2"
              role={q.type === "single_choice" ? "radiogroup" : "group"}
              aria-label={questionPrompt(q, lang)}
            >
              {q.options.map((o) => {
                const checked = (draft.choices[q.id] ?? []).includes(o.id);
                // Registered candidates get their photo on the ballot; options
                // without a registered file (every other poll) stay text-only.
                // Looked up by the canonical DB label so the photo never
                // depends on the display language.
                const thumbSources = candidateImageSources(o.label);
                return (
                  <label
                    key={o.id}
                    className={`flex min-h-[48px] cursor-pointer items-center gap-3 rounded-lg border p-3 text-[15px] ${
                      checked ? "border-civic-orange bg-civic-orange/5" : "border-stone-300"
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
                      className="h-5 w-5 accent-[#EA580C]"
                    />
                    {thumbSources.length > 0 && (
                      <CandidateThumb label={o.label} sources={thumbSources} />
                    )}
                    {optionLabel(o, lang)}
                  </label>
                );
              })}
              {q.maxChoices && (
                <p className="text-sm text-muted-stone">{t(lang, "poll.selectUpTo", { n: q.maxChoices })}</p>
              )}
              {q.allowOther && (
                <div className="mt-2">
                  <label htmlFor={`o-${q.id}`} className="label">
                    {lang === "sw" ? "Nyingine — tafadhali fafanua (si lazima)" : "Other — please specify (optional)"}
                  </label>
                  <input
                    id={`o-${q.id}`}
                    className="input"
                    value={draft.others?.[q.id] ?? ""}
                    onChange={(e) => setOther(q.id, e.target.value)}
                    maxLength={200}
                    placeholder={lang === "sw" ? "Andika hapa…" : "Type here…"}
                  />
                </div>
              )}
            </div>
          )}

          {q.type === "star_rating" && (
            <div
              className="mt-3 flex flex-wrap gap-3"
              role="radiogroup"
              aria-label={t(lang, "poll.starRatingAria", { prompt: questionPrompt(q, lang) })}
            >
              {[1, 2, 3, 4, 5].map((v) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={draft.ratings[q.id] === v}
                  aria-label={t(lang, "poll.starCount", { n: v })}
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
            <div className="mt-3 flex flex-wrap gap-3" role="radiogroup" aria-label={questionPrompt(q, lang)}>
              {EMOJI.map((m) => {
                const label = t(lang, m.key);
                return (
                  <button
                    key={m.v}
                    type="button"
                    role="radio"
                    aria-checked={draft.ratings[q.id] === m.v}
                    aria-label={`${label} (${m.v} / 5)`}
                    title={label}
                    onClick={() => setRating(q.id, m.v)}
                    className={`flex min-h-[64px] w-[76px] flex-col items-center justify-center gap-1 rounded-lg border p-2 ${
                      draft.ratings[q.id] === m.v
                        ? "border-civic-orange bg-civic-orange/10"
                        : "border-stone-300"
                    }`}
                  >
                    <span aria-hidden="true" className="text-2xl leading-none">
                      {m.e}
                    </span>
                    <span className="block w-full text-center text-xs leading-tight text-muted-stone">
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}



          {q.type === "open_text" && (
            <div className="mt-3">
              <label htmlFor={`t-${q.id}`} className="sr-only">
                {questionPrompt(q, lang)}
              </label>
              <textarea
                id={`t-${q.id}`}
                className="input min-h-[120px]"
                maxLength={500}
                value={draft.texts[q.id] ?? ""}
                onChange={(e) => setText(q.id, e.target.value)}
                placeholder={t(lang, "poll.openTextPlaceholder")}
                aria-describedby={`c-${q.id}`}
              />
              <p id={`c-${q.id}`} className="mt-1 text-sm text-muted-stone">
                {t(lang, "poll.charCount", { n: charCounts[q.id] ?? 0 })}
              </p>
            </div>
          )}
        </fieldset>
      ))}

      {error && (
        <div
          ref={errorRef}
          tabIndex={-1}
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm font-semibold text-red-800 focus-visible:outline-none"
        >
          {error}
        </div>
      )}

      <button type="submit" disabled={submitting} className="btn-primary w-full">
        {submitting ? <Spinner label={t(lang, "poll.submitting")} /> : t(lang, "poll.submit")}
      </button>
      <p className="text-center text-sm text-muted-stone">{t(lang, "poll.receiptNote")}</p>
    </form>
  );
}
