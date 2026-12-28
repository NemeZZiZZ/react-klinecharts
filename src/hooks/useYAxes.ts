import { useCallback, useEffect, useState } from "react";
import type { YAxis, YAxisFilter } from "klinecharts";
import { useKLineChart } from "./useKLineChart";
import { useChartEvent } from "./useChartEvent";
import { useChartChange } from "./useChartChange";
import { shallowEqualObjectArrays } from "./shallowEqual";

/**
 * Tracks the chart's Y axes.
 *
 * Reads `chart.getYAxes(filter)` and re-reads after axis-affecting operations
 * made through the declarative API (`<KLineChart.Indicator>`,
 * `<KLineChart.YAxis>`, the `yAxis` / `layoutOptions` props), after new data
 * arrives and on visible-range change. Returns an empty array before the chart
 * initializes.
 *
 * @example
 * ```tsx
 * function AxisList() {
 *   const axes = useYAxes({ paneId: "candle" });
 *   return <span>{axes.map((a) => a.id).join(", ")}</span>;
 * }
 * ```
 */
export function useYAxes(filter?: YAxisFilter): YAxis[] {
  const chart = useKLineChart();
  const [axes, setAxes] = useState<YAxis[]>([]);

  const filterKey = filter ? JSON.stringify(filter) : "";

  useEffect(() => {
    if (!chart) {
      setAxes([]);
      return;
    }
    setAxes(chart.getYAxes(filter ?? {}).map((axis) => ({ ...axis })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chart, filterKey]);

  // Snapshot copies: klinecharts may hand back its internal axis objects,
  // which it mutates in place. Cloning makes updates observable; the
  // shallow-equality bailout keeps the snapshot stable when nothing changed.
  const refresh = useCallback(() => {
    if (!chart) return;
    setAxes((prev) => {
      const next = chart.getYAxes(filter ?? {}).map((axis) => ({ ...axis }));
      return shallowEqualObjectArrays(prev, next) ? prev : next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chart, filterKey]);

  useChartEvent("onVisibleRangeChange", refresh);
  useChartChange(refresh);

  return axes;
}
