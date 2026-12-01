import type { OhlcvBar } from '../types/market';
import {
  SeriesValues,
  atr,
  bollinger,
  cci,
  crossover,
  crossunder,
  ema,
  highest,
  hma,
  lowest,
  macd,
  mfi,
  obv,
  rma,
  roc,
  rsi,
  sma,
  stdev,
  supertrend,
  vwap,
  wma,
} from '../indicators/math';

export interface ScriptPlotOutput {
  id: string;
  title: string;
  color: string;
  lineWidth: number;
  overlay: boolean;
  values: SeriesValues;
}

export interface ScriptSignalMarker {
  time: number;
  side: 'buy' | 'sell';
  label: string;
  price: number;
}

export interface BacktestTrade {
  entryTime: number;
  exitTime: number;
  side: 'long' | 'short';
  entryPrice: number;
  exitPrice: number;
  pnlPct: number;
}

export interface BacktestMetrics {
  totalTrades: number;
  winTrades: number;
  lossTrades: number;
  winRatePct: number;
  netProfitPct: number;
  maxDrawdownPct: number;
  profitFactor: number;
  trades: BacktestTrade[];
}

export interface ScriptExecutionResult {
  title: string;
  overlay: boolean;
  isStrategy: boolean;
  plots: ScriptPlotOutput[];
  markers: ScriptSignalMarker[];
  backtest: BacktestMetrics | null;
  error: string | null;
}

export interface ScriptPreset {
  id: string;
  name: string;
  mode: 'pine' | 'js';
  description: string;
  code: string;
}

export const SCRIPT_PRESETS: ScriptPreset[] = [
  {
    id: 'pine-ema-cross',
    name: 'Pine v5 · EMA Kesişim Stratejisi',
    mode: 'pine',
    description: 'EMA(9) ve EMA(21) kesişimleri ile otomatik Al/Sat backtesti',
    code: `//@version=5
strategy("EMA Kesişim Pro", overlay=true)
fast = ta.ema(close, 9)
slow = ta.ema(close, 21)
plot(fast, title="EMA 9", color="#22D3EE", linewidth=2)
plot(slow, title="EMA 21", color="#F59E0B", linewidth=2)
if ta.crossover(fast, slow)
    strategy.entry("Al", strategy.long)
if ta.crossunder(fast, slow)
    strategy.close("Al")
`,
  },
  {
    id: 'pine-rsi-reversion',
    name: 'Pine v5 · RSI Dönüş Stratejisi',
    mode: 'pine',
    description: 'RSI 32 altı alım, 68 üstü kâr realizasyonu',
    code: `//@version=5
strategy("RSI Geri Dönüş", overlay=false)
r = ta.rsi(close, 14)
plot(r, title="RSI 14", color="#38BDF8", linewidth=2)
if r < 32
    strategy.entry("Long", strategy.long)
if r > 68
    strategy.close("Long")
`,
  },
  {
    id: 'js-supertrend-vwap',
    name: 'Wickline JS · Supertrend + VWAP Akışı',
    mode: 'js',
    description: 'Fiyat VWAP üstündeyken Supertrend yön değişimini yakalar',
    code: `// Wickline JS Strateji Motoru
const vw = ta.vwap();
const st = ta.supertrend(10, 3);
plot(vw, { title: "VWAP", color: "#FACC15", lineWidth: 2, overlay: true });
plot(st.line, { title: "Supertrend", color: "#22C55E", lineWidth: 2, overlay: true });

for (let i = 2; i < bars.length; i++) {
  if (bars[i].close > vw[i] && st.direction[i] === 1 && st.direction[i - 1] === -1) {
    buy(i, "ST+VWAP Al");
  } else if (st.direction[i] === -1 && st.direction[i - 1] === 1) {
    sell(i, "ST Çıkış");
  }
}
`,
  },
];

const FORBIDDEN_TOKENS = [
  'window',
  'document',
  'globalThis',
  'fetch',
  'XMLHttpRequest',
  'eval',
  'Function',
  'process',
  'require',
  'import',
  'localStorage',
  'sessionStorage',
  '__proto__',
  'constructor',
  'prototype',
];

