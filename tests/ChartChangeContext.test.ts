import { describe, it, expect } from "vitest";
import type { DataLoader, KLineData } from "klinecharts";
import {
  createChartChangeNotifier,
  withChangeNotifications,
} from "../src/ChartChangeContext";

const bar = (timestamp: number): KLineData => ({
  timestamp,
  open: timestamp,
  high: timestamp,
  low: timestamp,
  close: timestamp,
  volume: 1,
});
const symbol = { ticker: "MOCK", pricePrecision: 2, volumePrecision: 0 };
const period = { span: 1, type: "day" } as const;

describe("withChangeNotifications", () => {
  function makeNotifier() {
    const notifier = createChartChangeNotifier();
    let notified = 0;
    notifier.subscribe(() => {
      notified += 1;
    });
    return { notifier, count: () => notified };
  }

  it("still notifies when klinecharts' getBars callback throws", () => {
    const { notifier, count } = makeNotifier();
    const loader: DataLoader = {
      getBars: ({ callback }) => callback([bar(1)], false),
    };
    const wrapped = withChangeNotifications(loader, notifier.notify);

    // Bars were applied before the error; subscribers must not miss them.
    expect(() =>
      wrapped.getBars({
        type: "init",
        timestamp: null,
        symbol,
        period,
        callback: () => {
          throw new Error("boom");
        },
      })
    ).toThrow("boom");
    expect(count()).toBe(1);
  });

  it("still notifies when klinecharts' subscribeBar callback throws", () => {
    const { notifier, count } = makeNotifier();
    const loader: DataLoader = {
      getBars: () => {},
      subscribeBar: ({ callback }) => callback(bar(2)),
    };
    const wrapped = withChangeNotifications(loader, notifier.notify);

    expect(() =>
      wrapped.subscribeBar!({
        symbol,
        period,
        callback: () => {
          throw new Error("boom");
        },
      })
    ).toThrow("boom");
    expect(count()).toBe(1);
  });

  it("still notifies once on a normal getBars batch", () => {
    const { notifier, count } = makeNotifier();
    const loader: DataLoader = {
      getBars: ({ callback }) => callback([bar(1)], false),
    };
    const wrapped = withChangeNotifications(loader, notifier.notify);

    wrapped.getBars({
      type: "init",
      timestamp: null,
      symbol,
      period,
      callback: () => {},
    });
    expect(count()).toBe(1);
  });
});
