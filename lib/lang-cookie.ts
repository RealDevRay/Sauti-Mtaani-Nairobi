import { DEFAULT_LANG, isLang, type Lang } from "./i18n";

export const LANG_COOKIE = "smn_lang";
export const LANG_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function resolveLang(raw: string | undefined | null): Lang {
  return raw && isLang(raw) ? raw : DEFAULT_LANG;
}

/** Client-only: read language preference from the non-HttpOnly cookie. */
export function readLangCookieFromDocument(): Lang | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${LANG_COOKIE}=([^;]*)`));
  const raw = match?.[1] ? decodeURIComponent(match[1]) : null;
  return raw && isLang(raw) ? raw : null;
}

export function writeLangCookie(lang: Lang): void {
  if (typeof document === "undefined") return;
  document.cookie = `${LANG_COOKIE}=${encodeURIComponent(lang)}; path=/; max-age=${LANG_COOKIE_MAX_AGE}; samesite=lax`;
}
