import { createContext } from "react";
import type { DataLoader } from "klinecharts";

/**
 * Internal signal for chart state changes that klinecharts does not report
 * through an action (data ticks, indicator/axis/pane changes made by the
 * declarative API). Kept in a separate, stable context so notifications do
 * not re-render every consumer of `KLineChartContext`.
 */
export interface ChartChangeNotifier {
  subscribe(listener: () => void): () => void;
  notify(): void;
}

export function createChartChangeNotifier(): ChartChangeNotifier {
  const listeners = new Set<() => void>();
  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    notify() {
      for (const listener of Array.from(listeners)) listener();
    },
  };
}

export const ChartChangeContext = createContext<ChartChangeNotifier | null>(
  null
);

/**
 * Wraps a data loader so every batch of bars it delivers (initial load,
 * pagination, realtime ticks) triggers `notify` after klinecharts applied it.
 *
 * The wrapper is a plain object: own/prototype properties of a class-based
 * loader are not carried over. klinecharts only ever calls the three
 * `DataLoader` methods, so this is safe. Notification happens in a `finally`
 * block: klinecharts applies the bars inside the callback before any error it
 * may throw, so subscribers must be told even on a failed callback.
 */
export function withChangeNotifications(
  loader: DataLoader,
  notify: () => void
): DataLoader {
  const wrapped: DataLoader = {
    getBars: (params) =>
      loader.getBars({
        ...params,
        callback: (data, more) => {
          try {
            params.callback(data, more);
          } finally {
            notify();
          }
        },
      }),
  };
  if (loader.subscribeBar) {
    wrapped.subscribeBar = (params) =>
      loader.subscribeBar?.({
        ...params,
        callback: (data) => {
          try {
            params.callback(data);
          } finally {
            notify();
          }
        },
      });
  }
  if (loader.unsubscribeBar) {
    wrapped.unsubscribeBar = (params) => loader.unsubscribeBar?.(params);
  }
  return wrapped;
}
