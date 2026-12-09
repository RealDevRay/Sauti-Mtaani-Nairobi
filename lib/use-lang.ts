"use client";
import { useSyncExternalStore } from "react";
import { DEFAULT_LANG, isLang, type Lang } from "./i18n";
import { readLangCookieFromDocument, writeLangCookie } from "./lang-cookie";

const STORAGE_KEY = "smn_lang";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = () => cb();
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): Lang {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (isLang(raw)) return raw;
  } catch {
    // Some browsers block local storage while still allowing cookies.
  }
  try {
    return readLangCookieFromDocument() ?? DEFAULT_LANG;
  } catch {
    return DEFAULT_LANG;
  }
}

export function setLang(lang: Lang) {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // The language cookie also stores this preference.
  }
  writeLangCookie(lang);
  listeners.forEach((cb) => cb());
}

/**
 * Read/set the resident's language preference. Backed by both a localStorage
 * entry and a listener set, so a toggle anywhere on the page updates every
 * component immediately (no reload, no context provider needed).
 */
export function useLang(initialLang: Lang = DEFAULT_LANG): [Lang, (lang: Lang) => void] {
  const lang = useSyncExternalStore(subscribe, getSnapshot, () => initialLang);
  return [lang, setLang];
}
