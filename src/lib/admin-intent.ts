/** One-shot hand-off between admin pages, e.g. the daily report asking the orders page to open one order. */
type Intent = { orderCode?: string };
let pending: Intent | null = null;

export function setAdminIntent(intent: Intent) {
  pending = intent;
}

export function takeAdminIntent(): Intent | null {
  const value = pending;
  pending = null;
  return value;
}
