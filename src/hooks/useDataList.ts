import { useEffect, useState } from "react";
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
 * The returned array is a snapshot copy: klinecharts updates its own list in
 * place for realtime ticks, so every change yields a new array. Mutating it
 * has no effect on the chart.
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

  const refresh = () => {
    setDataList(chart ? chart.getDataList().slice() : null);
  };

  useEffect(() => {
    setDataList(chart ? chart.getDataList().slice() : null);
  }, [chart]);

  useChartChange(refresh);
  // Also covers data applied outside the props, e.g. a loader set through
  // `chart.setDataLoader` directly, whenever it moves the visible range.
  useChartEvent("onVisibleRangeChange", refresh);

  return dataList;
}
