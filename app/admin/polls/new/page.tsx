"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  QUESTION_TYPES,
  QUESTION_TYPE_LABELS,
  MAX_OPTIONS,
  MAX_OPTION_CHARS,
  MAX_PROMPT_CHARS,
  MAX_QUESTIONS,
  OTHER_OPTION_LABEL,
  createPollDraft,
  createQuestionDraft,
  draftSummary,
  moveItem,
  needsOptions,
  toCreatePayload,
  toggleAllowOther,
  validateDraft,
  withQuestionType,
  type PollDraft,
  type QuestionDraft,
  type QuestionType,
} from "@/lib/polls-authoring";

export default function NewPollPage() {
  const router = useRouter();
  const [draft, setDraft] = useState<PollDraft>(() => createPollDraft());
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  function patch(p: Partial<PollDraft>) {
    setDraft((d) => ({ ...d, ...p }));
    setMessage(null);
  }

  function updateQuestion(key: string, p: Partial<QuestionDraft>) {
    setDraft((d) => ({
      ...d,
      questions: d.questions.map((q) => (q.key === key ? { ...q, ...p } : q)),
    }));
    setMessage(null);
  }

  function moveQuestion(index: number, dir: -1 | 1) {
    setDraft((d) => ({ ...d, questions: moveItem(d.questions, index, index + dir) }));
  }

  function removeQuestion(key: string) {
    setDraft((d) => ({ ...d, questions: d.questions.filter((q) => q.key !== key) }));
  }

  function addQuestion(type: QuestionType) {
    setDraft((d) =>
      d.questions.length >= MAX_QUESTIONS ? d : { ...d, questions: [...d.questions, createQuestionDraft(type)] }
    );
    setMessage(null);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const result = validateDraft(draft);
    if (!result.ok) {
      setErrors(result.errors.map((x) => x.message));
      setMessage(null);
      return;
    }
    setErrors([]);
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/polls", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(toCreatePayload(draft)),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage((data as { message?: string }).message ?? "Could not create the poll.");
        return;
      }
      // The poll page is the publish/close gate — a new poll is always a draft.
      router.push(`/admin/polls/${(data as { id: string }).id}`);
    } catch {
      setMessage("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <div className="card space-y-4">
        <h1 className="text-2xl font-extrabold text-nairobi-deep dark:text-warm-sand">Create a poll</h1>
        <p className="text-sm leading-relaxed text-muted-stone">
          All supported question types can be authored here. New polls are saved as drafts and
          stay invisible to residents until an admin publishes them.
        </p>
        <div>
          <label htmlFor="poll-title" className="label">
            Title (5–200 characters) *
          </label>
          <input
            id="poll-title"
            className="input"
            value={draft.title}
            onChange={(e) => patch({ title: e.target.value })}
            maxLength={200}
            required
            aria-describedby="poll-title-note"
          />
          <p id="poll-title-note" className="mt-1 text-xs text-muted-stone">
            Shown on the polls list. Plain language works best: “What should Nairobi prioritise?”
          </p>
        </div>
        <div>
          <label htmlFor="poll-description" className="label">
            Description (optional)
          </label>
          <textarea
            id="poll-description"
            className="input min-h-[80px]"
            value={draft.description}
            onChange={(e) => patch({ description: e.target.value })}
            maxLength={2000}
          />
        </div>
        <div>
          <label htmlFor="poll-intro" className="label">
            Intro note shown above the questions (optional)
          </label>
          <textarea
            id="poll-intro"
            className="input min-h-[80px]"
            value={draft.intro}
            onChange={(e) => patch({ intro: e.target.value })}
            maxLength={2000}
          />
        </div>
        <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-lg border border-stone-300 p-3 text-sm">
          <input
            type="checkbox"
            className="h-5 w-5 accent-[#1F6B52]"
            checked={draft.isPerennial}
            onChange={(e) => patch({ isPerennial: e.target.checked })}
          />
          Open all year (perennial poll)
        </label>
      </div>

      <div className="space-y-4">
        {draft.questions.map((q, qi) => (
          <QuestionCard
            key={q.key}
            index={qi}
            total={draft.questions.length}
            question={q}
            onChange={(p) => updateQuestion(q.key, p)}
            onMove={(dir) => moveQuestion(qi, dir)}
            onRemove={() => removeQuestion(q.key)}
          />
        ))}
        {draft.questions.length === 0 && (
          <p className="card text-sm text-muted-stone">
            No questions yet. Add one below — a poll cannot be published without at least one.
          </p>
        )}
      </div>

      <div className="card space-y-2">
        <p className="font-bold text-nairobi-deep dark:text-warm-sand">Add a question</p>
        <div className="flex flex-wrap gap-2">
          {QUESTION_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => addQuestion(t)}
              disabled={draft.questions.length >= MAX_QUESTIONS}
              className="btn-secondary !min-h-[44px] !py-2 text-sm"
            >
              + {QUESTION_TYPE_LABELS[t]}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-stone">Maximum {MAX_QUESTIONS} questions per poll.</p>
      </div>

      <div className="card space-y-1">
        <p className="font-bold text-nairobi-deep dark:text-warm-sand">Preview</p>
        <p className="text-sm">
          {draft.title.trim() || "(no title yet)"} — {draftSummary(draft)}
        </p>
        {draft.questions.length > 0 && (
          <ol className="mt-1 list-decimal space-y-1 pl-5 text-sm text-muted-stone">
            {draft.questions.map((q) => (
              <li key={q.key}>
                {q.prompt.trim() || "(no prompt yet)"}{" "}
                <span className="text-xs">
                  ({QUESTION_TYPE_LABELS[q.type].split(" (")[0]}
                  {q.isRequired ? ", required" : ", optional"})
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>

      {errors.length > 0 && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          <p className="font-semibold">Please fix the following before saving:</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      )}
      {message && (
        <p role="alert" className="text-sm font-semibold text-red-700">
          {message}
        </p>
      )}

      <button type="submit" disabled={busy} className="btn-primary w-full">
        {busy ? "Saving draft…" : "Save as draft"}
      </button>
    </form>
  );
}

/**
 * One question editor. Options are reordered with explicit up/down buttons so
 * `display_order` stays a deliberate, reviewable decision (and so the control
 * works with a keyboard or screen reader without a drag gesture).
 */
function QuestionCard({
  index,
  total,
  question,
  onChange,
  onMove,
  onRemove,
}: {
  index: number;
  total: number;
  question: QuestionDraft;
  onChange: (p: Partial<QuestionDraft>) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
}) {
  const isChoice = needsOptions(question.type);
  const promptId = `prompt-${question.key}`;

  function setOption(i: number, value: string) {
    const next = question.options.slice();
    next[i] = value;
    onChange({ options: next });
  }

  function removeOption(i: number) {
    onChange({ options: question.options.filter((_, idx) => idx !== i) });
  }

  function addOption() {
    if (question.options.length >= MAX_OPTIONS) return;
    onChange({ options: [...question.options, ""] });
  }

  return (
    <fieldset className="card space-y-3">
      <legend className="font-bold text-nairobi-deep dark:text-warm-sand">
        Question {index + 1} of {total}
        {!question.isRequired && <span className="ml-2 text-xs font-normal text-muted-stone">(optional)</span>}
      </legend>

      <div>
        <label htmlFor={`type-${question.key}`} className="label">
          Question type
        </label>
        <select
          id={`type-${question.key}`}
          className="input"
          value={question.type}
          onChange={(e) => onChange(withQuestionType(question, e.target.value as QuestionType))}
        >
          {QUESTION_TYPES.map((t) => (
            <option key={t} value={t}>
              {QUESTION_TYPE_LABELS[t]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={promptId} className="label">
          Question wording (5–{MAX_PROMPT_CHARS} characters) *
        </label>
        <textarea
          id={promptId}
          className="input min-h-[80px]"
          value={question.prompt}
          onChange={(e) => onChange({ prompt: e.target.value })}
          maxLength={MAX_PROMPT_CHARS}
        />
        <p className="mt-1 text-xs text-muted-stone">
          {[...question.prompt].length} / {MAX_PROMPT_CHARS} characters. Avoid leading questions and
          never ask for a name, phone number, ID or address.
        </p>
      </div>

      <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-lg border border-stone-300 p-3 text-sm">
        <input
          type="checkbox"
          className="h-5 w-5 accent-[#1F6B52]"
          checked={question.isRequired}
          onChange={(e) => onChange({ isRequired: e.target.checked })}
        />
        Required — residents must answer this question
      </label>

      {question.type === "multi_choice" && (
        <div>
          <label htmlFor={`max-${question.key}`} className="label">
            Maximum choices allowed
          </label>
          <input
            id={`max-${question.key}`}
            type="number"
            min={1}
            max={Math.max(question.options.filter((o) => o.trim().length > 0).length, 1)}
            className="input max-w-[8rem]"
            value={question.maxChoices ?? ""}
            onChange={(e) => {
              const raw = e.target.value;
              onChange({ maxChoices: raw === "" ? null : Number(raw) });
            }}
          />
          <p className="mt-1 text-xs text-muted-stone">
            Leave empty for no limit. Residents can pick at most this many options.
          </p>
        </div>
      )}

      {!isChoice && (
        <p className="rounded-lg bg-warm-sand p-3 text-xs text-muted-stone">
          {question.type === "open_text"
            ? "Written answers are reviewed by staff and never published individually — only aggregate themes appear in results."
            : "Residents answer on a 1–5 scale. Results show how many chose each point."}
        </p>
      )}

      {isChoice && (
        <div className="space-y-2">
          <p className="label">Answer options (in the order residents will see them)</p>
          <ul className="space-y-2">
            {question.options.map((o, i) => {
              const isAutoOther = o.trim() === OTHER_OPTION_LABEL;
              const last = i === question.options.length - 1;
              return (
                <li key={i} className="flex flex-wrap items-center gap-2">
                  {isAutoOther ? (
                    <p className="flex-1 rounded-lg border border-stone-300 bg-warm-sand px-4 py-3 text-sm text-muted-stone">
                      {OTHER_OPTION_LABEL}{" "}
                      <span className="text-xs">— added automatically, counted as a normal option</span>
                    </p>
                  ) : (
                    <input
                      className="input flex-1"
                      value={o}
                      maxLength={MAX_OPTION_CHARS}
                      aria-label={`Option ${i + 1}`}
                      placeholder={`Option ${i + 1}`}
                      onChange={(e) => setOption(i, e.target.value)}
                    />
                  )}
                  <button
                    type="button"
                    className="btn-secondary !min-h-[40px] !px-3 !py-1 text-xs"
                    onClick={() => onChange({ options: moveItem(question.options, i, i - 1) })}
                    disabled={i === 0}
                    aria-label={`Move option ${i + 1} up`}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="btn-secondary !min-h-[40px] !px-3 !py-1 text-xs"
                    onClick={() => onChange({ options: moveItem(question.options, i, i + 1) })}
                    disabled={last}
                    aria-label={`Move option ${i + 1} down`}
                  >
                    ↓
                  </button>
                  {!isAutoOther && (
                    <button
                      type="button"
                      className="btn-secondary !min-h-[40px] !px-3 !py-1 text-xs"
                      onClick={() => removeOption(i)}
                      aria-label={`Remove option ${i + 1}`}
                    >
                      Remove
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={addOption}
              disabled={question.options.length >= MAX_OPTIONS}
              className="btn-secondary !min-h-[44px] !py-2 text-sm"
            >
              + Add option
            </button>
            <label className="flex min-h-[44px] cursor-pointer items-center gap-2 rounded-lg border border-stone-300 px-3 text-sm">
              <input
                type="checkbox"
                className="h-5 w-5 accent-[#1F6B52]"
                checked={question.allowOther}
                onChange={(e) => onChange(toggleAllowOther(question, e.target.checked))}
              />
              Allow “{OTHER_OPTION_LABEL}”
            </label>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2 border-t border-stone-200 pt-3">
        <button
          type="button"
          className="btn-secondary !min-h-[40px] !py-1 text-xs"
          onClick={() => onMove(-1)}
          disabled={index === 0}
          aria-label={`Move question ${index + 1} up`}
        >
          ↑ Move question up
        </button>
        <button
          type="button"
          className="btn-secondary !min-h-[40px] !py-1 text-xs"
          onClick={() => onMove(1)}
          disabled={index === total - 1}
          aria-label={`Move question ${index + 1} down`}
        >
          ↓ Move question down
        </button>
        <button
          type="button"
          className="btn-secondary !min-h-[40px] !py-1 text-xs"
          onClick={onRemove}
          aria-label={`Remove question ${index + 1}`}
        >
          Remove question
        </button>
      </div>
    </fieldset>
  );
}

