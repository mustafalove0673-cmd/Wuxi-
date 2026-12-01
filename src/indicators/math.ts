import type { OhlcvBar } from '../types/market';

export type SeriesValues = Array<number | null>;

export function heikinAshi(bars: OhlcvBar[]): OhlcvBar[] {
  if (bars.length === 0) return [];
  const out: OhlcvBar[] = [];
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    const haClose = (b.open + b.high + b.low + b.close) / 4;
    const haOpen =
      i === 0 ? (b.open + b.close) / 2 : (out[i - 1].open + out[i - 1].close) / 2;
    const haHigh = Math.max(b.high, haOpen, haClose);
    const haLow = Math.min(b.low, haOpen, haClose);
    out.push({
      time: b.time,
      open: haOpen,
      high: haHigh,
      low: haLow,
      close: haClose,
      volume: b.volume,
    });
  }
  return out;
}

export function extractSource(
  bars: OhlcvBar[],
  src: 'close' | 'open' | 'high' | 'low' | 'hl2' | 'hlc3' | 'ohlc4' | 'volume' = 'close'
): number[] {
  return bars.map((b) => {
    switch (src) {
      case 'open':
        return b.open;
      case 'high':
        return b.high;
      case 'low':
        return b.low;
      case 'hl2':
        return (b.high + b.low) / 2;
      case 'hlc3':
        return (b.high + b.low + b.close) / 3;
      case 'ohlc4':
        return (b.open + b.high + b.low + b.close) / 4;
      case 'volume':
        return b.volume;
      default:
        return b.close;
    }
  });
}

export function sma(values: Array<number | null>, period: number): SeriesValues {
  const n = values.length;
  const p = Math.max(1, Math.round(period));
  const out: SeriesValues = new Array(n).fill(null);
  let sum = 0;
  let validCount = 0;
  for (let i = 0; i < n; i++) {
    const v = values[i];
    if (v !== null && Number.isFinite(v)) {
      sum += v;
      validCount++;
    }
    if (i >= p) {
      const old = values[i - p];
      if (old !== null && Number.isFinite(old)) {
        sum -= old;
        validCount--;
      }
    }
    if (i >= p - 1 && validCount === p) {
      out[i] = sum / p;
    }
  }
  return out;
}

export function ema(values: Array<number | null>, period: number): SeriesValues {
  const n = values.length;
  const p = Math.max(1, Math.round(period));
  const out: SeriesValues = new Array(n).fill(null);
  const k = 2 / (p + 1);
  let prev: number | null = null;
  let initSum = 0;
  let initCount = 0;
  for (let i = 0; i < n; i++) {
    const v = values[i];
    if (v === null || !Number.isFinite(v)) continue;
    if (prev === null) {
      initSum += v;
      initCount++;
      if (initCount === p) {
        prev = initSum / p;
        out[i] = prev;
      }
    } else {
      prev = v * k + prev * (1 - k);
      out[i] = prev;
    }
  }
  return out;
}

export function rma(values: Array<number | null>, period: number): SeriesValues {
  const n = values.length;
  const p = Math.max(1, Math.round(period));
  const out: SeriesValues = new Array(n).fill(null);
  const alpha = 1 / p;
  let prev: number | null = null;
  let initSum = 0;
  let initCount = 0;
  for (let i = 0; i < n; i++) {
    const v = values[i];
    if (v === null || !Number.isFinite(v)) continue;
    if (prev === null) {
      initSum += v;
      initCount++;
      if (initCount === p) {
        prev = initSum / p;
        out[i] = prev;
      }
    } else {
      prev = alpha * v + (1 - alpha) * prev;
      out[i] = prev;
    }
  }
  return out;
}

export function wma(values: Array<number | null>, period: number): SeriesValues {
  const n = values.length;
  const p = Math.max(1, Math.round(period));
  const out: SeriesValues = new Array(n).fill(null);
  const denom = (p * (p + 1)) / 2;
  for (let i = p - 1; i < n; i++) {
    let sum = 0;
    let ok = true;
    for (let j = 0; j < p; j++) {
      const v = values[i - p + 1 + j];
      if (v === null || !Number.isFinite(v)) {
        ok = false;
        break;
      }
      sum += v * (j + 1);
    }
    if (ok) out[i] = sum / denom;
  }
  return out;
}

