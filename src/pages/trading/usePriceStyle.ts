import { useEffect, type RefObject } from "react";
import type { CandlestickData, DataChangedHandler, IChartApi, ISeriesApi, Time } from "lightweight-charts";

export const PRICE_STYLES = ["Candles", "Bars", "Hollow candles", "Line", "Area", "Baseline", "Heikin Ashi"] as const;
export type PriceStyle = (typeof PRICE_STYLES)[number];

export function isPriceStyle(value: string | null): value is PriceStyle {
  return PRICE_STYLES.some(style => style === value);
}

type Candle = CandlestickData<Time>;
type Colors = { up: string; down: string; line: string; area: string; showWicks: boolean; showBorders: boolean };
type Painter = { reset: (rows: readonly Candle[]) => void; update: (bar: Candle, previous?: Candle) => void; remove: () => void };

export function toHeikinAshi(candle: Candle, previous: Candle | undefined): Candle {
  const open = previous ? (previous.open + previous.close) / 2 : (candle.open + candle.close) / 2;
  const close = (candle.open + candle.high + candle.low + candle.close) / 4;
  return { time: candle.time, open, close, high: Math.max(candle.high, open, close), low: Math.min(candle.low, open, close) };
}

function candlePainter(
  chart: IChartApi, style: "Heikin Ashi" | "Hollow candles", colors: Colors,
  options: { lastValueVisible: false; priceLineVisible: false },
): Painter {
  const series = chart.addCandlestickSeries({
    ...options, upColor: colors.up, downColor: colors.down, borderUpColor: colors.up, borderDownColor: colors.down,
    wickUpColor: colors.up, wickDownColor: colors.down, wickVisible: colors.showWicks,
    borderVisible: style === "Hollow candles" || colors.showBorders,
  });
  if (style === "Hollow candles") {
    const hollow = (bar: Candle, previous?: Candle): Candle => {
      const tint = bar.close >= (previous?.close ?? bar.open) ? colors.up : colors.down;
      return { ...bar, color: bar.close >= bar.open ? "transparent" : tint, borderColor: tint, wickColor: tint };
    };
    return {
      reset: rows => series.setData(rows.map((bar, i) => hollow(bar, rows[i - 1]))),
      update: (bar, previous) => series.update(hollow(bar, previous)),
      remove: () => chart.removeSeries(series),
    };
  }

  let previous: Candle | undefined;
  let last: Candle | undefined;
  return {
    reset(rows) {
      previous = undefined;
      last = undefined;
      const transformed = rows.map(row => {
        previous = last;
        last = toHeikinAshi(row, previous);
        return last;
      });
      series.setData(transformed);
    },
    update(bar) {
      if (bar.time !== last?.time) previous = last;
      last = toHeikinAshi(bar, previous);
      series.update(last);
    },
    remove: () => chart.removeSeries(series),
  };
}

function createPainter(chart: IChartApi, style: Exclude<PriceStyle, "Candles">, colors: Colors): Painter {
  const options = { lastValueVisible: false as const, priceLineVisible: false as const };
  if (style === "Heikin Ashi" || style === "Hollow candles") return candlePainter(chart, style, colors, options);
  if (style === "Bars") {
    const series = chart.addBarSeries({ ...options, upColor: colors.up, downColor: colors.down, thinBars: false });
    return {
      reset: rows => series.setData([...rows]),
      update: bar => series.update(bar),
      remove: () => chart.removeSeries(series),
    };
  }
  const series = style === "Line"
    ? chart.addLineSeries({ ...options, color: colors.line, lineWidth: 2 })
    : style === "Area"
      ? chart.addAreaSeries({ ...options, lineColor: colors.line, lineWidth: 2, topColor: colors.area, bottomColor: "transparent" })
      : chart.addBaselineSeries({
        ...options, topLineColor: colors.up, bottomLineColor: colors.down,
        topFillColor1: "rgba(25,153,121,0.24)", topFillColor2: "transparent",
        bottomFillColor1: "transparent", bottomFillColor2: "rgba(220,74,88,0.24)",
      });
  const point = (bar: Candle) => ({ time: bar.time, value: bar.close });
  return {
    reset(rows) {
      if (style === "Baseline" && rows[0]) {
        (series as ISeriesApi<"Baseline">).applyOptions({ baseValue: { type: "price", price: rows[0].close } });
      }
      series.setData(rows.map(point));
    },
    update: bar => series.update(point(bar)),
    remove: () => chart.removeSeries(series),
  };
}

export function usePriceStyle(
  chartRef: RefObject<IChartApi | null>,
  candlesRef: RefObject<ISeriesApi<"Candlestick"> | null>,
  epoch: number,
  style: PriceStyle,
  colors: Colors,
) {
  useEffect(() => {
    const chart = chartRef.current;
    const source = candlesRef.current;
    if (!chart || !source || style === "Candles") return;
    const painter = createPainter(chart, style, colors);
    const sync: DataChangedHandler = scope => {
      const rows = source.data().filter((row): row is Candle => "close" in row);
      if (scope === "update" && rows.length > 1) painter.update(rows[rows.length - 1]!, rows[rows.length - 2]);
      else painter.reset(rows);
    };
    sync("full");
    source.subscribeDataChanged(sync);
    return () => {
      if (chartRef.current !== chart) return;
      source.unsubscribeDataChanged(sync);
      painter.remove();
    };
  }, [chartRef, candlesRef, epoch, style, colors]);
}
