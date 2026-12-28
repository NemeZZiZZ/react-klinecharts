import type {
  Chart,
  ActionType,
  ActionCallback,
  DataLoader,
  KLineData,
} from "klinecharts";

/**
 * An in-memory Chart stub that records calls and supports action subscriptions.
 * Only the surface area exercised by the React wrapper is implemented.
 */
export interface MockChart extends Chart {
  /** Recorded calls to public setters, keyed by method name. */
  __calls: Record<string, unknown[][]>;
  /** Reset all recorded calls. */
  __reset(): void;
  /** Emit an action payload to all current subscribers. */
  __emit(type: ActionType, data?: unknown): void;
  /**
   * The array `getDataList()` returns. Like klinecharts' internal `_dataList`,
   * it is a single reference that realtime updates mutate in place.
   */
  __dataList: KLineData[];
  /**
   * Panes created through the wrapper. Like klinecharts' internal pane
   * options, these objects are mutated in place by pane operations.
   */
  __panes: Array<{ id: string; height?: number }>;
  /**
   * Drive the last loader passed to `setDataLoader` the way klinecharts does:
   * `getBars({ type: "init" })` replaces the data, then `subscribeBar`
   * appends or replaces the last bar in place. Never emits actions, mirroring
   * klinecharts >= 10.1.1 when the visible range stays the same.
   */
  __load(): void;
}

/**
 * Like klinecharts' `YAxisImp`: a live class instance whose methods sit on the
 * prototype, so spreading it into a plain object would lose them.
 */
class MockYAxis {
  constructor(public id: string) {}

  getRange() {
    return { from: 0, to: 100 };
  }
}

