export type DrawingToolType =
  | 'cursor'
  | 'trendline'
  | 'hline'
  | 'fib'
  | 'rect'
  | 'long'
  | 'short'
  | 'measure';

export interface ChartPoint {
  time: number;
  price: number;
}

export interface ChartDrawing {
  id: string;
  tool: Exclude<DrawingToolType, 'cursor'>;
  p1: ChartPoint;
  p2: ChartPoint;
  color: string;
}

export const FIB_LEVELS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1] as const;

export function computeFibonacciPrices(
  startPrice: number,
  endPrice: number
): Array<{ ratio: number; price: number }> {
  const diff = endPrice - startPrice;
  return FIB_LEVELS.map((ratio) => ({
    ratio,
    price: startPrice + diff * ratio,
  }));
}

export function computePositionStats(
  side: 'long' | 'short',
  entryPrice: number,
  targetPrice: number,
  pipSize: number
): {
  stopPrice: number;
  rewardPips: number;
  riskPips: number;
  rrRatio: number;
  profitPct: number;
} {
  const rawReward = Math.abs(targetPrice - entryPrice);
  const stopDelta = rawReward * 0.5 || Math.abs(entryPrice) * 0.004;
  const stopPrice =
    side === 'long' ? entryPrice - stopDelta : entryPrice + stopDelta;
  const safePip = pipSize > 0 ? pipSize : 0.0001;
  const rewardPips = Number((rawReward / safePip).toFixed(1));
  const riskPips = Number((stopDelta / safePip).toFixed(1));
  const rrRatio = riskPips > 0 ? Number((rewardPips / riskPips).toFixed(2)) : 2;
  const profitPct =
    entryPrice > 0 ? Number(((rawReward / entryPrice) * 100).toFixed(2)) : 0;

  return { stopPrice, rewardPips, riskPips, rrRatio, profitPct };
}

export function computeMeasureStats(
  p1: ChartPoint,
  p2: ChartPoint,
  pipSize: number
): {
  priceDelta: number;
  pctChange: number;
  pips: number;
  durationLabel: string;
} {
  const priceDelta = p2.price - p1.price;
  const pctChange = p1.price !== 0 ? (priceDelta / p1.price) * 100 : 0;
  const pips = pipSize > 0 ? priceDelta / pipSize : priceDelta;
  const secs = Math.abs(p2.time - p1.time);
  const mins = Math.round(secs / 60);
  const durationLabel =
    mins >= 1440
      ? `${Math.round(mins / 1440)}g`
      : mins >= 60
        ? `${Math.round(mins / 60)}s`
        : `${mins}dk`;

  return {
    priceDelta,
    pctChange: Number(pctChange.toFixed(2)),
    pips: Number(pips.toFixed(1)),
    durationLabel,
  };
}