export function hma(values: Array<number | null>, period: number): SeriesValues {
  const p = Math.max(2, Math.round(period));
  const half = wma(values, Math.max(1, Math.floor(p / 2)));
  const full = wma(values, p);
  const diff = half.map((v, i) =>
    v !== null && full[i] !== null ? 2 * v - (full[i] as number) : null
  );
  return wma(diff, Math.max(1, Math.round(Math.sqrt(p))));
}

export function dema(values: Array<number | null>, period: number): SeriesValues {
  const e1 = ema(values, period);
  const e2 = ema(e1, period);
  return e1.map((v, i) =>
    v !== null && e2[i] !== null ? 2 * v - (e2[i] as number) : null
  );
}

export function tema(values: Array<number | null>, period: number): SeriesValues {
  const e1 = ema(values, period);
  const e2 = ema(e1, period);
  const e3 = ema(e2, period);
  return e1.map((v, i) =>
    v !== null && e2[i] !== null && e3[i] !== null
      ? 3 * v - 3 * (e2[i] as number) + (e3[i] as number)
      : null
  );
}

export function vwma(bars: OhlcvBar[], period: number): SeriesValues {
  const p = Math.max(1, Math.round(period));
  const out: SeriesValues = new Array(bars.length).fill(null);
  for (let i = p - 1; i < bars.length; i++) {
    let pv = 0;
    let vol = 0;
    for (let j = i - p + 1; j <= i; j++) {
      pv += bars[j].close * bars[j].volume;
      vol += bars[j].volume;
    }
    out[i] = vol > 0 ? pv / vol : bars[i].close;
  }
  return out;
}

export function alma(
  values: Array<number | null>,
  period = 9,
  offset = 0.85,
  sigma = 6
): SeriesValues {
  const p = Math.max(2, Math.round(period));
  const m = offset * (p - 1);
  const s = p / sigma;
  const weights: number[] = [];
  let wSum = 0;
  for (let i = 0; i < p; i++) {
    const w = Math.exp(-((i - m) * (i - m)) / (2 * s * s));
    weights.push(w);
    wSum += w;
  }
  const out: SeriesValues = new Array(values.length).fill(null);
  for (let i = p - 1; i < values.length; i++) {
    let sum = 0;
    let ok = true;
    for (let j = 0; j < p; j++) {
      const v = values[i - p + 1 + j];
      if (v === null) {
        ok = false;
        break;
      }
      sum += v * weights[j];
    }
    if (ok) out[i] = sum / wSum;
  }
  return out;
}

export function kama(
  values: Array<number | null>,
  period = 10,
  fast = 2,
  slow = 30
): SeriesValues {
  const p = Math.max(2, Math.round(period));
  const fastSC = 2 / (fast + 1);
  const slowSC = 2 / (slow + 1);
  const out: SeriesValues = new Array(values.length).fill(null);
  let prev: number | null = null;
  for (let i = p; i < values.length; i++) {
    const curr = values[i];
    const past = values[i - p];
    if (curr === null || past === null) continue;
    let vol = 0;
    for (let j = i - p + 1; j <= i; j++) {
      const a = values[j];
      const b = values[j - 1];
      if (a !== null && b !== null) vol += Math.abs(a - b);
    }
    const er = vol > 0 ? Math.abs(curr - past) / vol : 0;
    const sc = Math.pow(er * (fastSC - slowSC) + slowSC, 2);
    if (prev === null) prev = curr;
    else prev = prev + sc * (curr - prev);
    out[i] = prev;
  }
  return out;
}

export function zlema(values: Array<number | null>, period = 20): SeriesValues {
  const p = Math.max(2, Math.round(period));
  const lag = Math.floor((p - 1) / 2);
  const adjusted: SeriesValues = values.map((v, i) => {
    const prev = i >= lag ? values[i - lag] : null;
    if (v === null || prev === null) return v;
    return v + (v - prev);
  });
  return ema(adjusted, p);
}