export function createMockChart(): MockChart {
  const calls: Record<string, unknown[][]> = {};
  const actions = new Map<ActionType, Set<ActionCallback>>();
  const dataList: KLineData[] = [
    {
      timestamp: 1,
      open: 1,
      high: 2,
      low: 0,
      close: 1,
      volume: 1,
    },
  ];
  // Panes and Y axes created through the wrapper, so getters reflect them.
  const panes: Array<{ id: string; height?: number }> = [];
  const yAxes: MockYAxis[] = [];
  let barSpace = 8;

  const record = (name: string) => (...args: unknown[]) => {
    (calls[name] ??= []).push(args);
    // Return sensible defaults matching the real return types.
    switch (name) {
      case "createIndicator":
        if (!panes.some((p) => p.id === "mock-pane-id")) {
          panes.push({ id: "mock-pane-id" });
        }
        return "mock-pane-id";
      case "removeIndicator": {
        const index = panes.findIndex((p) => p.id === "mock-pane-id");
        if (index !== -1) panes.splice(index, 1);
        return true;
      }
      case "createOverlay":
        return "mock-pane-id";
      case "createYAxis": {
        const id =
          (args[0] as { id?: string } | undefined)?.id ?? "mock-yAxis-id";
        if (!yAxes.some((a) => a.id === id)) yAxes.push(new MockYAxis(id));
        return "mock-yAxis-id";
      }
      case "getIndicators":
        // Mimic v10: createIndicator stores paneId/yAxisId on the indicator.
        return [
          {
            id: "mock-pane-id",
            paneId: "mock-pane-id",
            yAxisId: "mock-yAxis-id",
            name: "MA",
          },
        ];
      case "overrideIndicator": {
        // Mimic v10: overrideIndicator re-runs create-or-use for the
        // indicator's Y axis and can move the indicator to another pane.
        const value = args[0] as { yAxisId?: string } | undefined;
        const yAxisId = value?.yAxisId;
        if (yAxisId && !yAxes.some((a) => a.id === yAxisId)) {
          yAxes.push(new MockYAxis(yAxisId));
        }
        return true;
      }
      case "getVisibleRange":
        return { from: 0, to: 10, realFrom: 0, realTo: 10 };
      case "setBarSpace":
        barSpace = args[0] as number;
        return undefined;
      case "getBarSpace":
        return {
          bar: barSpace,
          halfBar: barSpace / 2,
          gapBar: barSpace / 4,
          halfGapBar: Math.floor(barSpace / 8),
        };
      case "getDataList":
        return dataList;
      case "getPaneOptions":
        // No id (or explicit undefined) → all panes (array). With an id → the
        // matching pane or null.
        return args[0] == null
          ? panes.map((p) => ({ ...p }))
          : (panes.find((p) => p.id === args[0]) ?? null);
      case "getYAxes":
        // A fresh array of the live instances, as klinecharts does.
        return [...yAxes];
      case "removeYAxis": {
        const id = (args[0] as { id?: string } | undefined)?.id;
        const index = yAxes.findIndex((a) => a.id === id);
        if (index !== -1) yAxes.splice(index, 1);
        return true;
      }
      default:
        return undefined;
    }
  };

  const chart = {
    id: "mock-chart",
    __calls: calls,
    __dataList: dataList,
    __panes: panes,
    __load() {
      const loader = calls.setDataLoader?.at(-1)?.[0] as DataLoader | undefined;
      if (!loader) return;
      const symbol = { ticker: "MOCK", pricePrecision: 2, volumePrecision: 0 };
      const period = { span: 1, type: "day" } as const;
      void loader.getBars({
        type: "init",
        timestamp: null,
        symbol,
        period,
        callback: (data) => {
          dataList.splice(0, dataList.length, ...data);
          loader.subscribeBar?.({
            symbol,
            period,
            callback: (bar) => {
              const last = dataList.at(-1);
              if (last && last.timestamp === bar.timestamp) {
                dataList[dataList.length - 1] = bar;
              } else {
                dataList.push(bar);
              }
            },
          });
        },
      });
    },
    __reset() {
      for (const k of Object.keys(calls)) delete calls[k];
      actions.clear();
    },
    __emit(type: ActionType, data?: unknown) {
      actions.get(type)?.forEach((cb) => cb(data));
    },
  } as unknown as MockChart;

  // Build method stubs for every Chart/Store method we care about.
  const methods: Array<keyof Chart> = [
    "setStyles",
    "getStyles",
    "setFormatter",
    "getFormatter",
    "setLocale",
    "getLocale",
    "setTimezone",
    "getTimezone",
    "setThousandsSeparator",
    "getThousandsSeparator",
    "setDecimalFold",
    "getDecimalFold",
    "setHotkey",
    "getHotkey",
    "getHotKey",
    "setLayoutOptions",
    "getLayoutOptions",
    "setSymbol",
    "getSymbol",
    "setPeriod",
    "getPeriod",
    "getDataList",
    "setOffsetRightDistance",
    "getOffsetRightDistance",
    "setMaxOffsetLeftDistance",
    "setMaxOffsetRightDistance",
    "setLeftMinVisibleBarCount",
    "setRightMinVisibleBarCount",
    "setBarSpace",
    "getBarSpace",
    "getVisibleRange",
    "setDataLoader",
    "overrideIndicator",
    "removeIndicator",
    "overrideOverlay",
    "removeOverlay",
    "setZoomEnabled",
    "isZoomEnabled",
    "setZoomAnchor",
    "getZoomAnchor",
    "setScrollEnabled",
    "isScrollEnabled",
    "resetData",
    "getDom",
    "getSize",
    "createIndicator",
    "getIndicators",
    "createOverlay",
    "getOverlays",
    "setPaneOptions",
    "createYAxis",
    "removeYAxis",
    "getYAxes",
    "overrideYAxis",
    "overrideXAxis",
    "getPaneOptions",
    "scrollByDistance",
    "scrollToRealTime",
    "scrollToDataIndex",
    "scrollToTimestamp",
    "zoomAtCoordinate",
    "zoomAtDataIndex",
    "zoomAtTimestamp",
    "convertToPixel",
    "convertFromPixel",
    "executeAction",
    "getConvertPictureUrl",
    "resize",
  ];

  for (const m of methods) {
    // @ts-expect-error — dynamic assignment onto the stub
    chart[m] = record(m as string);
  }

  // subscribeAction / unsubscribeAction need real behavior for event tests.
  chart.subscribeAction = ((type: ActionType, cb: ActionCallback) => {
    const set = actions.get(type) ?? new Set();
    set.add(cb);
    actions.set(type, set);
  }) as Chart["subscribeAction"];
  chart.unsubscribeAction = ((type: ActionType, cb?: ActionCallback) => {
    if (cb === undefined) {
      actions.delete(type);
    } else {
      actions.get(type)?.delete(cb);
    }
  }) as Chart["unsubscribeAction"];

  return chart;
}
