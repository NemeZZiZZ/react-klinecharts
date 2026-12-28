import { useEffect, useState } from "react";
import type { Nullable, PaneOptions } from "klinecharts";
import { useKLineChart } from "./useKLineChart";
import { useChartEvent } from "./useChartEvent";
import { useChartChange } from "./useChartChange";

/**
 * Reads pane options from the chart.
 *
 * - If `id` is provided, returns the options for that pane (or `null` if it
 *   does not exist).
 * - Otherwise returns the array of all pane options.
 *
 * The hook re-reads on chart instance change, after pane-affecting operations
 * made through the declarative API (`<KLineChart.Indicator>`, its `pane`
 * option, the `layoutOptions` prop), after a pane drag, after new data arrives
 * and on visible-range change.
 *
 * @example
 * ```tsx
 * function PaneHeights() {
 *   const panes = usePane();
 *   // panes is PaneOptions[]
 * }
 *
 * function CandlePaneHeight() {
 *   const opts = usePane("candle");
 *   return <span>{opts?.height ?? "auto"}</span>;
 * }
 * ```
 */
export function usePane(): PaneOptions[];
export function usePane(id: string): Nullable<PaneOptions>;
export function usePane(id?: string): Nullable<PaneOptions> | PaneOptions[] {
  const chart = useKLineChart();
  const [value, setValue] = useState<Nullable<PaneOptions> | PaneOptions[]>(
    id == null ? [] : null
  );

  useEffect(() => {
    if (!chart) {
      setValue(id == null ? [] : null);
      return;
    }
    setValue(chart.getPaneOptions(id));
  }, [chart, id]);

  const refresh = () => {
    if (!chart) return;
    setValue(chart.getPaneOptions(id));
  };

  useChartEvent("onPaneDrag", refresh);
  useChartEvent("onVisibleRangeChange", refresh);
  useChartChange(refresh);

  return value;
}
