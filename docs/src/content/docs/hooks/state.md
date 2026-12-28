---
title: State-tracking hooks
description: useCrosshair, useVisibleRange, useBarSpace, useDataList, usePane, useYAxes.
---

These hooks subscribe to chart actions and re-render the host component when the tracked value changes. They return `null` (or `[]`) before the chart has initialized.

## `useCrosshair()`

Tracks the current crosshair.

```tsx
function CrosshairInfo() {
  const crosshair = useCrosshair();
  if (!crosshair?.kLineData) return <span>Hover the chart</span>;
  return <span>{crosshair.kLineData.close}</span>;
}
```

Returns `Crosshair | null`. Re-renders on `onCrosshairChange`.

## `useVisibleRange()`

Tracks the visible data range.

```tsx
function RangeInfo() {
  const range = useVisibleRange();
  return <span>{range ? `${range.from}..${range.to}` : "—"}</span>;
}
```

Returns `VisibleRange | null`. Re-renders on `onVisibleRangeChange`.

## `useBarSpace()`

Tracks the current bar spacing. KlineCharts has no dedicated "bar space changed" action, so this re-reads on zoom (`onZoom`), when `<KLineChart>` applies the `barSpace` prop or receives new data, and on every visible-range change (resize).

```tsx
function BarSpaceInfo() {
  const bs = useBarSpace();
  return <span>{bs ? `${bs.bar}px / bar` : "—"}</span>;
}
```

Returns `BarSpace | null`.

## `useDataList()`

Tracks the chart's full data list. Re-renders whenever bars arrive through the `data` or `dataLoader` prop (initial load, scroll-back pagination, realtime updates), and on visible-range change.

```tsx
function LastClose() {
  const list = useDataList();
  const last = list?.[list.length - 1];
  return <span>{last ? last.close : "—"}</span>;
}
```

Returns `KLineData[] | null`. The returned value is a snapshot: a shallow copy of KlineCharts' list, kept stable (same reference) while its contents do not change — notifications that do not touch the data (scroll, zoom, pane drags) do not re-render. Mutating the returned array has no effect on the chart; the bar objects themselves are shared with the chart.

## `usePane()` / `usePane(id)`

Reads pane options.

- `usePane()` → `PaneOptions[]` (all panes).
- `usePane(id)` → `Nullable<PaneOptions>` (one pane, or `null` if not found).

```tsx
function PaneHeights() {
  const panes = usePane();
  return <span>{panes.length} panes</span>;
}

function CandlePaneHeight() {
  const opts = usePane("candle");
  return <span>{opts?.height ?? "auto"}</span>;
}
```

Re-renders after pane changes made through `<KLineChart.Indicator>` (including its `pane` option) or the `layoutOptions` prop, on `onPaneDrag`, on new data, and on `onVisibleRangeChange`.

## `useYAxes(filter?)`

Tracks the chart's Y axes (KlineCharts v10 multi-YAxis).

```tsx
function AxisCount() {
  const axes = useYAxes({ paneId: "candle" });
  return <span>{axes.length} axis(es)</span>;
}
```

Returns `YAxis[]` (empty before init). Re-renders after axis changes made through `<KLineChart.YAxis>`, `<KLineChart.Indicator>` or the `yAxis` / `layoutOptions` props, on new data, and on `onVisibleRangeChange`. Pass a `YAxisFilter` (`{ paneId?, id?, name? }`) to scope the query; omit it for all axes.

## Summary table

| Hook                   | Returns                                    | Re-renders on                       |
| ---------------------- | ------------------------------------------ | ----------------------------------- |
| `useCrosshair()`       | `Crosshair \| null`                        | `onCrosshairChange`                 |
| `useVisibleRange()`    | `VisibleRange \| null`                     | `onVisibleRangeChange`              |
| `useBarSpace()`        | `BarSpace \| null`                         | `onZoom`, `barSpace` prop, new data, `onVisibleRangeChange` |
| `useDataList()`        | `KLineData[] \| null`                      | new data, `onVisibleRangeChange`    |
| `usePane()` / `(id)`   | `PaneOptions[]` or `Nullable<PaneOptions>` | declarative changes, `onPaneDrag`, new data, `onVisibleRangeChange` |
| `useYAxes(filter?)`    | `YAxis[]`                                  | declarative changes, new data, `onVisibleRangeChange` |

Changes made imperatively on the `Chart` instance (e.g. `chart.createIndicator()`, `chart.setDataLoader()`) are only picked up when they also change the visible range.
