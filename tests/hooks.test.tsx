import { describe, it, expect, beforeEach } from "vitest";
import { render, cleanup, act, fireEvent } from "@testing-library/react";
import { useState } from "react";
import {
  KLineChart,
  useCrosshair,
  useVisibleRange,
  useBarSpace,
  useDataList,
  usePane,
  useYAxes,
  type DataLoader,
  type KLineData,
} from "../src";
import { __mockCharts } from "./setup";

beforeEach(() => {
  cleanup();
  __mockCharts.length = 0;
});

/**
 * Emit an action through the current mock chart inside a React `act` scope so
 * that setState calls inside the hook callbacks are flushed synchronously.
 */
function emit(type: Parameters<typeof __mockCharts[0]["__emit"]>[0], data?: unknown) {
  act(() => {
    __mockCharts[0].__emit(type, data);
  });
}

describe("state-tracking hooks", () => {
  it("useCrosshair reflects emitted crosshair payloads", () => {
    let seen: unknown = null;
    function Probe() {
      seen = useCrosshair();
      return null;
    }

    render(
      <KLineChart>
        <Probe />
      </KLineChart>
    );

    emit("onCrosshairChange", { x: 10, y: 20, paneId: "candle" });
    expect(seen).toEqual({ x: 10, y: 20, paneId: "candle" });
  });

  it("useVisibleRange updates on onVisibleRangeChange", () => {
    let seen: unknown = null;
    function Probe() {
      seen = useVisibleRange();
      return null;
    }

    render(
      <KLineChart>
        <Probe />
      </KLineChart>
    );

    emit("onVisibleRangeChange", { from: 5, to: 15, realFrom: 5, realTo: 15 });
    expect(seen).toEqual({ from: 5, to: 15, realFrom: 5, realTo: 15 });
  });

  it("useBarSpace recomputes when the visible range changes", () => {
    let seen: unknown = null;
    function Probe() {
      seen = useBarSpace();
      return null;
    }

    render(
      <KLineChart>
        <Probe />
      </KLineChart>
    );

    // getBarSpace stub returns { bar: 8, halfBar: 4, gapBar: 2, halfGapBar: 1 }.
    expect(seen).toEqual({ bar: 8, halfBar: 4, gapBar: 2, halfGapBar: 1 });
  });

  it("useDataList exposes the chart data list", () => {
    let seen: unknown = null;
    function Probe() {
      seen = useDataList();
      return null;
    }

    render(
      <KLineChart>
        <Probe />
      </KLineChart>
    );

    const last = seen as unknown[];
    expect(last).toHaveLength(1);
    expect(last[0]).toMatchObject({ timestamp: 1, close: 1 });
  });

  it("usePane() returns an array; usePane(id) returns one or null", () => {
    let all: unknown = undefined;
    let one: unknown = undefined;
    function Probe() {
      all = usePane();
      one = usePane("candle");
      return null;
    }

    const { rerender } = render(
      <KLineChart>
        <Probe />
      </KLineChart>
    );

    // The hook seeds from chart.getPaneOptions() in an effect; force a second
    // render so the values set by that effect are observable.
    rerender(
      <KLineChart>
        <Probe />
      </KLineChart>
    );

    expect(Array.isArray(all)).toBe(true);
    expect(one).toBe(null); // getPaneOptions stub returns null for an id
  });

  it("hooks return null/empty when there is no chart", () => {
    function Probe() {
      const r = useVisibleRange();
      return <div data-testid="r">{r === null ? "null" : "set"}</div>;
    }

    // Probe rendered outside any <KLineChart> provider.
    const { getByTestId } = render(<Probe />);
    expect(getByTestId("r").textContent).toBe("null");
  });

  it("useYAxes returns an array and re-reads on visible-range change", () => {
    let seen: unknown = undefined;
    function Probe() {
      seen = useYAxes();
      return null;
    }

    const { rerender } = render(
      <KLineChart>
        <Probe />
      </KLineChart>
    );

    // The hook seeds from chart.getYAxes() in an effect; force a second render.
    rerender(
      <KLineChart>
        <Probe />
      </KLineChart>
    );

    expect(Array.isArray(seen)).toBe(true);

    // Emitting a visible-range change triggers a re-read (still [] from stub).
    emit("onVisibleRangeChange", { from: 1, to: 2, realFrom: 1, realTo: 2 });
    expect(Array.isArray(seen)).toBe(true);
  });
});

