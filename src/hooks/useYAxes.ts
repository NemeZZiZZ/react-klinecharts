import { useCallback, useEffect, useState } from "react";
import type { YAxis, YAxisFilter } from "klinecharts";
import { useKLineChart } from "./useKLineChart";
import { useChartEvent } from "./useChartEvent";
import { useChartChange } from "./useChartChange";

/**
 * Tracks the chart's Y axes.
 *
 * Reads `chart.getYAxes(filter)` and re-reads after axis-affecting operations
 * made through the declarative API (`<KLineChart.Indicator>`,
 * `<KLineChart.YAxis>`, the `yAxis` / `layoutOptions` props), after new data
 * arrives and on visible-range change. Returns an empty array before the chart
 * initializes.
 *
 * The array is new on every re-read, but its items are the chart's own live
 * axis instances, so methods such as `getRange()` work on them.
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
    setAxes(chart.getYAxes(filter ?? {}));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chart, filterKey]);

  // Axes are class instances mutated in place: they cannot be cloned without
  // losing their methods, nor compared to detect a change. Rely on getYAxes()
  // returning a new array to re-render on every notification.
  const refresh = useCallback(() => {
    if (!chart) return;
    setAxes(chart.getYAxes(filter ?? {}));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chart, filterKey]);

  useChartEvent("onVisibleRangeChange", refresh);
  useChartChange(refresh);

  return axes;
}