export function validateScriptSafety(code: string): string | null {
  if (!code || !code.trim()) {
    return 'Betik kodu boş olamaz.';
  }
  if (code.length > 16000) {
    return 'Betik boyutu 16 KB sınırını aşıyor.';
  }
  for (const token of FORBIDDEN_TOKENS) {
    const pattern = new RegExp(`\\b${token}\\b`);
    if (pattern.test(code)) {
      return `Güvenlik kısıtı: '${token}' kullanımına izin verilmiyor.`;
    }
  }
  return null;
}

function splitArgs(raw: string): string[] {
  const args: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let current = '';
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (quote) {
      current += ch;
      if (ch === quote && raw[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) {
      args.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim()) args.push(current.trim());
  return args;
}

export function transpilePineToJs(pineCode: string): {
  jsCode: string;
  title: string;
  overlay: boolean;
  isStrategy: boolean;
} {
  let title = 'Pine Betik';
  let overlay = true;
  let isStrategy = false;

  const lines = pineCode.split(/\r?\n/);
  const setupLines: string[] = [];
  const barLoopLines: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('//')) continue;

    if (line.startsWith('indicator(') || line.startsWith('strategy(')) {
      isStrategy = line.startsWith('strategy(');
      const titleMatch = line.match(/["']([^"']+)["']/);
      if (titleMatch) title = titleMatch[1];
      const ovMatch = line.match(/overlay\s*=\s*(true|false)/);
      if (ovMatch) overlay = ovMatch[1] === 'true';
      continue;
    }

    // plot(expr, title="...", color="#...", linewidth=2)
    if (line.startsWith('plot(') && line.endsWith(')')) {
      const inner = line.slice(5, -1);
      const args = splitArgs(inner);
      const seriesExpr = args[0] ?? 'close';
      let pTitle = 'Plot';
      let pColor = '#38BDF8';
      let pWidth = 2;
      for (let k = 1; k < args.length; k++) {
        const a = args[k];
        if (a.startsWith('title=')) {
          pTitle = a.replace(/^title\s*=\s*["']?/, '').replace(/["']$/, '');
        } else if (a.startsWith('color=')) {
          pColor = a.replace(/^color\s*=\s*["']?/, '').replace(/["']$/, '');
        } else if (a.startsWith('linewidth=')) {
          pWidth = Number(a.replace(/^linewidth\s*=\s*/, '')) || 2;
        }
      }
      setupLines.push(
        `plot(${seriesExpr}, { title: ${JSON.stringify(pTitle)}, color: ${JSON.stringify(pColor)}, lineWidth: ${pWidth}, overlay: ${overlay} });`
      );
      continue;
    }

    // Variable assignment using ta.* -> evaluate once as series in setup
    const assignMatch = line.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(.+)$/);
    if (assignMatch) {
      const varName = assignMatch[1];
      const rhs = assignMatch[2].replace(/\bcolor\./g, 'color_');
      setupLines.push(`const ${varName} = ${rhs};`);
      continue;
    }

    // Strategy / conditional lines
    const ifMatch = line.match(/^if\s+(.+)$/);
    if (ifMatch) {
      let cond = ifMatch[1]
        .replace(/ta\.crossover\(([^,]+),\s*([^)]+)\)/g, 'ta.crossoverAt($1, $2, i)')
        .replace(/ta\.crossunder\(([^,]+),\s*([^)]+)\)/g, 'ta.crossunderAt($1, $2, i)')
        .replace(/\band\b/g, '&&')
        .replace(/\bor\b/g, '||')
        .replace(/\bnot\b/g, '!');
      // Replace series identifiers inside loop condition with indexed lookup helper __val(x, i)
      cond = cond.replace(/\b(close|open|high|low|volume)\b/g, '$1[i]');
      // Any plain variable used in comparison like `r < 32`
      cond = cond.replace(
        /\b([a-zA-Z_][a-zA-Z0-9_]*)\s*(<=|>=|<|>|==|!=)/g,
        (_m, ident, op) =>
          ident === 'i' || ident === 'ta' || ident.endsWith(']')
            ? `${ident} ${op}`
            : `__val(${ident}, i) ${op}`
      );
      barLoopLines.push(`if (${cond}) {`);
      continue;
    }

    if (line.startsWith('strategy.entry(')) {
      const m = line.match(/strategy\.entry\(\s*["']([^"']+)["'](?:\s*,\s*([^)]+))?\)/);
      const label = m?.[1] ?? 'Giriş';
      const dir = m?.[2]?.includes('short') ? 'sell' : 'buy';
      barLoopLines.push(`  ${dir}(i, ${JSON.stringify(label)});`);
      barLoopLines.push('}');
      continue;
    }

    if (line.startsWith('strategy.close(') || line.startsWith('strategy.exit(')) {
      const m = line.match(/strategy\.(?:close|exit)\(\s*["']([^"']+)["']/);
      const label = m?.[1] ? `${m[1]} Çıkış` : 'Çıkış';
      barLoopLines.push(`  sell(i, ${JSON.stringify(label)});`);
      barLoopLines.push('}');
      continue;
    }
  }

  const jsCode = [
    ...setupLines,
    barLoopLines.length > 0 ? `for (let i = 1; i < bars.length; i++) {\n${barLoopLines.join('\n')}\n}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return { jsCode, title, overlay, isStrategy };
}

function computeBacktest(
  bars: OhlcvBar[],
  markers: ScriptSignalMarker[]
): BacktestMetrics | null {
  if (markers.length === 0 || bars.length === 0) return null;
  const sorted = [...markers].sort((a, b) => a.time - b.time);
  const trades: BacktestTrade[] = [];
  let openBuy: ScriptSignalMarker | null = null;

  for (const m of sorted) {
    if (m.side === 'buy' && !openBuy) {
      openBuy = m;
    } else if (m.side === 'sell' && openBuy) {
      const pnlPct =
        openBuy.price > 0 ? ((m.price - openBuy.price) / openBuy.price) * 100 : 0;
      trades.push({
        entryTime: openBuy.time,
        exitTime: m.time,
        side: 'long',
        entryPrice: openBuy.price,
        exitPrice: m.price,
        pnlPct: Number(pnlPct.toFixed(3)),
      });
      openBuy = null;
    }
  }

  // Close open position at last bar for mark-to-market evaluation
  if (openBuy) {
    const last = bars[bars.length - 1];
    if (last.time > openBuy.time) {
      const pnlPct =
        openBuy.price > 0 ? ((last.close - openBuy.price) / openBuy.price) * 100 : 0;
      trades.push({
        entryTime: openBuy.time,
        exitTime: last.time,
        side: 'long',
        entryPrice: openBuy.price,
        exitPrice: last.close,
        pnlPct: Number(pnlPct.toFixed(3)),
      });
    }
  }

  if (trades.length === 0) return null;

  let equity = 100;
  let peak = 100;
  let maxDd = 0;
  let grossProfit = 0;
  let grossLoss = 0;
  let winTrades = 0;

  for (const t of trades) {
    equity *= 1 + t.pnlPct / 100;
    if (equity > peak) peak = equity;
    const dd = peak > 0 ? ((peak - equity) / peak) * 100 : 0;
    if (dd > maxDd) maxDd = dd;
    if (t.pnlPct >= 0) {
      winTrades++;
      grossProfit += t.pnlPct;
    } else {
      grossLoss += Math.abs(t.pnlPct);
    }
  }

  return {
    totalTrades: trades.length,
    winTrades,
    lossTrades: trades.length - winTrades,
    winRatePct: Number(((winTrades / trades.length) * 100).toFixed(1)),
    netProfitPct: Number((equity - 100).toFixed(2)),
    maxDrawdownPct: Number(maxDd.toFixed(2)),
    profitFactor:
      grossLoss > 0
        ? Number((grossProfit / grossLoss).toFixed(2))
        : grossProfit > 0
          ? 9.99
          : 1,
    trades,
  };
}

export function runTradingScript(
  code: string,
  mode: 'pine' | 'js',
  bars: OhlcvBar[]
): ScriptExecutionResult {
  const safetyErr = validateScriptSafety(code);
  if (safetyErr) {
    return {
      title: 'Betik Hatası',
      overlay: true,
      isStrategy: false,
      plots: [],
      markers: [],
      backtest: null,
      error: safetyErr,
    };
  }

  if (bars.length === 0) {
    return {
      title: 'Betik',
      overlay: true,
      isStrategy: false,
      plots: [],
      markers: [],
      backtest: null,
      error: 'Grafik verisi bekleniyor.',
    };
  }

  let jsCode = code;
  let title = 'Özel JS Betiği';
  let overlay = true;
  let isStrategy = false;

  if (mode === 'pine' || code.includes('//@version') || /\b(?:strategy|indicator)\s*\(/.test(code)) {
    const transpiled = transpilePineToJs(code);
    jsCode = transpiled.jsCode;
    title = transpiled.title;
    overlay = transpiled.overlay;
    isStrategy = transpiled.isStrategy;
  }

  const close = bars.map((b) => b.close);
  const open = bars.map((b) => b.open);
  const high = bars.map((b) => b.high);
  const low = bars.map((b) => b.low);
  const volume = bars.map((b) => b.volume);
  const hl2 = bars.map((b) => (b.high + b.low) / 2);

  const plots: ScriptPlotOutput[] = [];
  const markers: ScriptSignalMarker[] = [];

  const ta = {
    sma: (src: SeriesValues, p = 14) => sma(src, p),
    ema: (src: SeriesValues, p = 14) => ema(src, p),
    wma: (src: SeriesValues, p = 14) => wma(src, p),
    rma: (src: SeriesValues, p = 14) => rma(src, p),
    hma: (src: SeriesValues, p = 14) => hma(src, p),
    rsi: (src: SeriesValues, p = 14) => rsi(src, p),
    macd: (src: SeriesValues, f = 12, s = 26, sig = 9) => macd(src, f, s, sig),
    bb: (src: SeriesValues, p = 20, m = 2) => bollinger(src, p, m),
    stdev: (src: SeriesValues, p = 20) => stdev(src, p),
    highest: (src: SeriesValues, p = 14) => highest(src, p),
    lowest: (src: SeriesValues, p = 14) => lowest(src, p),
    roc: (src: SeriesValues, p = 12) => roc(src, p),
    atr: (p = 14) => atr(bars, p),
    cci: (p = 20) => cci(bars, p),
    mfi: (p = 14) => mfi(bars, p),
    obv: () => obv(bars),
    vwap: () => vwap(bars),
    supertrend: (p = 10, m = 3) => supertrend(bars, p, m),
    crossoverAt: (a: SeriesValues, b: SeriesValues, i: number) => crossover(a, b, i),
    crossunderAt: (a: SeriesValues, b: SeriesValues, i: number) => crossunder(a, b, i),
  };

  const plot = (
    values: SeriesValues,
    opts?: { title?: string; color?: string; lineWidth?: number; overlay?: boolean }
  ) => {
    if (!Array.isArray(values)) return;
    plots.push({
      id: `script-plot-${plots.length}`,
      title: opts?.title ?? `Çizgi ${plots.length + 1}`,
      color: opts?.color ?? '#38BDF8',
      lineWidth: opts?.lineWidth ?? 2,
      overlay: opts?.overlay ?? overlay,
      values,
    });
  };

  const buy = (i: number, label = 'AL') => {
    const bar = bars[i];
    if (!bar) return;
    markers.push({ time: bar.time, side: 'buy', label, price: bar.close });
  };

  const sell = (i: number, label = 'SAT') => {
    const bar = bars[i];
    if (!bar) return;
    markers.push({ time: bar.time, side: 'sell', label, price: bar.close });
  };

  const __val = (x: unknown, i: number): number => {
    if (Array.isArray(x)) {
      const v = x[i];
      return typeof v === 'number' && Number.isFinite(v) ? v : NaN;
    }
    return typeof x === 'number' ? x : NaN;
  };

  try {
    const runner = new Function(
      'bars',
      'close',
      'open',
      'high',
      'low',
      'volume',
      'hl2',
      'ta',
      'plot',
      'buy',
      'sell',
      '__val',
      `"use strict";\n${jsCode}`
    );
    runner(bars, close, open, high, low, volume, hl2, ta, plot, buy, sell, __val);

    return {
      title,
      overlay,
      isStrategy: isStrategy || markers.length > 0,
      plots,
      markers,
      backtest: computeBacktest(bars, markers),
      error: null,
    };
  } catch (err) {
    return {
      title,
      overlay,
      isStrategy,
      plots: [],
      markers: [],
      backtest: null,
      error: err instanceof Error ? err.message : 'Betik çalıştırma hatası',
    };
  }
}