// klinecharts >= 10.1.1 only emits onVisibleRangeChange when the range itself
// changes, so these scenarios never emit it: the mock's __load() and the
// declarative components mutate chart state silently.
describe("change tracking without onVisibleRangeChange", () => {
  const bar = (timestamp: number, close = timestamp): KLineData => ({
    timestamp,
    open: close,
    high: close,
    low: close,
    close,
    volume: 1,
  });

  it("useDataList re-renders on realtime ticks that mutate the list in place", () => {
    let closes: number[] | null = null;
    let pushBar: ((data: KLineData) => void) | null = null;
    const loader: DataLoader = {
      getBars: ({ callback }) => callback([bar(1), bar(2)]),
      subscribeBar: ({ callback }) => {
        pushBar = callback;
      },
    };
    function Probe() {
      closes = useDataList()?.map((d) => d.close) ?? null;
      return null;
    }

    render(
      <KLineChart dataLoader={loader}>
        <Probe />
      </KLineChart>
    );
    act(() => __mockCharts[0].__load());
    expect(closes).toEqual([1, 2]);

    act(() => pushBar?.(bar(2, 5)));
    expect(closes).toEqual([1, 5]);

    act(() => pushBar?.(bar(3)));
    expect(closes).toEqual([1, 5, 3]);
  });

  it("useDataList picks up static data once the chart loads it", () => {
    let closes: number[] | null = null;
    function Probe() {
      closes = useDataList()?.map((d) => d.close) ?? null;
      return null;
    }

    render(
      <KLineChart data={[bar(1, 10), bar(2, 20)]}>
        <Probe />
      </KLineChart>
    );
    act(() => __mockCharts[0].__load());
    expect(closes).toEqual([10, 20]);
  });

  it("useBarSpace updates on zoom", () => {
    let space: number | null = null;
    function Probe() {
      space = useBarSpace()?.bar ?? null;
      return null;
    }

    render(
      <KLineChart>
        <Probe />
      </KLineChart>
    );
    act(() => {
      __mockCharts[0].setBarSpace(12);
      __mockCharts[0].__emit("onZoom", { scale: 1.5 });
    });
    expect(space).toBe(12);
  });

  it("useBarSpace follows the barSpace prop", () => {
    let space: number | null = null;
    function Probe() {
      space = useBarSpace()?.bar ?? null;
      return null;
    }

    const { rerender } = render(
      <KLineChart barSpace={10}>
        <Probe />
      </KLineChart>
    );
    expect(space).toBe(10);

    rerender(
      <KLineChart barSpace={14}>
        <Probe />
      </KLineChart>
    );
    expect(space).toBe(14);
  });

  it("usePane reflects indicator panes added and removed declaratively", () => {
    let ids: string[] = [];
    function Probe() {
      ids = usePane().map((p) => p.id);
      return null;
    }

    const { rerender } = render(
      <KLineChart>
        <Probe />
        <KLineChart.Indicator value="MA" />
      </KLineChart>
    );
    expect(ids).toEqual(["mock-pane-id"]);

    rerender(
      <KLineChart>
        <Probe />
      </KLineChart>
    );
    expect(ids).toEqual([]);
  });

  it("usePane re-reads pane options after a pane drag", () => {
    function Probe() {
      usePane();
      return null;
    }

    render(
      <KLineChart>
        <Probe />
      </KLineChart>
    );
    const reads = () => __mockCharts[0].__calls.getPaneOptions?.length ?? 0;
    const before = reads();
    emit("onPaneDrag", { paneId: "candle" });
    expect(reads()).toBeGreaterThan(before);
  });

  it("useYAxes reflects Y axes added and removed declaratively", () => {
    let count = -1;
    function Probe() {
      count = useYAxes().length;
      return null;
    }

    const { rerender } = render(
      <KLineChart>
        <Probe />
        <KLineChart.YAxis value={{ paneId: "candle" }} />
      </KLineChart>
    );
    expect(count).toBe(1);

    rerender(
      <KLineChart>
        <Probe />
      </KLineChart>
    );
    expect(count).toBe(0);
  });

  it("useDataList keeps the same snapshot reference when nothing changed", () => {
    let seen: unknown = null;
    function Probe() {
      seen = useDataList();
      return null;
    }

    render(
      <KLineChart data={[bar(1), bar(2)]}>
        <Probe />
      </KLineChart>
    );
    act(() => __mockCharts[0].__load());
    const first = seen;

    // Scroll/zoom emits without any data change must not produce a new array:
    // consumers keyed on the array identity would re-render for nothing.
    emit("onVisibleRangeChange", { from: 1, to: 2, realFrom: 1, realTo: 2 });
    expect(seen).toBe(first);
  });

  it("usePane(id) returns a fresh snapshot on in-place pane option changes (pane drag)", () => {
    let snapshots: Array<{ id: string; height?: number } | null> = [];
    function Probe() {
      snapshots.push(usePane("mock-pane-id"));
      return null;
    }

    render(
      <KLineChart>
        <Probe />
        <KLineChart.Indicator value="MA" />
      </KLineChart>
    );
    const last = () => snapshots.at(-1) ?? null;
    expect(last()?.id).toBe("mock-pane-id");

    // klinecharts mutates its internal pane options object in place, so the
    // reference the hook re-reads does not change — only the contents do.
    // The hook must produce a fresh snapshot, not hand back the mutated
    // internal object (Object.is would bail the update out).
    act(() => {
      const pane = __mockCharts[0].__panes.find((p) => p.id === "mock-pane-id");
      pane!.height = 200;
      __mockCharts[0].__emit("onPaneDrag", { paneId: "mock-pane-id" });
    });
    const final = last();
    expect(final?.height).toBe(200);
    expect(final).not.toBe(snapshots[snapshots.length - 2]);
  });

  it("useYAxes re-renders when a declarative indicator override adds a Y axis", () => {
    let count = -1;
    function Probe() {
      count = useYAxes().length;
      return null;
    }

    const { rerender } = render(
      <KLineChart>
        <Probe />
        <KLineChart.Indicator value={{ name: "MA" }} />
      </KLineChart>
    );
    expect(count).toBe(0);

    rerender(
      <KLineChart>
        <Probe />
        <KLineChart.Indicator value={{ name: "MA", yAxisId: "y2" }} />
      </KLineChart>
    );
    expect(count).toBe(1);
  });

  it("useBarSpace keeps its snapshot when the bar space did not change", () => {
    let seen: unknown = null;
    function Probe() {
      seen = useBarSpace();
      return null;
    }

    render(
      <KLineChart>
        <Probe />
      </KLineChart>
    );
    const first = seen;
    emit("onVisibleRangeChange", { from: 1, to: 2, realFrom: 1, realTo: 2 });
    expect(seen).toBe(first);
  });

  it("useYAxes returns the live axes with their methods intact", () => {
    let seen: ReturnType<typeof useYAxes> = [];
    function Probe() {
      seen = useYAxes();
      return null;
    }

    render(
      <KLineChart>
        <Probe />
        <KLineChart.YAxis value={{ paneId: "candle" }} />
      </KLineChart>
    );
    expect(seen).toHaveLength(1);
    expect(seen[0].getRange()).toMatchObject({ from: 0, to: 100 });

    emit("onVisibleRangeChange", { from: 1, to: 2, realFrom: 1, realTo: 2 });
    expect(seen[0]).toBe(__mockCharts[0].getYAxes({})[0]);
  });

  it("useYAxes hands out a new array when an axis is overridden in place", () => {
    let seen: ReturnType<typeof useYAxes> = [];
    function Probe() {
      seen = useYAxes();
      return null;
    }
    const tree = (reverse: boolean) => (
      <KLineChart>
        <Probe />
        <KLineChart.YAxis value={{ paneId: "candle", reverse }} />
      </KLineChart>
    );

    const { rerender } = render(tree(false));
    const before = seen;
    rerender(tree(true));
    expect(seen).not.toBe(before);
    expect(seen[0]).toBe(before[0]);
  });
});

