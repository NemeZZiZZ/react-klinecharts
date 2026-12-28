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
          params.callback(data, more);
          notify();
        },
      }),
  };
  if (loader.subscribeBar) {
    wrapped.subscribeBar = (params) =>
      loader.subscribeBar?.({
        ...params,
        callback: (data) => {
          params.callback(data);
          notify();
        },
      });
  }
  if (loader.unsubscribeBar) {
    wrapped.unsubscribeBar = (params) => loader.unsubscribeBar?.(params);
  }
  return wrapped;
}
