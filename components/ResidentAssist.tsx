"use client";
import { useState } from "react";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

type Status = "idle" | "loading" | "answered" | "error";

/**
 * "Ask Sauti Mtaani" — the platform's primary resident-facing AI feature.
 * A grounded FAQ box (not an open chatbot): answers only questions about how
 * the platform works, privacy/consent and NGAAF, in the resident's own
 * language. Degrades to a plain fallback message on any failure — never a
 * broken UI. No voter identity, ward, age band or gender is ever sent.
 */
export function ResidentAssist() {
  const [lang] = useLang();
  const [question, setQuestion] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [answer, setAnswer] = useState("");

  const suggestions =
    lang === "sw"
      ? [
          "Ninaombaje bursari?",
          "Maana ya 'Nzuri sana' kwenye kura ya Mawakilishi wa Wanawake?",
          "Nitajuaje ombi langu limekubaliwa?",
        ]
      : [
          "How do I apply for a bursary?",
          "What does Excellent mean on the Women Reps poll?",
          "How do I confirm my approval?",
        ];

  async function submit(preset?: string) {
    const q = (preset ?? question).trim();
    if (!q) {
      setStatus("error");
      setAnswer(t(lang, "assist.emptyQuestion"));
      return;
    }
    setStatus("loading");
    try {
      const res = await fetch("/api/assist/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: q, lang }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok: true; answer: string }
        | { ok: false; message: string }
        | null;
      if (!data) {
        setStatus("error");
        setAnswer(t(lang, "assist.errNetwork"));
        return;
      }
      if (data.ok) {
        setStatus("answered");
        setAnswer(data.answer);
      } else {
        setStatus("error");
        setAnswer(data.message);
      }
    } catch {
      setStatus("error");
      setAnswer(t(lang, "assist.errNetwork"));
    }
  }

  return (
    <section className="card" aria-labelledby="resident-assist-heading">
      <h2 id="resident-assist-heading" className="font-serif text-xl font-bold text-nairobi-deep dark:text-warm-sand">
        {t(lang, "assist.heading")}
      </h2>
      <p className="mt-1 text-sm leading-relaxed text-muted-stone">{t(lang, "assist.intro")}</p>
      <div className="mt-3 flex flex-wrap gap-2" aria-label={lang === "sw" ? "Maswali ya haraka" : "Quick questions"}>
        {suggestions.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => {
              setQuestion(s);
              void submit(s);
            }}
            disabled={status === "loading"}
            className="rounded-full border border-stone-200 bg-stone-100/70 px-3 py-1 text-xs font-medium text-stone-700 hover:border-stone-400 hover:bg-white disabled:opacity-50 dark:border-white/15 dark:bg-white/5 dark:text-warm-sand"
          >
            {s}
          </button>
        ))}
      </div>
      <form
        className="mt-3 flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <label className="sr-only" htmlFor="assist-question">
          {t(lang, "assist.heading")}
        </label>
        <input
          id="assist-question"
          className="input"
          type="text"
          maxLength={300}
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder={t(lang, "assist.placeholder")}
        />
        <button type="submit" className="btn-primary shrink-0" disabled={status === "loading"}>
          {status === "loading" ? t(lang, "assist.thinking") : t(lang, "assist.button")}
        </button>
      </form>
      {answer && (
        <p
          className={`mt-3 rounded-lg p-3 text-sm leading-relaxed ${
            status === "error"
              ? "bg-warm-sand dark:bg-white/10"
              : "bg-civic-orange/10 dark:bg-civic-orange/20"
          }`}
          role="status"
        >
          {answer}
        </p>
      )}
      <p className="mt-3 text-xs text-muted-stone">{t(lang, "assist.disclaimer")}</p>
    </section>
  );
}
