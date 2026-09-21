"use client";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { searchWards, findWard, wardLabel, type WardMatch } from "@/lib/ward-search";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

const DEBOUNCE_MS = 150;

/**
 * Accessible ward combobox (type-ahead).
 *
 * Implements the ARIA combobox pattern: role="combobox" + aria-expanded +
 * aria-controls + aria-activedescendant, with full keyboard support (↑/↓ to move,
 * Enter to choose, Esc to close). Replaces a 100+ option native <select> that was
 * painful to scroll on the mobile devices most residents use.
 *
 * Results are debounced so typing on a slow phone stays responsive, and every
 * target stays at least 48px tall.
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
  const uid = useId();
  const listId = `${uid}-listbox`;
  const inputId = `${uid}-input`;

  const selected = useMemo(() => findWard(value), [value]);
  const results = useMemo(() => searchWards(debounced), [debounced]);
  const matches: WardMatch[] = results;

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
    inputRef.current?.focus();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(a + 1, Math.max(matches.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      if (open && matches[active]) {
        e.preventDefault();
        choose(matches[active].slug);
      }
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  }

  return (
    <div className="space-y-1">
      {selected ? (
        <p role="status" className="text-sm font-semibold text-civic-green">
          {t(lang, "ward.selected", { name: wardLabel(selected) })}
        </p>
      ) : null}

      <label htmlFor={inputId} className="label">
        {t(lang, "ward.label")} *
      </label>

      <div className="flex flex-wrap gap-2">
        <input
          ref={inputRef}
          id={inputId}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && matches[active] ? `${uid}-opt-${matches[active].slug}` : undefined}
          aria-invalid={invalid}
          aria-describedby={[`${uid}-hint`, describedById].filter(Boolean).join(" ") || undefined}
          autoComplete="off"
          className={`input flex-1 ${invalid ? "border-red-400" : ""}`}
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
        {selected && (
          <button
            type="button"
            className="btn-secondary !min-h-[48px] !py-2 text-sm"
            onClick={() => {
              onChange("");
              setQuery("");
              inputRef.current?.focus();
            }}
          >
            {t(lang, "ward.clear")}
          </button>
        )}
      </div>

      <p id={`${uid}-hint`} className="text-xs text-muted-stone">
        {t(lang, "ward.hint")}
      </p>

      <p aria-live="polite" className="sr-only">
        {open ? t(lang, "ward.results", { n: matches.length }) : ""}
      </p>

      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={t(lang, "ward.listLabel")}
          className="max-h-72 overflow-y-auto rounded-lg border border-stone-300 bg-white shadow-lg dark:bg-charcoal"
        >
          {matches.length === 0 && (
            <li className="px-4 py-3 text-sm text-muted-stone">{t(lang, "ward.noResults")}</li>
          )}
          {matches.map((m, i) => (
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
              className={`min-h-[48px] cursor-pointer px-4 py-3 text-sm ${
                i === active ? "bg-civic-green/10" : ""
              } ${value === m.slug ? "font-bold" : ""}`}
            >
              {wardLabel(m)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
