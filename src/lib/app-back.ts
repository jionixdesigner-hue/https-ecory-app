import { useEffect, useRef, useSyncExternalStore } from "react";

type Handler = { priority: number; run: () => void; label?: string | undefined };
const handlers: Handler[] = [];
const listeners = new Set<() => void>();
let version = 0;
const notify = () => {
  version++;
  listeners.forEach((l) => l());
};

export function registerAppBack(run: () => void, priority = 10, label?: string) {
  const handler: Handler = { run, priority, label };
  handlers.push(handler);
  notify();
  return () => {
    const index = handlers.indexOf(handler);
    if (index >= 0) handlers.splice(index, 1);
    notify();
  };
}

/** Register a back step. `label` names where back goes (shown on the admin header button). */
export function useAppBack(run: () => void, enabled = true, priority = 10, label?: string) {
  const latest = useRef(run);
  latest.current = run;
  useEffect(
    () => (enabled ? registerAppBack(() => latest.current(), priority, label) : undefined),
    [enabled, priority, label],
  );
}

const top = (minPriority = 0) =>
  [...handlers]
    .reverse()
    .sort((a, b) => b.priority - a.priority)
    .find((h) => h.priority >= minPriority);

export function handleAppBack() {
  // Radix sheets/dialogs own Escape handling. Close overlays before leaving their page.
  if (
    typeof document !== "undefined" &&
    document.querySelector('[role="dialog"][data-state="open"]')
  ) {
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }),
    );
    return true;
  }
  const h = top();
  if (!h) return false;
  h.run();
  return true;
}

/** The innermost back step at or above `minPriority`, kept up to date (for a visible back button). */
export function useTopAppBack(minPriority: number) {
  useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => version,
    () => 0,
  );
  const h = top(minPriority);
  return h ? { label: h.label, run: () => h.run() } : null;
}
