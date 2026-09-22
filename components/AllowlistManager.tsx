"use client";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";
import type { StaffRole } from "@/lib/staff";

export interface AllowlistEntry {
  email: string;
  role: StaffRole;
  createdAt: string;
}

/**
 * Admin-only staff allowlist manager. Server actions (defined in the settings
 * page) do the writes with an admin re-check; this component is presentation.
 */
export function AllowlistManager({
  entries,
  addAction,
  removeAction,
}: {
  entries: AllowlistEntry[];
  addAction: (formData: FormData) => void;
  removeAction: (email: string) => void;
}) {
  const [lang] = useLang();
  return (
    <section className="card">
      <h2 className="font-bold">{t(lang, "settings.allowlistHeading")}</h2>
      <p className="mt-1 text-sm text-muted-stone">{t(lang, "settings.allowlistBody")}</p>
      {entries.length === 0 ? (
        <p className="mt-2 text-sm text-muted-stone">{t(lang, "settings.allowlistEmpty")}</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {entries.map((e) => (
            <li key={e.email} className="flex flex-wrap items-center gap-2 text-sm">
              <span className="font-mono text-xs">{e.email}</span>
              <span className="rounded-full bg-black/5 px-2 py-0.5 text-xs font-semibold dark:bg-white/10">
                {e.role}
              </span>
              <form action={removeAction.bind(null, e.email)}>
                <button type="submit" className="btn-secondary !min-h-[36px] !py-1 text-xs">
                  {t(lang, "settings.allowlistRemove")}
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
      <form action={addAction} className="mt-4 flex flex-wrap items-end gap-2">
        <div className="min-w-[12rem] flex-1">
          <label htmlFor="allowlist-email" className="label">
            {t(lang, "settings.allowlistEmail")}
          </label>
          <input id="allowlist-email" name="email" type="email" required className="input" autoComplete="email" />
        </div>
        <div>
          <label htmlFor="allowlist-role" className="label">
            {t(lang, "settings.allowlistRole")}
          </label>
          <select id="allowlist-role" name="role" className="input" defaultValue="viewer">
            <option value="viewer">viewer</option>
            <option value="editor">editor</option>
            <option value="admin">admin</option>
          </select>
        </div>
        <button type="submit" className="btn-primary !min-h-[48px]">
          {t(lang, "settings.allowlistAdd")}
        </button>
      </form>
    </section>
  );
}
