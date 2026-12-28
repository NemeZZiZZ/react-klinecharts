# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.3] - 2026-12-28

### Fixed
- State hooks no longer depend on `onVisibleRangeChange` as a generic "something changed" signal. klinecharts 10.1.1 only emits it when the visible range actually changes (upstream #913), so `useDataList`, `useBarSpace`, `usePane` and `useYAxes` could go stale. `<KLineChart>` now notifies them through an internal signal:
  - `useDataList` re-reads after every batch delivered through the `data` / `dataLoader` props (initial load, pagination, realtime ticks) and returns a fresh copy, so realtime ticks that klinecharts applies in place (`push` / replace last bar) re-render too.
  - `useBarSpace` re-reads on `onZoom` and after the `barSpace` prop is applied.
  - `usePane` re-reads after `<KLineChart.Indicator>` mounts/unmounts or changes its pane options, after the `layoutOptions` prop is applied, and on `onPaneDrag`.
  - `useYAxes` re-reads after `<KLineChart.YAxis>` / `<KLineChart.Indicator>` axis changes and after the `yAxis` / `layoutOptions` props are applied.
  - All four still re-read on `onVisibleRangeChange`. Changes made imperatively on the `Chart` instance are only picked up when they also change the visible range.
- `usePane` returns cloned snapshots. klinecharts mutates its pane options objects in place, so `usePane(id)` got the same reference back and React skipped the re-render even after a pane drag.
- `useIndicator` notifies the change signal after `overrideIndicator`: a declarative indicator update can move the indicator to another pane or create/replace its Y axis, which previously left `usePane` / `useYAxes` stale.
- The data-loader wrapper notifies even when the batch callback klinecharts passes in throws — the bars are applied before the error, so subscribers must not miss them.
- `TypedActionCallback<T>` no longer fails to resolve for action types that a newer klinecharts adds before `ActionPayloadMap` knows about them; such callbacks receive `unknown`.

### Changed
- `useDataList`, `useBarSpace` and `usePane` keep their previous snapshot when a re-read returns an unchanged value, so notifications that do not touch the tracked value (scroll, zoom, unrelated data ticks) no longer re-render their consumers. `useDataList` keeps the same array reference until a bar is actually added or replaced (klinecharts replaces bars by reference on updates). `useYAxes` returns the live axis instances, whose changes cannot be detected, so it re-renders on every notification.
- Bumped `klinecharts` to `^10.1.1` (root + docs). Upstream change: `onVisibleRangeChange` is deduplicated and fires only when `from` / `to` / `realFrom` / `realTo` change.
- README hook reference now describes the actual re-render triggers of the state hooks (previously it still pointed everything at `onVisibleRangeChange`).
- Made the test mock stateful (data list mutated in place, data loader replay via `__load()`, panes, Y axes, bar space) to cover change tracking without `onVisibleRangeChange`.

## [1.0.2] - 2026-10-17

### Added
- New reactive prop `layoutOptions?: DeepPartial<Layout>` on `<KLineChart>`, forwarded to the new klinecharts 10.1.0 `setLayoutOptions()` instance method (updates default layout options after initialization). Documented in the props reference; the matching `getLayoutOptions()` is available on the chart instance via `ref` / `useKLineChart`.

### Changed
- Bumped `klinecharts` to `^10.1.0` (root + docs). No breaking API changes. Upstream additions: `setLayoutOptions()` / `getLayoutOptions()` instance methods, and callbacks (`CompareColorCallback`) for dynamically assigning colors to candlesticks, indicator OHLC bars, and last-price lines/labels — the color-callback types flow through transparently via `export * from "klinecharts"`. Upstream optimizations and fixes: time-axis tick generation now selects and caches ticks by time hierarchy (display stability + scrolling performance); fixes for `scrollByDistance` conflicting with an active fling-scroll animation, axis scrolling/scaling stopping when the pointer leaves the axis while dragging, rapid-click sequence detection, logarithmic y-axis labels and coordinate conversion for ranges containing negative/zero/sub-1 prices, and duplicate overlay y-axis labels on non-default axes in multi-axis panes.
- Updated `minimumReleaseAgeExclude` in `pnpm-workspace.yaml` to `klinecharts@10.1.0` so fresh upstream releases pass the CI install policy.
- Expanded the test mock (`mockChart.ts`) with `setLayoutOptions` / `getLayoutOptions` stubs, and covered the `layoutOptions` prop forwarding in the reactive-props test.

## [1.0.1] - 2026-08-01

### Changed
- Bumped `klinecharts` to `^10.0.1` (root + docs). The 10.0.1 release is a bugfix/quality release — no breaking API changes. Upstream improvements include smoother mobile inertial scrolling, better touch handling (prevents page scrolling/browser gestures while dragging), area chart ripple lifecycle fixes, and canvas rendering scheduling/DPR handling. Bug fixes cover the built-in `PVT` indicator formula, `rgbToHex` channel handling, `hsla`/transparent color regex validation, and declaration-file builds.
- The only type-level change upstream is an internal refactor of `IndicatorFigureStyle` (extracted `IndicatorFigureStyleBase`), which the wrapper does not reference directly, so `export * from "klinecharts"` continues to forward it transparently.
- Removed the stale `docs/pnpm-lock.yaml`; the docs project is a workspace member governed by the root `pnpm-lock.yaml`.

## [1.0.0] - 2026-07-11

First stable release. Targets the klinecharts **10.0.0** stable release and ships a full Starlight documentation site.

### Breaking
- Upgraded to the klinecharts **10.0.0** stable release. The `createIndicator` instance API changed from `createIndicator(value, options)` to `createIndicator(value, isStack)` — `paneId`/`yAxisId` are now properties of the `IndicatorCreate` value itself. `useIndicator` was rewritten accordingly.
- `useIndicator` now returns the **indicator id** instead of the pane id (klinecharts v10 returns an indicator id from `createIndicator`).
- The `pane` / `paneOptions` options of `<KLineChart.Indicator>` / `useIndicator` are now `Partial<PaneOptions>` (applied via `setPaneOptions`) to match the new klinecharts v10 `setPaneOptions` signature. This restores the `pane={{ height: 80 }}` shorthand that became invalid after the `PaneOptions` type gained required fields.

### Added
- New `<KLineChart.YAxis>` declarative sub-component and `useYAxis(options)` hook for managing standalone Y axes, leveraging klinecharts v10's multi-YAxis support (`createYAxis` / `removeYAxis`).
- New `useYAxes(filter?)` reactive hook that reads `chart.getYAxes()` and re-renders on visible-range change (mirrors `usePane`).

### Changed
- Bumped `klinecharts` to `^10.0.0`.
- `useIndicator` now applies the `pane` option live via `setPaneOptions` (targeting the indicator's pane id) and the `yAxis` option via `overrideYAxis` (since `createIndicator` already creates the axis, `createYAxis` would be a no-op). Recreating the indicator only triggers on identity changes (`name`, `isStack`, `pane.id`), not on pane-option tweaks.
- Expanded the test mock (`mockChart.ts`) with `createYAxis`, `removeYAxis`, `getYAxes`, and a realistic `getIndicators` stub so the indicator pane/yAxis wiring can be exercised in tests.

### Documentation
- Added a full **Starlight** documentation site in `docs/` (28 pages: getting started, guides, component & hook reference). It includes a live, interactive chart demo migrated from the old `example/` app.
- Removed the standalone `example/` Vite app — its demo now lives in the docs site (`docs/src/components/demo/`).
- Removed the dead duplicate `UseIndicatorOptions` / `UseOverlayOptions` interfaces from `src/types.ts` (the canonical versions live next to their hooks).

## [0.3.0] - 2026-07-07

### Breaking
- Renamed the `onScroll` prop to `onChartScroll`. The old name collided with the native DOM `onScroll` handler that is passed through to the container element. The chart scroll action is unaffected; only the React callback prop changed.

### Added
- Strongly typed event callbacks. `onCrosshairChange` now receives a `Crosshair`, `onCandleBarClick` a `KLineData`, `onZoom`/`onChartScroll` their `{ scale }`/`{ distance }` payloads, etc. Exposed `ActionPayloadMap` and `TypedActionCallback<T>` helper types.
- New reactive props: `hotkey` (`setHotkey`), `xAxis` (`overrideXAxis`), `yAxis` (`overrideYAxis`).
- New hooks: `useCrosshair`, `useVisibleRange`, `useBarSpace`, `useDataList`, `usePane` for reactive chart state.
- `subscribeChartAction(chart, type, handler)` internal helper exported for advanced consumers.
- `<KLineChart.Widget>` now retries resolving the target DOM node on the next animation frame when the pane is not laid out yet.
- Vitest smoke test suite covering lifecycle (incl. StrictMode), reactive props, hooks, typed events, and indicator/overlay lifecycle.

### Fixed
- `data` prop no longer recreates the internal data loader wrapper on every render; the array identity is now the effect dependency and `more` is passed as `{ forward: false, backward: false }`.
- `zoomAnchor` is now forwarded to klinecharts unchanged instead of imposing default `{ main: "cursor", xAxis: "cursor" }` values.
- `useIndicator` / `useOverlay` no longer issue a redundant `overrideIndicator` / `overrideOverlay` call immediately after creation.
- `useIndicator` now recreates the indicator when `pane` or `yAxis` change (klinecharts has no API to reassign them post-creation).
- Removed a dead StrictMode guard and the redundant external `ResizeObserver` (klinecharts v10 manages its own).
- `useChartEvent` callback parameter is now typed via `TypedActionCallback<T>`.

### Changed
- Cleaned up duplicate type re-exports in `src/types.ts` (now only defines React-specific types; klinecharts types still flow through `export * from "klinecharts"`).
- Removed unused dev dependencies (`@typescript-eslint/eslint-plugin`, `@typescript-eslint/parser`).
- Dropped the `prepare: npm run build` script so `pnpm install` no longer triggers a full build in CI.
- `tsconfig.json` now type-checks `tests/` as well; raised `lib` to `ES2022`.

## [0.2.1] - 2026-06-24

### Changed
- Bumped `klinecharts` to `^10.0.0-beta3`. No public API changes in this wrapper.

### Note
- klinecharts `beta3` adjusts the **RSI** indicator calculation, so RSI values may differ from `beta2`. It also adds custom hot keys and a continuous drawing mode (with a built-in `brush` tool), plus fixes for overlay scrolling, `createOverlay` restoration, backward data-loading callbacks, and the `resize` method.

## [0.2.0] - 2026-06-01

### Changed
- Bumped `klinecharts` to `^10.0.0-beta2`.
- Aligned `createIndicator` usage with the new v10 signature `createIndicator(value, options)`, where `isStack`, `pane`, and `yAxis` are grouped into a single options object.
- Renamed the `<KLineChart.Indicator>` / `useIndicator` `paneOptions` prop to `pane` to match KLineCharts v10. The old `paneOptions` name still works as a deprecated alias.

### Added
- `yAxis` (`YAxisOverride`) option on `<KLineChart.Indicator>` / `useIndicator` for per-indicator Y axis overrides.

## [0.1.0] - Initial Public Offering (2026-03-02)

### Added
- `<KLineChart>` core component for wrapping `klinecharts` v10 beta API.
- Support for declarative simple data using the `data: KLineData[]` prop.
- Declarative sub-components for dynamic chart composition: `<KLineChart.Indicator>`, `<KLineChart.Overlay>`, and `<KLineChart.Widget>`.
- React Hooks for imperative instances (`useKLineChart`), event subscriptions (`useChartEvent`).
- Independent UI lifecycle management utilizing React `useId()` for preventing excessive redrawing.
- Re-exports of all underlying TypeScript interfaces and typings from `klinecharts`.

### Fixed
- Action subscriptions lifecycle preventing early returns explicitly dropping callbacks.
- Hook dependency loops regenerating overly aggressive chart components upon parameter override natively.
