import type { DesiChartsAdapter } from "./types.ts";

/**
 * The adapter the terminal is currently running against.
 *
 * Held at module scope rather than in React context because the data layer is
 * reached from outside React too — the zustand stores and the demo feed both
 * call it. `<DesiChartsProvider>` sets this on mount, so applications never
 * touch the registry directly.
 *
 * One consequence worth knowing: a page runs one adapter at a time. Two
 * terminals side by side share it.
 */

let current: DesiChartsAdapter | null = null;
const listeners = new Set<(adapter: DesiChartsAdapter) => void>();

/** Install the adapter. Returns a function restoring the previous one. */
export function setAdapter(adapter: DesiChartsAdapter): () => void {
  const previous = current;
  current = adapter;
  for (const listener of [...listeners]) {
    try {
      listener(adapter);
    } catch (err) {
      console.error("[desicharts] adapter listener threw", err);
    }
  }
  return () => {
    if (current === adapter) current = previous;
  };
}

/**
 * The active adapter.
 *
 * Throws when nothing is installed, because the alternative — silently
 * resolving to empty data — turns a wiring mistake into a blank chart with no
 * explanation.
 */
export function getAdapter(): DesiChartsAdapter {
  if (!current) {
    throw new Error(
      "[desicharts] No adapter installed. Wrap the terminal in <DesiChartsProvider adapter={...}>, " +
        "or call setAdapter() before rendering. createDemoAdapter() runs against bundled data.",
    );
  }
  return current;
}

/** Whether an adapter is installed, for code that must not throw. */
export function hasAdapter(): boolean {
  return current !== null;
}

/** Notified whenever the adapter is replaced. */
export function onAdapterChange(listener: (adapter: DesiChartsAdapter) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Test seam. */
export function __clearAdapter(): void {
  current = null;
  listeners.clear();
}