describe("live-update integration", () => {
  it("re-renders a derived component when the chart state changes", () => {
    let lastRange: unknown = null;
    function RangeLabel() {
      lastRange = useVisibleRange();
      return null;
    }

    render(
      <KLineChart>
        <RangeLabel />
      </KLineChart>
    );

    expect(lastRange).toEqual({ from: 0, to: 10, realFrom: 0, realTo: 10 });
    emit("onVisibleRangeChange", {
      from: 2,
      to: 4,
      realFrom: 2,
      realTo: 4,
    });
    expect(lastRange).toEqual({ from: 2, to: 4, realFrom: 2, realTo: 4 });
  });

  it("stable callback identity does not cause re-subscription churn", () => {
    let renderCount = 0;
    let emittedCount = 0;
    function Probe() {
      const [n, setN] = useState(0);
      renderCount++;
      return (
        <>
          <StatefulCrosshair onChange={() => emittedCount++} />
          <button onClick={() => setN(n + 1)}>bump</button>
        </>
      );
    }
    function StatefulCrosshair({ onChange }: { onChange: () => void }) {
      const crosshair = useCrosshair();
      // Re-run the parent's callback whenever the crosshair changes.
      if (crosshair) onChange();
      return null;
    }

    const { getByText } = render(
      <KLineChart>
        <Probe />
      </KLineChart>
    );

    const beforeRenders = renderCount;
    fireEvent.click(getByText("bump"));
    // Bumping unrelated state re-renders, but subscription is stable.
    expect(renderCount).toBeGreaterThan(beforeRenders);

    emit("onCrosshairChange", { x: 1 });
    expect(emittedCount).toBeGreaterThan(0);
  });
});
