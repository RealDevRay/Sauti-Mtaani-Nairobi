"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { ALL_WARDS } from "@/lib/nairobi-wards";
import { searchWards, findWard, wardLabel, groupByConstituency } from "@/lib/ward-search";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

const DEBOUNCE_MS = 150;

/**
 * Accessible ward picker grouped by constituency.
 *
 * - Empty search shows ALL wards grouped under all 17 constituencies (the old
 *   first-40 cap hid whole constituencies from residents who didn't type).
 * - Typing filters across ward + constituency names, still grouped.
 * - The selection persists as a prominent card (ward + constituency + clear
 *   button) — the old small status line + emptied input read as "not selected".
 */
export function WardCombobox({
  value,
  onChange,
  invalid = false,
  describedById,
}: {
  value: string;
  onChange: (slug: string) => void;
  invalid?: boolean;
  describedById?: string;
}) {
  const [lang] = useLang();
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const uid = useId();
  const listId = `${uid}-listbox`;
  const inputId = `${uid}-input`;

  const selected = useMemo(() => findWard(value), [value]);
  const matches = useMemo(
    () =>
      debounced.trim().length === 0
        ? [...ALL_WARDS]
        : searchWards(debounced, ALL_WARDS, ALL_WARDS.length),
    [debounced]
  );
  const groups = useMemo(() => groupByConstituency(matches), [matches]);
  const flat = useMemo(() => groups.flatMap((g) => g.wards), [groups]);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(query), DEBOUNCE_MS);
    return () => clearTimeout(id);
  }, [query]);

  useEffect(() => {
    setActive(0);
  }, [debounced]);

  function choose(slug: string) {
    onChange(slug);
    setOpen(false);
    setQuery("");
    // The input unmounts once selected — move focus to the selection card so
    // keyboard and screen-reader users don't land on the page body.
    setTimeout(() => cardRef.current?.focus(), 0);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, Math.max(flat.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      if (open && flat[active]) {
        e.preventDefault();
        choose(flat[active].slug);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div className="space-y-2">
      {selected ? (
        <div
          ref={cardRef}
          tabIndex={-1}
          role="status"
          className="flex flex-wrap items-center gap-3 rounded-lg border-2 border-civic-orange bg-civic-orange/5 p-4 focus-visible:outline-none"
        >
          <span aria-hidden="true" className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-civic-orange text-lg font-bold text-white">
            ✓
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xs font-semibold uppercase tracking-wider text-muted-stone">
              {lang === "sw" ? "Kata iliyochaguliwa" : "Selected ward"}
            </span>
            <span className="block truncate text-lg font-extrabold text-nairobi-deep dark:text-warm-sand">
              {selected.name}
            </span>
            <span className="block text-sm font-semibold text-muted-stone">
              {selected.constituency} {lang === "sw" ? "Eneo" : "Constituency"}
            </span>
          </span>
          <button
            type="button"
            className="btn-secondary !min-h-[44px] !py-2 text-sm"
            onClick={() => {
              onChange("");
              setQuery("");
              inputRef.current?.focus();
            }}
          >
            {t(lang, "ward.clear")}
          </button>
        </div>
      ) : null}

      {!selected && (
        <>
          <label htmlFor={inputId} className="label">
            {t(lang, "ward.label")} *
          </label>

          <input
            ref={inputRef}
            id={inputId}
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={open && flat[active] ? `${uid}-opt-${flat[active].slug}` : undefined}
            aria-invalid={invalid}
            aria-describedby={[`${uid}-hint`, describedById].filter(Boolean).join(" ") || undefined}
            autoComplete="off"
            className={`input ${invalid ? "border-red-400" : ""}`}
            placeholder={t(lang, "ward.placeholder")}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onBlur={() => {
              // Delay so a click on an option registers before the list closes.
              setTimeout(() => setOpen(false), 150);
            }}
            onKeyDown={onKeyDown}
          />

          <p id={`${uid}-hint`} className="text-xs text-muted-stone">
            {t(lang, "ward.hint")}
          </p>
        </>
      )}

      <p aria-live="polite" className="sr-only">
        {open ? t(lang, "ward.results", { n: flat.length }) : ""}
      </p>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={t(lang, "ward.listLabel")}
          className="max-h-72 overflow-y-auto rounded-lg border border-stone-300 bg-white shadow-lg dark:bg-charcoal"
        >
          {flat.length === 0 && (
            <li className="px-4 py-3 text-sm text-muted-stone">{t(lang, "ward.noResults")}</li>
          )}
          {groups.map((g) => (
            <li key={g.constituency} role="presentation">
              <p aria-hidden="true" className="sticky top-0 bg-warm-sand px-4 py-1.5 text-xs font-extrabold uppercase tracking-wider text-nairobi-deep dark:bg-white/10 dark:text-warm-sand">
                {g.constituency}
              </p>
              <ul role="group" aria-label={g.constituency}>
                {g.wards.map((m) => (
                  <li
                    key={m.slug}
                    id={`${uid}-opt-${m.slug}`}
                    role="option"
                    aria-selected={value === m.slug}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      choose(m.slug);
                    }}
                    onClick={() => choose(m.slug)}
                    className={`flex min-h-[48px] cursor-pointer items-center justify-between gap-2 px-4 py-3 text-sm ${
                      flat[active]?.slug === m.slug ? "bg-civic-orange/10" : ""
                    } ${value === m.slug ? "font-bold" : ""}`}
                  >
                    <span>{m.name}</span>
                    {value === m.slug && (
                      <span aria-hidden="true" className="font-bold text-civic-orange">✓</span>
                    )}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
      {/* wardLabel kept for screen-reader announcements via i18n strings */}
      <span className="sr-only">{selected ? wardLabel(selected) : ""}</span>
    </div>
  );
}
