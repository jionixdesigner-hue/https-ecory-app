import type { QueryClient } from "@tanstack/react-query";

// Only public catalogue content; never persist profiles, orders, tokens or admin queries.
export const PUBLIC_QUERY_KEYS = new Set(["products", "settings", "categories", "banners", "posts", "reviews", "doctors", "certifications", "offers", "branding", "presentation", "contacts", "outlets"]);
const CACHE_KEY = "ecory-public-content-v1";
const MAX_AGE = 12 * 60 * 60 * 1000;
export function restorePublicQueries(client: QueryClient) {
  if (typeof window === "undefined") return;
  try {
    const rows = JSON.parse(localStorage.getItem(CACHE_KEY) || "[]");
    if (!Array.isArray(rows)) return;
    for (const row of rows) {
      if (!Array.isArray(row.key) || row.key.length !== 1 || !PUBLIC_QUERY_KEYS.has(row.key[0]) || !Number.isFinite(row.updatedAt) || row.updatedAt > Date.now() || Date.now() - row.updatedAt > MAX_AGE || row.data === undefined) continue;
      const arrays = new Set(["products", "categories", "banners", "posts", "reviews", "doctors", "certifications", "offers", "outlets"]);
      if (arrays.has(row.key[0]) ? !Array.isArray(row.data) || row.data.some((x: unknown) => !x || typeof x !== "object") : row.data !== null && (typeof row.data !== "object" || Array.isArray(row.data))) continue;
      client.setQueryData(row.key, row.data, { updatedAt: row.updatedAt });
    }
  } catch { /* Invalid/blocked storage must not prevent startup. */ }
}
export function persistPublicQueries(client: QueryClient): () => void {
  if (typeof window === "undefined") return () => {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  const unsubscribe = client.getQueryCache().subscribe(event => {
    const key = event.query.queryKey;
    if (event.type !== "updated" || key.length !== 1 || !PUBLIC_QUERY_KEYS.has(String(key[0])) || event.query.state.status !== "success" || timer) return;
    timer = setTimeout(() => {
      timer = undefined;
      try {
        const rows = client.getQueryCache().getAll().filter(q => q.queryKey.length === 1 && PUBLIC_QUERY_KEYS.has(String(q.queryKey[0])) && q.state.data !== undefined && Date.now() - q.state.dataUpdatedAt <= MAX_AGE).map(q => ({ key: q.queryKey, data: q.state.data, updatedAt: q.state.dataUpdatedAt }));
        const value = JSON.stringify(rows);
        if (value.length < 1000000) localStorage.setItem(CACHE_KEY, value);
      } catch { /* Storage quota does not affect live content. */ }
    }, 1000);
  });
  return () => { unsubscribe(); if (timer) clearTimeout(timer); };
}
