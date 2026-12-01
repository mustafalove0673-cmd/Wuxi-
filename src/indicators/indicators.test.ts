import test from 'node:test';
import assert from 'node:assert/strict';
import type { OhlcvBar } from '../types/market';
import { INDICATORS_CATALOG, findIndicatorById } from './catalog';
import { atr, bollinger, ema, heikinAshi, macd, rsi, sma, supertrend } from './math';
import { computeOrderFlow } from './orderFlow';

function makeSampleBars(count = 140): OhlcvBar[] {
  const bars: OhlcvBar[] = [];
  let price = 1.08;
  for (let i = 0; i < count; i++) {
    const delta = Math.sin(i * 0.23) * 0.004 + 0.0002;
    const open = price;
    const close = Number((open + delta).toFixed(5));
    const high = Number((Math.max(open, close) + 0.0025).toFixed(5));
    const low = Number((Math.min(open, close) - 0.0022).toFixed(5));
    bars.push({
      time: 1730000000 + i * 900,
      open,
      high,
      low,
      close,
      volume: 1200 + (i % 7) * 350,
    });
    price = close;
  }
  return bars;
}

test('INDICATORS_CATALOG contains at least 100 unique working indicators', () => {
  assert.ok(
    INDICATORS_CATALOG.length >= 100,
    `Expected >= 100 indicators, got ${INDICATORS_CATALOG.length}`
  );
  const ids = new Set(INDICATORS_CATALOG.map((i) => i.id));
  assert.equal(ids.size, INDICATORS_CATALOG.length);

  const bars = makeSampleBars(260);
  for (const ind of INDICATORS_CATALOG) {
    const plots = ind.compute(bars, ind.defaultParams);
    assert.ok(plots.length >= 1, `${ind.id} produced no plots`);
    for (const plot of plots) {
      assert.equal(plot.values.length, bars.length, `${ind.id} length mismatch`);
      const hasFiniteValue = plot.values.some((v) => v !== null && Number.isFinite(v));
      assert.ok(hasFiniteValue, `${ind.id} has no finite values`);
    }
  }
});

test('Core TA primitives (SMA, EMA, RSI, MACD, BB, ATR, Supertrend, Heikin Ashi)', () => {
  const bars = makeSampleBars(120);
  const closes = bars.map((b) => b.close);

  const s5 = sma([10, 20, 30, 40, 50], 5);
  assert.equal(s5[4], 30);

  const e9 = ema(closes, 9);
  assert.ok(e9[8] !== null && Number.isFinite(e9[8]!));

  const r14 = rsi(closes, 14);
  const validRsi = r14.filter((v): v is number => v !== null);
  assert.ok(validRsi.every((v) => v >= 0 && v <= 100));

  const bb = bollinger(closes, 20, 2);
  assert.ok(bb.upper[30]! > bb.basis[30]! && bb.basis[30]! > bb.lower[30]!);

  const m = macd(closes, 12, 26, 9);
  assert.ok(m.hist[50] !== null);

  const a14 = atr(bars, 14);
  assert.ok(a14[30]! > 0);

  const st = supertrend(bars, 10, 3);
  assert.ok(st.line[40] !== null);

  const ha = heikinAshi(bars);
  assert.equal(ha.length, bars.length);
  assert.ok(ha[10].high >= Math.max(ha[10].open, ha[10].close));
});

test('Order Flow computes CVD, Volume Profile POC/VAH/VAL, and FVG zones', () => {
  const bars = makeSampleBars(80);
  // Force an unmistakable bullish FVG between bar 40 and 42
  bars[41].low = bars[40].high + 0.01;
  bars[41].high = bars[41].low + 0.015;
  bars[41].close = bars[41].high - 0.002;
  bars[42].low = bars[40].high + 0.008;
  bars[42].high = bars[42].low + 0.01;
  bars[42].close = bars[42].high;

  const flow = computeOrderFlow(bars, 16);
  assert.equal(flow.barDeltas.length, bars.length);
  assert.equal(flow.cvd.length, bars.length);
  assert.ok(flow.vah >= flow.poc && flow.poc >= flow.val);
  assert.ok(flow.fvgZones.length >= 1);
  assert.ok(findIndicatorById('cvd-flow') !== undefined);
});
