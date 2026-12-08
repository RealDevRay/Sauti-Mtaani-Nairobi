"use client";
import { useId, useMemo, useState } from "react";
import { womenRepEntries } from "@/lib/women-reps-directory";
import { useLang } from "@/lib/use-lang";
import { t } from "@/lib/i18n";
import { formatCountyWithCode } from "@/lib/county-display";

export function CountyCombobox({
  value,
  onChange,
  invalid,
}: {
  value: string;
  onChange: (code: string) => void;
  invalid?: boolean;
}) {
  const [lang] = useLang();
  const id = useId();
  const [q, setQ] = useState("");
  const entries = useMemo(() => womenRepEntries(), []);
  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return entries;
    return entries.filter(
      (e) =>
        e.county.toLowerCase().includes(needle) ||
        e.displayName.toLowerCase().includes(needle) ||
        e.code.includes(needle)
    );
  }, [entries, q]);

  const selected = entries.find((e) => e.code === value);

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="label text-xs uppercase tracking-wider text-muted-stone">
        {t(lang, "county.label")} *
      </label>
      <input
        id={id}
        type="search"
        className="input w-full"
        placeholder={t(lang, "county.placeholder")}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        autoComplete="off"
      />
      <div
        className={`max-h-56 overflow-y-auto rounded-lg border ${
          invalid ? "border-civic-red" : "border-border-subtle dark:border-white/10"
        }`}
        role="listbox"
        aria-label={t(lang, "county.listLabel")}
      >
        {filtered.map((e) => (
          <button
            key={e.code}
            type="button"
            role="option"
            aria-selected={value === e.code}
            className={`flex w-full flex-col items-start gap-0.5 border-b border-border-subtle px-3 py-2.5 text-left text-sm last:border-0 hover:bg-surface-muted dark:border-white/5 dark:hover:bg-white/5 ${
              value === e.code ? "bg-pink-50 dark:bg-pink-950/30" : ""
            }`}
            onClick={() => {
              onChange(e.code);
              setQ("");
            }}
          >
            <span className="font-semibold text-nairobi-deep dark:text-warm-sand">
              {formatCountyWithCode(e.code, e.county)}
            </span>
            <span className="text-xs text-text-secondary">{e.displayName}</span>
          </button>
        ))}
      </div>
      {selected ? (
        <p className="text-xs text-text-secondary">
          {t(lang, "county.selected", {
            county: formatCountyWithCode(selected.code, selected.county),
            rep: selected.displayName,
          })}
        </p>
      ) : null}
    </div>
  );
}