export function t3(
  values: Array<number | null>,
  period = 10,
  vFactor = 0.7
): SeriesValues {
  const e1 = ema(values, period);
  const e2 = ema(e1, period);
  const e3 = ema(e2, period);
  const e4 = ema(e3, period);
  const e5 = ema(e4, period);
  const e6 = ema(e5, period);
  const a = vFactor;
  const c1 = -(a * a * a);
  const c2 = 3 * a * a + 3 * a * a * a;
  const c3 = -6 * a * a - 3 * a - 3 * a * a * a;
  const c4 = 1 + 3 * a + a * a * a + 3 * a * a;
  return e6.map((v6, i) => {
    const v3 = e3[i];
    const v4 = e4[i];
    const v5 = e5[i];
    if (v3 === null || v4 === null || v5 === null || v6 === null) return null;
    return c1 * v6 + c2 * v5 + c3 * v4 + c4 * v3;
  });
}

export function mcginley(values: Array<number | null>, period = 14): SeriesValues {
  const p = Math.max(2, Math.round(period));
  const out: SeriesValues = new Array(values.length).fill(null);
  let md: number | null = null;
  for (let i = 0; i < values.length; i++) {
    const v = values[i];
    if (v === null) continue;
    if (md === null || md === 0) {
      md = v;
    } else {
      const ratio = Math.max(0.25, Math.min(4, v / md));
      md = md + (v - md) / (p * Math.pow(ratio, 4));
    }
    if (i >= p - 1) out[i] = md;
  }
  return out;
}

export function trima(values: Array<number | null>, period = 20): SeriesValues {
  const half = Math.ceil((period + 1) / 2);
  return sma(sma(values, half), Math.floor((period + 1) / 2));
}

export function linreg(values: Array<number | null>, period = 20): SeriesValues {
  const p = Math.max(2, Math.round(period));
  const out: SeriesValues = new Array(values.length).fill(null);
  for (let i = p - 1; i < values.length; i++) {
    let sumX = 0;
    let sumY = 0;
    let sumXY = 0;
    let sumXX = 0;
    let ok = true;
    for (let j = 0; j < p; j++) {
      const y = values[i - p + 1 + j];
      if (y === null) {
        ok = false;
        break;
      }
      sumX += j;
      sumY += y;
      sumXY += j * y;
      sumXX += j * j;
    }
    if (!ok) continue;
    const denom = p * sumXX - sumX * sumX;
    const slope = denom !== 0 ? (p * sumXY - sumX * sumY) / denom : 0;
    const intercept = (sumY - slope * sumX) / p;
    out[i] = intercept + slope * (p - 1);
  }
  return out;
}

export function stdev(values: Array<number | null>, period = 20): SeriesValues {
  const p = Math.max(2, Math.round(period));
  const mean = sma(values, p);
  const out: SeriesValues = new Array(values.length).fill(null);
  for (let i = p - 1; i < values.length; i++) {
    const m = mean[i];
    if (m === null) continue;
    let acc = 0;
    let ok = true;
    for (let j = i - p + 1; j <= i; j++) {
      const v = values[j];
      if (v === null) {
        ok = false;
        break;
      }
      acc += (v - m) * (v - m);
    }
    if (ok) out[i] = Math.sqrt(acc / p);
  }
  return out;
}

export function highest(values: Array<number | null>, period: number): SeriesValues {
  const p = Math.max(1, Math.round(period));
  const out: SeriesValues = new Array(values.length).fill(null);
  for (let i = p - 1; i < values.length; i++) {
    let max = -Infinity;
    for (let j = i - p + 1; j <= i; j++) {
      const v = values[j];
      if (v !== null && v > max) max = v;
    }
    out[i] = max === -Infinity ? null : max;
  }
  return out;
}

export function lowest(values: Array<number | null>, period: number): SeriesValues {
  const p = Math.max(1, Math.round(period));
  const out: SeriesValues = new Array(values.length).fill(null);
  for (let i = p - 1; i < values.length; i++) {
    let min = Infinity;
    for (let j = i - p + 1; j <= i; j++) {
      const v = values[j];
      if (v !== null && v < min) min = v;
    }
    out[i] = min === Infinity ? null : min;
  }
  return out;
}

