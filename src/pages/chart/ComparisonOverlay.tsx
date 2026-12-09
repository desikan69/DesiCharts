import { useEffect, useMemo, useRef } from "react";
import type { IChartApi, ISeriesApi, Time } from "lightweight-charts";
import { candleTimeSec, toChartTime } from "../../lib/chart-time.ts";
import { useCandles } from "../../services/queries.ts";
import type { Candle } from "../../services/schemas.ts";
import type { Timeframe } from "../trading/constants.ts";

const lineColor = "#8e69d4";

export function comparisonPoints(primary: Candle[], reference: Candle[]) {
  const closes = new Map<number, number>();
  for (const candle of reference) {
    const time = candleTimeSec(candle);
    if (Number.isFinite(time) && Number.isFinite(candle.close) && candle.close > 0) closes.set(time, candle.close);
  }

  const shared = new Map<number, number>();
  for (const candle of primary) {
    const time = candleTimeSec(candle);
    const close = closes.get(time);
    if (close !== undefined) shared.set(toChartTime(time), close);
  }
  const ordered = [...shared].sort(([a], [b]) => a - b);
  if (!ordered.length) return [];
  const baseline = ordered[0]![1];
  return ordered.map(([time, close]) => ({ time: time as Time, value: 100 * (close / baseline - 1) }));
}

export function ComparisonOverlay({
  chart, symbol, timeframe, candles, onRemove,
}: {
  chart: IChartApi | null;
  symbol: string;
  timeframe: Timeframe;
  candles: Candle[];
  onRemove: () => void;
}) {
  const history = useCandles(symbol, timeframe);
  const seriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const points = useMemo(() => comparisonPoints(candles, history.data ?? []), [candles, history.data]);
  const change = points.at(-1)?.value;

  useEffect(() => {
    if (!chart) return;
    const element = chart.chartElement();
    if (!element.isConnected) return;
    const scale = chart.priceScale("left");
    const wasVisible = scale.options().visible;
    scale.applyOptions({ visible: true });
    const series = chart.addLineSeries({
      color: lineColor,
      lineWidth: 2,
      priceScaleId: "left",
      priceLineVisible: false,
      priceFormat: { type: "custom", minMove: 0.01, formatter: (value: number) => value.toFixed(2) + "%" },
    });
    seriesRef.current = series;
    return () => {
      // A symbol change can dispose the main chart before React unmounts its
      // comparison. Chart methods are only usable while its element is mounted.
      if (element.isConnected) {
        chart.removeSeries(series);
        scale.applyOptions({ visible: wasVisible });
      }
      seriesRef.current = null;
    };
  }, [chart]);

  useEffect(() => {
    seriesRef.current?.setData(points);
  }, [chart, points]);

  return (
    <div className="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1 border-t border-border bg-card px-3 py-1 text-xs">
      <span className="inline-flex items-center gap-2 font-semibold">
        <span aria-hidden="true" className="h-0.5 w-4" style={{ background: lineColor }} />
        {symbol}
      </span>
      <span role="status" className="text-muted-foreground">
        {history.isPending ? "Loading comparison" :
          history.isError ? "Comparison data unavailable" :
          points.length < 2 ? "No overlapping bars in this interval. Try a daily interval." :
          (change! > 0 ? "+" : "") + change!.toFixed(2) + "% since the first shared bar"}
      </span>
      <button type="button" className="ml-auto rounded-md border border-border px-2 py-0.5 hover:bg-secondary"
        onClick={onRemove}>Remove comparison</button>
    </div>
  );
}
