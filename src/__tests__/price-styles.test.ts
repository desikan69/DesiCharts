import { describe, expect, it } from "vitest";
import type { UTCTimestamp } from "lightweight-charts";
import type { Candle } from "../services/schemas.ts";
import { setChartTimeShift } from "../lib/chart-time.ts";
import { comparisonPoints } from "../pages/chart/ComparisonOverlay.tsx";
import { toHeikinAshi } from "../pages/trading/usePriceStyle.ts";

describe("price styles", () => {
  it("uses the previous transformed bar for the next Heikin Ashi open", () => {
    const first = toHeikinAshi({ time: 1 as UTCTimestamp, open: 10, high: 18, low: 8, close: 16 }, undefined);
    const second = toHeikinAshi({ time: 2 as UTCTimestamp, open: 8, high: 12, low: 6, close: 10 }, first);
    expect(first).toEqual({ time: 1, open: 13, high: 18, low: 8, close: 13 });
    expect(second).toEqual({ time: 2, open: 13, high: 13, low: 6, close: 9 });
  });

  it("rebases comparison returns at the first shared bar without adding times to the chart", () => {
    const bar = (time: number, close: number): Candle => ({ time, close, open: close, high: close, low: close, volume: 0 });
    const start = 1_800_000_000;
    setChartTimeShift(false);
    try {
      const points = comparisonPoints(
        [bar(start, 100), bar(start + 120, 105), bar(start + 180, 102)],
        [bar(start + 180, 55), bar(start + 60, 40), bar((start + 120) * 1000, 50)],
      );
      expect(points.map(point => point.time)).toEqual([start + 120, start + 180]);
      expect(points[0]?.value).toBe(0);
      expect(points[1]?.value).toBeCloseTo(10);
    } finally {
      setChartTimeShift(true);
    }
  });
});
