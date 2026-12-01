import test from 'node:test';
import assert from 'node:assert/strict';
import type { OhlcvBar } from '../types/market';
import {
  SCRIPT_PRESETS,
  runTradingScript,
  validateScriptSafety,
} from './pineTranspiler';
import { computeFibonacciPrices, computeMeasureStats, computePositionStats } from '../utils/drawingMath';

function makeTrendingBars(count = 120): OhlcvBar[] {
  const bars: OhlcvBar[] = [];
  let p = 100;
  for (let i = 0; i < count; i++) {
    const wave = Math.sin(i * 0.18) * 2.5 + 0.15;
    const open = p;
    const close = Number((open + wave).toFixed(2));
    bars.push({
      time: 1730000000 + i * 3600,
      open,
      high: Math.max(open, close) + 1.1,
      low: Math.min(open, close) - 1.1,
      close,
      volume: 1000 + i * 10,
    });
    p = close;
  }
  return bars;
}

test('Pine v5 presets transpile, plot series, emit signals, and compute backtest metrics', () => {
  const bars = makeTrendingBars(140);
  for (const preset of SCRIPT_PRESETS) {
    const res = runTradingScript(preset.code, preset.mode, bars);
    assert.equal(res.error, null, `Preset ${preset.id} error: ${res.error}`);
    assert.ok(res.plots.length >= 1, `Preset ${preset.id} had no plots`);
    assert.ok(res.markers.length >= 2, `Preset ${preset.id} expected signals`);
    assert.ok(res.backtest !== null && res.backtest.totalTrades >= 1);
  }
});

test('validateScriptSafety blocks dangerous browser/node globals', () => {
  assert.ok(validateScriptSafety('fetch("https://evil.test")') !== null);
  assert.ok(validateScriptSafety('const x = window.location') !== null);
  assert.equal(validateScriptSafety('plot(ta.sma(close, 10))'), null);
});

test('Drawing math computes Fibonacci levels, R:R stats, and measurement metrics', () => {
  const fibs = computeFibonacciPrices(100, 200);
  assert.equal(fibs.length, 7);
  assert.equal(fibs[3].ratio, 0.5);
  assert.equal(fibs[3].price, 150);

  const pos = computePositionStats('long', 1.1, 1.12, 0.0001);
  assert.equal(pos.rrRatio, 2);
  assert.equal(pos.rewardPips, 200);

  const meas = computeMeasureStats(
    { time: 1000, price: 100 },
    { time: 4600, price: 105 },
    0.01
  );
  assert.equal(meas.pctChange, 5);
  assert.equal(meas.durationLabel, '1s');
});
