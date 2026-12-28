import { useCallback, useEffect, useState } from "react";
import type { KLineData } from "klinecharts";
import { useKLineChart } from "./useKLineChart";
import { useChartEvent } from "./useChartEvent";
import { useChartChange } from "./useChartChange";

/**
 * Tracks the chart's full data list.
 *
 * Re-renders the host component whenever the data changes (initial load,
 * scroll-back pagination, realtime update) delivered through the `data` or
 * `dataLoader` prop of `<KLineChart>`. Returns `null` before the chart has
 * been initialized.
 *
 * The returned value is a snapshot: a shallow copy of klinecharts' list,
 * kept stable (same reference) while its contents do not change. Mutating
 * the returned array has no effect on the chart; the bar objects themselves
 * are shared with the chart.
 *
 * @example
 * ```tsx
 * function LastClose() {
 *   const list = useDataList();
 *   const last = list?.[list.length - 1];
 *   return <span>{last ? last.close : "—"}</span>;
 * }
 * ```
 */
export function useDataList(): KLineData[] | null {
  const chart = useKLineChart();
  const [dataList, setDataList] = useState<KLineData[] | null>(null);

  // Identity-preserving refresh: klinecharts replaces bars by reference on
  // updates, so element identity is an exact change test. This keeps the
  // snapshot stable across notifications that do not touch the data
  // (scroll, zoom, pane drags) instead of copying on every single one.
  const refresh = useCallback(() => {
    setDataList((prev) => {
      if (!chart) return prev === null ? prev : null;
      const next = chart.getDataList();
      const unchanged =
        prev !== null &&
        prev.length === next.length &&
        next.every((bar, index) => prev[index] === bar);
      return unchanged ? prev : next.slice();
    });
  }, [chart]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useChartChange(refresh);
  // Also covers data applied outside the props, e.g. a loader set through
  // `chart.setDataLoader` directly, whenever it moves the visible range.
  useChartEvent("onVisibleRangeChange", refresh);

  return dataList;
}
