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
import { NATIONAL_PERFORMANCE_POLL_ID } from "@/lib/national-constants";
import { womenRepByCountyCode, portraitSourcesForRep } from "@/lib/women-reps-directory";
import { Spinner } from "./Spinner";
import { clearDraft, loadDraft, saveDraft } from "@/lib/flow";
import { handleRadioGroupKeyDown } from "@/lib/radio-roving";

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
  const [voterCounty, setVoterCounty] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement | null>(null);
  const isNationalPerformance =
    poll.id === NATIONAL_PERFORMANCE_POLL_ID || poll.pollKind === "officeholder_performance";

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
    if (isNationalPerformance) {
      fetch("/api/voter/status", { credentials: "same-origin" })
        .then((r) => r.json())
        .then((data: { countyCode?: string }) => {
          if (data.countyCode) setVoterCounty(data.countyCode);
        })
        .catch(() => undefined);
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
  }, [poll.id, hasReceipt, remainingPolls, isNationalPerformance]);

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
          browserSignal: signal,
          answers: buildAnswers(questions, draft),
          receiptExists: Boolean(localStorage.getItem(receiptKey(poll.id))),
          ...(voterCounty ? { countyCode: voterCounty } : {}),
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
    <form onSubmit={onSubmit} className="space-y-7" noValidate={false}>
      <LanguageToggle />

      {restored && !already && (
        <p role="status" className="rounded-lg border border-stone-300 bg-stone-50 p-3.5 text-sm font-semibold text-stone-800 dark:border-white/20 dark:bg-white/5 dark:text-warm-sand">
          {t(lang, "poll.draftRestored")}
        </p>
      )}

      {poll.intro && (
        <div className="rounded-lg border border-stone-200/90 bg-stone-50/80 p-4 text-sm leading-relaxed text-stone-700 dark:border-white/10 dark:bg-white/5 dark:text-stone-300">
          {pollIntro(poll, lang)}
        </div>
      )}

      {isNationalPerformance && voterCounty ? (
        (() => {
          const rep = womenRepByCountyCode(voterCounty);
          if (!rep) return null;
          return (
            <div className="flex flex-col gap-3 rounded-lg border border-border-subtle bg-civic-white p-4 dark:border-white/10 dark:bg-white/5 sm:flex-row sm:items-center">
              <CandidateThumb
                label={rep.displayName}
                sources={portraitSourcesForRep(rep)}
                size="ranking"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-wider text-text-secondary">
                  {lang === "sw" ? "Kaunti yako" : "Your county"}
                </p>
                <p className="font-serif text-lg font-bold text-nairobi-deep dark:text-warm-sand">
                  {rep.displayName}
                </p>
                <p className="text-sm text-text-secondary">{rep.county}</p>
                <p className="mt-2 text-xs text-text-secondary">
                  {lang === "sw"
                    ? "Ushahidi ulioandikwa ni ukurasa wa kusoma tu — hakuna fomu ya kujaza hapo. Piga kura hapa chini."
                    : "The evidence profile is read-only research with sources — not a form. Cast your rating below."}
                </p>
                <Link
                  href={`/women-representatives/${rep.slug}#evidence`}
                  className="mt-1 inline-block text-xs font-semibold underline"
                >
                  {lang === "sw" ? "Fungua wasifu wa ushahidi" : "Open read-only evidence dossier"}
                </Link>
              </div>
            </div>
          );
        })()
      ) : isNationalPerformance ? (
        <p className="text-sm text-civic-red">
          {lang === "sw"
            ? "Kaunti haijulikani. Tafadhali kamilisha usajili wako na kaunti yako."
            : "County unknown. Please complete registration with your county."}
        </p>
      ) : null}

      <div className="space-y-2 border-b border-stone-200/80 pb-4 dark:border-white/10" aria-labelledby="poll-progress-label">
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-stone">
          <span id="poll-progress-label">{t(lang, "poll.progressLabel")}</span>
          <span aria-live="polite">
            {t(lang, "poll.progress", { answered: progress.answered, total: progress.total })}
            {progress.allRequiredAnswered ? ` — ${t(lang, "poll.progressComplete")}` : ""}
          </span>
        </div>
        <div
          className="h-1.5 w-full overflow-hidden rounded-sm bg-surface-muted dark:bg-white/10"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={progress.total}
          aria-valuenow={progress.answered}
          aria-labelledby="poll-progress-label"
        >
          <div className="h-1.5 rounded-sm bg-nairobi-deep transition-[width] dark:bg-warm-sand" style={{ width: `${progress.percent}%` }} />
        </div>
        {progress.requiredTotal < progress.total && (
          <p className="text-xs text-muted-stone">{t(lang, "poll.optionalHint")}</p>
        )}
      </div>

      {questions.map((q, qi) => (
        <fieldset key={q.id} className="rounded-lg border border-border-subtle bg-civic-white p-4 dark:border-white/10 dark:bg-white/5 sm:p-5">
          <legend className="sr-only">
            {questionPrompt(q, lang)}
            {q.isRequired ? ` (${t(lang, "common.required")})` : ` (${t(lang, "common.optional")})`}
          </legend>
          <div aria-hidden="true">
            <div className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-nairobi-deep text-[11px] font-bold text-white dark:bg-stone-700">
                {qi + 1}
              </span>
              <p className="min-w-0 flex-1 break-words font-serif text-lg font-bold leading-snug text-nairobi-deep dark:text-warm-sand">
                {questionPrompt(q, lang)}
              </p>
            </div>
            <p className="mt-1 pl-7 text-xs font-normal leading-snug text-muted-stone">
              {q.isRequired
                ? `(${t(lang, "common.required")})`
                : `(${t(lang, "common.optional")}) — ${t(lang, "common.optionalLong")}`}
            </p>
          </div>

          {(q.type === "single_choice" || q.type === "multi_choice") && (
            <div
              className="mt-4 space-y-2.5"
              role={q.type === "single_choice" ? "radiogroup" : "group"}
              aria-label={questionPrompt(q, lang)}
            >
              {q.options.map((o) => {
                const checked = (draft.choices[q.id] ?? []).includes(o.id);
                const thumbSources = candidateImageSources(o.label);
                return (
                  <label
                    key={o.id}
                    className={`relative flex min-h-[48px] cursor-pointer items-center gap-3.5 rounded-lg border px-4 py-3 text-[15px] transition-all ${
                      checked
                        ? "border-nairobi-deep bg-nairobi-deep/[0.04] ring-1 ring-nairobi-deep/15 dark:border-warm-sand dark:bg-white/10 dark:ring-white/20 font-medium text-nairobi-deep dark:text-warm-sand"
                        : "border-border-subtle bg-civic-white hover:border-stone-300 hover:bg-surface-muted/60 dark:border-white/10 dark:bg-transparent dark:hover:bg-white/5 text-text-primary dark:text-warm-sand"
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
                          const isNone = (id: string) =>
                            q.options.find((x) => x.id === id)?.label.toLowerCase() === "none of these";
                          if (next.some(isNone) && next.length > 1) {
                            return isNone(o.id) ? [o.id] : next.filter((x) => !isNone(x));
                          }
                          return next;
                        });
                      }}
                      className="h-4 w-4 accent-[#0A2342] dark:accent-[#F5F0E8]"
                    />
                    {thumbSources.length > 0 && (
                      <CandidateThumb label={o.label} sources={thumbSources} />
                    )}
                    <span className="flex-1">{optionLabel(o, lang)}</span>
                  </label>
                );
              })}
              {q.maxChoices && (
                <p className="text-xs text-muted-stone">{t(lang, "poll.selectUpTo", { n: q.maxChoices })}</p>
              )}
              {q.allowOther && (
                <div className="mt-3">
                  <label htmlFor={`o-${q.id}`} className="label text-xs">
                    {lang === "sw" ? "Nyingine — tafadhali fafanua (si lazima)" : "Other — please specify (optional)"}
                  </label>
                  <input
                    id={`o-${q.id}`}
                    className="input text-sm"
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
              className="mt-3 flex flex-wrap gap-2.5"
              role="radiogroup"
              aria-label={t(lang, "poll.starRatingAria", { prompt: questionPrompt(q, lang) })}
              onKeyDown={(e) =>
                handleRadioGroupKeyDown(e, [1, 2, 3, 4, 5], draft.ratings[q.id], (v) => setRating(q.id, v))
              }
            >
              {[1, 2, 3, 4, 5].map((v) => (
                <button
                  key={v}
                  type="button"
                  role="radio"
                  aria-checked={draft.ratings[q.id] === v}
                  aria-label={t(lang, "poll.starCount", { n: v })}
                  onClick={() => setRating(q.id, v)}
                  tabIndex={draft.ratings[q.id] === v || (draft.ratings[q.id] === undefined && v === 1) ? 0 : -1}
                  className={`min-h-[46px] min-w-[46px] rounded-lg border text-xl transition-all ${
                    draft.ratings[q.id] && v <= draft.ratings[q.id]
                      ? "border-nairobi-deep bg-nairobi-deep/10 text-nairobi-deep dark:border-warm-sand dark:bg-white/10 dark:text-warm-sand"
                      : "border-stone-300 text-stone-400 hover:border-stone-400"
                  }`}
                >
                  ★
                </button>
              ))}
            </div>
          )}

          {q.type === "emoji_scale" && (
            <div
              className="mt-3 flex flex-wrap gap-2.5"
              role="radiogroup"
              aria-label={questionPrompt(q, lang)}
              onKeyDown={(e) =>
                handleRadioGroupKeyDown(
                  e,
                  EMOJI.map((m) => m.v),
                  draft.ratings[q.id],
                  (v) => setRating(q.id, v)
                )
              }
            >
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
                    tabIndex={
                      draft.ratings[q.id] === m.v || (draft.ratings[q.id] === undefined && m.v === EMOJI[0]!.v)
                        ? 0
                        : -1
                    }
                    className={`flex min-h-[62px] w-[74px] flex-col items-center justify-center gap-1 rounded-lg border p-2 transition-all ${
                      draft.ratings[q.id] === m.v
                        ? "border-nairobi-deep bg-nairobi-deep/5 ring-1 ring-nairobi-deep/20 dark:border-warm-sand dark:bg-white/10"
                        : "border-stone-200 bg-white hover:border-stone-300 dark:border-white/10 dark:bg-transparent"
                    }`}
                  >
                    <span aria-hidden="true" className="text-xl leading-none">
                      {m.e}
                    </span>
                    <span className="block w-full text-center text-[11px] leading-tight text-muted-stone">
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
          className="rounded-lg border border-civic-error/30 bg-red-50 p-3 text-sm font-semibold text-civic-error focus-visible:outline-none dark:bg-red-950/30 dark:text-red-300"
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
