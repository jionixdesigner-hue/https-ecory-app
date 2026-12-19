import { useEffect, useState } from "react";

/**
 * Admin page state that survives a page refresh (sessionStorage, this browser tab only).
 * Keys start with the section name, e.g. "orders:open", so opening a section fresh from
 * the menu can forget what was open there before.
 */
const PREFIX = "ecory-admin:";

export function readPersisted<T>(key: string, fallback: T): T {
  try {
    const raw = sessionStorage.getItem(PREFIX + key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writePersisted(key: string, value: unknown) {
  try {
    if (value == null || value === "") sessionStorage.removeItem(PREFIX + key);
    else sessionStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* private mode: state just will not survive a refresh */
  }
}

/** Forget everything remembered inside one section (used when it is opened fresh from the menu). */
export function forgetSection(section: string) {
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i);
      if (k?.startsWith(`${PREFIX}${section}:`)) sessionStorage.removeItem(k);
    }
  } catch {
    /* ignore */
  }
}

export function usePersisted<T>(key: string, fallback: T) {
  const [value, setValue] = useState<T>(() => readPersisted(key, fallback));
  useEffect(() => writePersisted(key, value), [key, value]);
  return [value, setValue] as const;
}