export function trueRange(bars: OhlcvBar[]): SeriesValues {
  return bars.map((b, i) => {
    if (i === 0) return b.high - b.low;
    const pc = bars[i - 1].close;
    return Math.max(b.high - b.low, Math.abs(b.high - pc), Math.abs(b.low - pc));
  });
}

export function atr(bars: OhlcvBar[], period = 14): SeriesValues {
  return rma(trueRange(bars), period);
}

export function rsi(values: Array<number | null>, period = 14): SeriesValues {
  const n = values.length;
  const p = Math.max(2, Math.round(period));
  const gains: SeriesValues = new Array(n).fill(null);
  const losses: SeriesValues = new Array(n).fill(null);
  for (let i = 1; i < n; i++) {
    const a = values[i];
    const b = values[i - 1];
    if (a === null || b === null) continue;
    const diff = a - b;
    gains[i] = diff > 0 ? diff : 0;
    losses[i] = diff < 0 ? -diff : 0;
  }
  const avgGain = rma(gains, p);
  const avgLoss = rma(losses, p);
  return avgGain.map((g, i) => {
    const l = avgLoss[i];
    if (g === null || l === null) return null;
    if (l === 0) return 100;
    const rs = g / l;
    return 100 - 100 / (1 + rs);
  });
}

export function macd(
  values: Array<number | null>,
  fast = 12,
  slow = 26,
  signal = 9
): { macd: SeriesValues; signal: SeriesValues; hist: SeriesValues } {
  const f = ema(values, fast);
  const s = ema(values, slow);
  const macdLine = f.map((v, i) =>
    v !== null && s[i] !== null ? v - (s[i] as number) : null
  );
  const sigLine = ema(macdLine, signal);
  const hist = macdLine.map((v, i) =>
    v !== null && sigLine[i] !== null ? v - (sigLine[i] as number) : null
  );
  return { macd: macdLine, signal: sigLine, hist };
}

export function bollinger(
  values: Array<number | null>,
  period = 20,
  mult = 2
): { basis: SeriesValues; upper: SeriesValues; lower: SeriesValues } {
  const basis = sma(values, period);
  const sd = stdev(values, period);
  const upper = basis.map((m, i) =>
    m !== null && sd[i] !== null ? m + mult * (sd[i] as number) : null
  );
  const lower = basis.map((m, i) =>
    m !== null && sd[i] !== null ? m - mult * (sd[i] as number) : null
  );
  return { basis, upper, lower };
}

export function stochastic(
  bars: OhlcvBar[],
  kPeriod = 14,
  dPeriod = 3,
  smooth = 3
): { k: SeriesValues; d: SeriesValues } {
  const highs = highest(
    bars.map((b) => b.high),
    kPeriod
  );
  const lows = lowest(
    bars.map((b) => b.low),
    kPeriod
  );
  const rawK = bars.map((b, i) => {
    const hh = highs[i];
    const ll = lows[i];
    if (hh === null || ll === null) return null;
    const denom = hh - ll;
    return denom > 0 ? ((b.close - ll) / denom) * 100 : 50;
  });
  const k = sma(rawK, smooth);
  const d = sma(k, dPeriod);
  return { k, d };
}

export function cci(bars: OhlcvBar[], period = 20): SeriesValues {
  const tp = extractSource(bars, 'hlc3');
  const ma = sma(tp, period);
  const p = Math.max(2, Math.round(period));
  const out: SeriesValues = new Array(bars.length).fill(null);
  for (let i = p - 1; i < bars.length; i++) {
    const m = ma[i];
    if (m === null) continue;
    let md = 0;
    for (let j = i - p + 1; j <= i; j++) {
      md += Math.abs(tp[j] - m);
    }
    md /= p;
    out[i] = md > 0 ? (tp[i] - m) / (0.015 * md) : 0;
  }
  return out;
}

