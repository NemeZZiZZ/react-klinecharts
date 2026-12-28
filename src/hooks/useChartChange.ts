import { useCallback, useContext, useEffect, useRef } from "react";
import { ChartChangeContext } from "../ChartChangeContext";

/**
 * Calls `callback` whenever the surrounding `<KLineChart>` reports a state
 * change through its internal notifier. Internal — not part of the public API.
 */
export function useChartChange(callback: () => void): void {
  const notifier = useContext(ChartChangeContext);
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    if (!notifier) return;
    return notifier.subscribe(() => callbackRef.current());
  }, [notifier]);
}

/** Returns a function that notifies chart-change subscribers. Internal. */
export function useNotifyChartChange(): () => void {
  const notifier = useContext(ChartChangeContext);
  return useCallback(() => notifier?.notify(), [notifier]);
}
