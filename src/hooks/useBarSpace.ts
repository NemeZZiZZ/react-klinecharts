import { useEffect, useState } from "react";
import type { BarSpace } from "klinecharts";
import { useKLineChart } from "./useKLineChart";
import { useChartEvent } from "./useChartEvent";
import { useChartChange } from "./useChartChange";

/**
 * Tracks the current bar spacing.
 *
 * klinecharts does not emit a dedicated "bar space changed" action, so this
 * hook re-reads on chart instance change, on zoom, on visible-range change
 * (resize, data load) and after `<KLineChart>` applies the `barSpace` prop or
 * delivers new data.
 *
 * @example
 * ```tsx
 * function BarSpaceInfo() {
 *   const bs = useBarSpace();
 *   return <span>{bs ? `${bs.bar}px / bar` : "—"}</span>;
 * }
 * ```
 */
export function useBarSpace(): BarSpace | null {
  const chart = useKLineChart();
  const [barSpace, setBarSpace] = useState<BarSpace | null>(null);

  useEffect(() => {
    setBarSpace(chart?.getBarSpace() ?? null);
  }, [chart]);

  const refresh = () => {
    setBarSpace(chart?.getBarSpace() ?? null);
  };

  useChartEvent("onZoom", refresh);
  useChartEvent("onVisibleRangeChange", refresh);
  useChartChange(refresh);

  return barSpace;
}