export function mfi(bars: OhlcvBar[], period = 14): SeriesValues {
  const p = Math.max(2, Math.round(period));
  const tp = extractSource(bars, 'hlc3');
  const out: SeriesValues = new Array(bars.length).fill(null);
  for (let i = p; i < bars.length; i++) {
    let pos = 0;
    let neg = 0;
    for (let j = i - p + 1; j <= i; j++) {
      const flow = tp[j] * bars[j].volume;
      if (tp[j] > tp[j - 1]) pos += flow;
      else if (tp[j] < tp[j - 1]) neg += flow;
    }
    out[i] = neg === 0 ? 100 : 100 - 100 / (1 + pos / neg);
  }
  return out;
}

export function obv(bars: OhlcvBar[]): SeriesValues {
  const out: SeriesValues = new Array(bars.length).fill(0);
  for (let i = 1; i < bars.length; i++) {
    const prev = out[i - 1] ?? 0;
    if (bars[i].close > bars[i - 1].close) out[i] = prev + bars[i].volume;
    else if (bars[i].close < bars[i - 1].close) out[i] = prev - bars[i].volume;
    else out[i] = prev;
  }
  return out;
}

export function vwap(bars: OhlcvBar[]): SeriesValues {
  let cumPV = 0;
  let cumV = 0;
  return bars.map((b) => {
    const tp = (b.high + b.low + b.close) / 3;
    cumPV += tp * b.volume;
    cumV += b.volume;
    return cumV > 0 ? cumPV / cumV : b.close;
  });
}

export function supertrend(
  bars: OhlcvBar[],
  period = 10,
  multiplier = 3
): { line: SeriesValues; direction: SeriesValues } {
  const atrVals = atr(bars, period);
  const line: SeriesValues = new Array(bars.length).fill(null);
  const dir: SeriesValues = new Array(bars.length).fill(1);
  const upperBand: number[] = new Array(bars.length).fill(0);
  const lowerBand: number[] = new Array(bars.length).fill(0);

  for (let i = 0; i < bars.length; i++) {
    const a = atrVals[i];
    if (a === null) continue;
    const hl2 = (bars[i].high + bars[i].low) / 2;
    const rawUpper = hl2 + multiplier * a;
    const rawLower = hl2 - multiplier * a;

    if (i === 0 || line[i - 1] === null) {
      upperBand[i] = rawUpper;
      lowerBand[i] = rawLower;
      dir[i] = 1;
      line[i] = lowerBand[i];
      continue;
    }

    upperBand[i] =
      rawUpper < upperBand[i - 1] || bars[i - 1].close > upperBand[i - 1]
        ? rawUpper
        : upperBand[i - 1];
    lowerBand[i] =
      rawLower > lowerBand[i - 1] || bars[i - 1].close < lowerBand[i - 1]
        ? rawLower
        : lowerBand[i - 1];

    const prevDir = dir[i - 1] ?? 1;
    if (prevDir === -1 && bars[i].close > upperBand[i - 1]) {
      dir[i] = 1;
    } else if (prevDir === 1 && bars[i].close < lowerBand[i - 1]) {
      dir[i] = -1;
    } else {
      dir[i] = prevDir;
    }
    line[i] = dir[i] === 1 ? lowerBand[i] : upperBand[i];
  }
  return { line, direction: dir };
}

export function dmi(
  bars: OhlcvBar[],
  period = 14
): { adx: SeriesValues; plusDi: SeriesValues; minusDi: SeriesValues } {
  const n = bars.length;
  const plusDm: SeriesValues = new Array(n).fill(0);
  const minusDm: SeriesValues = new Array(n).fill(0);
  for (let i = 1; i < n; i++) {
    const upMove = bars[i].high - bars[i - 1].high;
    const downMove = bars[i - 1].low - bars[i].low;
    plusDm[i] = upMove > downMove && upMove > 0 ? upMove : 0;
    minusDm[i] = downMove > upMove && downMove > 0 ? downMove : 0;
  }
  const atrS = rma(trueRange(bars), period);
  const pSmooth = rma(plusDm, period);
  const mSmooth = rma(minusDm, period);
  const plusDi = pSmooth.map((v, i) =>
    v !== null && atrS[i] ? (100 * v) / (atrS[i] as number) : null
  );
  const minusDi = mSmooth.map((v, i) =>
    v !== null && atrS[i] ? (100 * v) / (atrS[i] as number) : null
  );
  const dx = plusDi.map((p, i) => {
    const m = minusDi[i];
    if (p === null || m === null || p + m === 0) return null;
    return (100 * Math.abs(p - m)) / (p + m);
  });
  const adx = rma(dx, period);
  return { adx, plusDi, minusDi };
}

