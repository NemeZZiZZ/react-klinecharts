import { useCallback, useEffect, useState } from "react";
import type { Chart, Nullable, PaneOptions } from "klinecharts";
import { useKLineChart } from "./useKLineChart";
import { useChartEvent } from "./useChartEvent";
import { useChartChange } from "./useChartChange";
import { shallowEqualObjects, shallowEqualObjectArrays } from "./shallowEqual";

type PaneState = Nullable<PaneOptions> | PaneOptions[];

/**
 * Snapshot a pane read: klinecharts mutates its internal pane options
 * objects in place (setPaneOptions, pane drags), so the returned references
 * never change — only their contents do. Cloning lets React's Object.is
 * comparison see the update, while the shallow-equality bailout keeps the
 * snapshot stable when nothing actually changed.
 */
function readPaneSnapshot(chart: Chart, id?: string): PaneState {
  const next = chart.getPaneOptions(id);
  if (id == null) {
    return (next as PaneOptions[]).map((pane) => ({ ...pane }));
  }
  return next ? { ...(next as PaneOptions) } : null;
}

function keepIfEqual(prev: PaneState, next: PaneState): PaneState {
  if (Array.isArray(next) || Array.isArray(prev)) {
    return shallowEqualObjectArrays(
      Array.isArray(prev) ? prev : [],
      Array.isArray(next) ? next : []
    )
      ? prev
      : next;
  }
  return shallowEqualObjects(prev, next) ? prev : next;
}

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
    setValue(readPaneSnapshot(chart, id));
  }, [chart, id]);

  const refresh = useCallback(() => {
    if (!chart) return;
    setValue((prev) => keepIfEqual(prev, readPaneSnapshot(chart, id)));
  }, [chart, id]);

  useChartEvent("onPaneDrag", refresh);
  useChartEvent("onVisibleRangeChange", refresh);
  useChartChange(refresh);

  return value;
}