export function psar(
  bars: OhlcvBar[],
  step = 0.02,
  maxStep = 0.2
): SeriesValues {
  if (bars.length < 2) return bars.map(() => null);
  const out: SeriesValues = new Array(bars.length).fill(null);
  let bull = bars[1].close >= bars[0].close;
  let af = step;
  let ep = bull ? bars[0].high : bars[0].low;
  let sar = bull ? bars[0].low : bars[0].high;
  out[0] = sar;
  for (let i = 1; i < bars.length; i++) {
    sar = sar + af * (ep - sar);
    if (bull) {
      if (bars[i].low < sar) {
        bull = false;
        sar = ep;
        ep = bars[i].low;
        af = step;
      } else {
        if (bars[i].high > ep) {
          ep = bars[i].high;
          af = Math.min(maxStep, af + step);
        }
      }
    } else {
      if (bars[i].high > sar) {
        bull = true;
        sar = ep;
        ep = bars[i].high;
        af = step;
      } else {
        if (bars[i].low < ep) {
          ep = bars[i].low;
          af = Math.min(maxStep, af + step);
        }
      }
    }
    out[i] = sar;
  }
  return out;
}

export function ichimoku(bars: OhlcvBar[]): {
  tenkan: SeriesValues;
  kijun: SeriesValues;
  senkouA: SeriesValues;
  senkouB: SeriesValues;
} {
  const highs = bars.map((b) => b.high);
  const lows = bars.map((b) => b.low);
  const mid = (p: number) => {
    const hh = highest(highs, p);
    const ll = lowest(lows, p);
    return hh.map((h, i) =>
      h !== null && ll[i] !== null ? (h + (ll[i] as number)) / 2 : null
    );
  };
  const tenkan = mid(9);
  const kijun = mid(26);
  const senkouA = tenkan.map((t, i) =>
    t !== null && kijun[i] !== null ? (t + (kijun[i] as number)) / 2 : null
  );
  const senkouB = mid(52);
  return { tenkan, kijun, senkouA, senkouB };
}

export function wpr(bars: OhlcvBar[], period = 14): SeriesValues {
  const hh = highest(
    bars.map((b) => b.high),
    period
  );
  const ll = lowest(
    bars.map((b) => b.low),
    period
  );
  return bars.map((b, i) => {
    const h = hh[i];
    const l = ll[i];
    if (h === null || l === null || h === l) return null;
    return ((h - b.close) / (h - l)) * -100;
  });
}

export function roc(values: Array<number | null>, period = 12): SeriesValues {
  const p = Math.max(1, Math.round(period));
  return values.map((v, i) => {
    const past = i >= p ? values[i - p] : null;
    if (v === null || past === null || past === 0) return null;
    return ((v - past) / past) * 100;
  });
}

export function crossover(
  a: Array<number | null>,
  b: Array<number | null>,
  i: number
): boolean {
  if (i <= 0) return false;
  const a0 = a[i - 1];
  const a1 = a[i];
  const b0 = b[i - 1];
  const b1 = b[i];
  if (a0 === null || a1 === null || b0 === null || b1 === null) return false;
  return a0 <= b0 && a1 > b1;
}

export function crossunder(
  a: Array<number | null>,
  b: Array<number | null>,
  i: number
): boolean {
  if (i <= 0) return false;
  const a0 = a[i - 1];
  const a1 = a[i];
  const b0 = b[i - 1];
  const b1 = b[i];
  if (a0 === null || a1 === null || b0 === null || b1 === null) return false;
  return a0 >= b0 && a1 < b1;
}
