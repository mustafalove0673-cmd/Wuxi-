import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  BarsResponse,
  FearGreedEntry,
  InstrumentInfo,
  MacroEvent,
  MacroOverviewResponse,
  MarketProvider,
  MarketQuote,
  OhlcvBar,
  OrderBookLevel,
  ScreenerRow,
  Timeframe,
} from './src/types/market.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const INSTRUMENTS: InstrumentInfo[] = [
  {
    id: 'OANDA:EURUSD',
    symbol: 'EURUSD=X',
    displaySymbol: 'EUR/USD',
    name: 'Euro / ABD Doları',
    provider: 'OANDA',
    category: 'Forex',
    decimals: 5,
    pipSize: 0.0001,
    typicalSpreadPips: 0.7,
  },
  {
    id: 'OANDA:GBPUSD',
    symbol: 'GBPUSD=X',
    displaySymbol: 'GBP/USD',
    name: 'İngiliz Sterlini / ABD Doları',
    provider: 'OANDA',
    category: 'Forex',
    decimals: 5,
    pipSize: 0.0001,
    typicalSpreadPips: 0.9,
  },
  {
    id: 'FOREXCOM:USDJPY',
    symbol: 'USDJPY=X',
    displaySymbol: 'USD/JPY',
    name: 'ABD Doları / Japon Yeni',
    provider: 'FOREXCOM',
    category: 'Forex',
    decimals: 3,
    pipSize: 0.01,
    typicalSpreadPips: 0.8,
  },
  {
    id: 'OANDA:USDTRY',
    symbol: 'USDTRY=X',
    displaySymbol: 'USD/TRY',
    name: 'ABD Doları / Türk Lirası',
    provider: 'OANDA',
    category: 'Forex',
    decimals: 4,
    pipSize: 0.0001,
    typicalSpreadPips: 3.2,
  },
  {
    id: 'FOREXCOM:AUDUSD',
    symbol: 'AUDUSD=X',
    displaySymbol: 'AUD/USD',
    name: 'Avustralya Doları / USD',
    provider: 'FOREXCOM',
    category: 'Forex',
    decimals: 5,
    pipSize: 0.0001,
    typicalSpreadPips: 0.8,
  },
  {
    id: 'OANDA:XAUUSD',
    symbol: 'GC=F',
    displaySymbol: 'XAU/USD',
    name: 'Ons Altın (Vadeli Spot)',
    provider: 'OANDA',
    category: 'Emtia',
    decimals: 2,
    pipSize: 0.1,
    typicalSpreadPips: 1.8,
  },
  {
    id: 'BINANCE:BTCUSDT',
    symbol: 'BTCUSDT',
    displaySymbol: 'BTC/USDT',
    name: 'Bitcoin Spot',
    provider: 'BINANCE',
    category: 'Kripto',
    decimals: 2,
    pipSize: 1,
    typicalSpreadPips: 0.5,
    wsStream: 'btcusdt@kline',
  },
  {
    id: 'BINANCE:ETHUSDT',
    symbol: 'ETHUSDT',
    displaySymbol: 'ETH/USDT',
    name: 'Ethereum Spot',
    provider: 'BINANCE',
    category: 'Kripto',
    decimals: 2,
    pipSize: 0.1,
    typicalSpreadPips: 0.3,
    wsStream: 'ethusdt@kline',
  },
  {
    id: 'BINANCEF:SOLUSDT',
    symbol: 'SOLUSDT',
    displaySymbol: 'SOL/USDT.P',
    name: 'Solana Sürekli Vadeli',
    provider: 'BINANCEF',
    category: 'Kripto',
    decimals: 2,
    pipSize: 0.01,
    typicalSpreadPips: 0.4,
    wsStream: 'solusdt@kline',
  },
  {
    id: 'YAHOO:ES1!',
    symbol: 'ES=F',
    displaySymbol: 'ES1! (S&P 500)',
    name: 'E-Mini S&P 500 Vadeli',
    provider: 'YAHOO',
    category: 'Vadeli',
    decimals: 2,
    pipSize: 0.25,
    typicalSpreadPips: 1.0,
  },
  {
    id: 'YAHOO:NQ1!',
    symbol: 'NQ=F',
    displaySymbol: 'NQ1! (Nasdaq)',
    name: 'E-Mini Nasdaq 100 Vadeli',
    provider: 'YAHOO',
    category: 'Vadeli',
    decimals: 2,
    pipSize: 0.25,
    typicalSpreadPips: 1.5,
  },
  {
    id: 'YAHOO:CL1!',
    symbol: 'CL=F',
    displaySymbol: 'CL1! (WTI)',
    name: 'Ham Petrol Vadeli',
    provider: 'YAHOO',
    category: 'Vadeli',
    decimals: 2,
    pipSize: 0.01,
    typicalSpreadPips: 2.0,
  },
];

const ALLOWED_INTERVALS = new Set<Timeframe>([
  '1m',
  '5m',
  '15m',
  '30m',
  '1h',
  '4h',
  '1d',
  '1wk',
]);

const INTERVAL_SECONDS: Record<Timeframe, number> = {
  '1m': 60,
  '5m': 300,
  '15m': 900,
  '30m': 1800,
  '1h': 3600,
  '4h': 14400,
  '1d': 86400,
  '1wk': 604800,
};

const cacheStore = new Map<string, { expiresAt: number; data: unknown }>();

function getCached<T>(key: string): T | null {
  const entry = cacheStore.get(key);
  if (!entry || Date.now() > entry.expiresAt) {
    return null;
  }
  return entry.data as T;
}

function setCached(key: string, data: unknown, ttlMs: number): void {
  cacheStore.set(key, { expiresAt: Date.now() + ttlMs, data });
}

function findInstrument(idOrSymbol: string, providerParam?: string): InstrumentInfo {
  const byId = INSTRUMENTS.find((item) => item.id === idOrSymbol);
  if (byId) return byId;
  const bySym = INSTRUMENTS.find(
    (item) =>
      item.symbol === idOrSymbol &&
      (!providerParam || item.provider === providerParam)
  );
  if (bySym) return bySym;
  return INSTRUMENTS[0];
}

function buildOrderBook(
  mid: number,
  pipSize: number,
  spreadPips: number,
  decimals: number
): { bids: OrderBookLevel[]; asks: OrderBookLevel[] } {
  const halfSpread = (spreadPips * pipSize) / 2;
  const bids: OrderBookLevel[] = [];
  const asks: OrderBookLevel[] = [];
  let cumBid = 0;
  let cumAsk = 0;
  for (let i = 0; i < 8; i++) {
    const step = (i + 1) * pipSize * 0.8;
    const bidSize = Number((12 + Math.sin(i * 1.9 + mid) * 7 + i * 3.4).toFixed(2));
    const askSize = Number((11 + Math.cos(i * 2.1 + mid) * 6.5 + i * 3.2).toFixed(2));
    cumBid = Number((cumBid + bidSize).toFixed(2));
    cumAsk = Number((cumAsk + askSize).toFixed(2));
    bids.push({
      price: Number((mid - halfSpread - step).toFixed(decimals)),
      size: bidSize,
      total: cumBid,
      side: 'bid',
    });
    asks.push({
      price: Number((mid + halfSpread + step).toFixed(decimals)),
      size: askSize,
      total: cumAsk,
      side: 'ask',
    });
  }
  return { bids, asks };
}

function generateDeterministicBars(
  instrument: InstrumentInfo,
  interval: Timeframe,
  limit: number
): OhlcvBar[] {
  const basePriceMap: Record<string, number> = {
    'EURUSD=X': 1.0842,
    'GBPUSD=X': 1.2685,
    'USDJPY=X': 151.42,
    'USDTRY=X': 34.68,
    'AUDUSD=X': 0.6542,
    'GC=F': 2648.5,
    BTCUSDT: 94250,
    ETHUSDT: 3420,
    SOLUSDT: 214.5,
    'ES=F': 6025.25,
    'NQ=F': 21140.5,
    'CL=F': 70.45,
  };
  const base = basePriceMap[instrument.symbol] ?? 100;
  const stepSec = INTERVAL_SECONDS[interval];
  const nowSec = Math.floor(Date.now() / 1000 / stepSec) * stepSec;
  const bars: OhlcvBar[] = [];
  let prevClose = base;
  const volScale = base * 0.0018;

  for (let i = limit; i >= 1; i--) {
    const t = nowSec - i * stepSec;
    const wave =
      Math.sin(i * 0.24) * volScale * 0.9 +
      Math.cos(i * 0.07) * volScale * 1.4 +
      Math.sin(i * 0.63) * volScale * 0.45;
    const open = prevClose;
    const close = Number((open + wave * 0.45).toFixed(instrument.decimals));
    const wickHigh = Math.abs(Math.sin(i * 1.7)) * volScale * 0.85;
    const wickLow = Math.abs(Math.cos(i * 1.3)) * volScale * 0.85;
    const high = Number((Math.max(open, close) + wickHigh).toFixed(instrument.decimals));
    const low = Number((Math.min(open, close) - wickLow).toFixed(instrument.decimals));
    const volume = Math.round(800 + Math.abs(Math.sin(i * 0.41)) * 4200);
    bars.push({ time: t, open, high, low, close, volume });
    prevClose = close;
  }
  return bars;
}

function resampleTo4h(bars: OhlcvBar[]): OhlcvBar[] {
  const buckets = new Map<number, OhlcvBar>();
  const span = 14400;
  for (const bar of bars) {
    const bucketTime = Math.floor(bar.time / span) * span;
    const existing = buckets.get(bucketTime);
    if (!existing) {
      buckets.set(bucketTime, { ...bar, time: bucketTime });
    } else {
      existing.high = Math.max(existing.high, bar.high);
      existing.low = Math.min(existing.low, bar.low);
      existing.close = bar.close;
      existing.volume += bar.volume;
    }
  }
  return Array.from(buckets.values()).sort((a, b) => a.time - b.time);
}

async function fetchBinanceBars(
  symbol: string,
  interval: Timeframe,
  limit: number,
  isFutures: boolean
): Promise<OhlcvBar[]> {
  const intervalMap: Record<Timeframe, string> = {
    '1m': '1m',
    '5m': '5m',
    '15m': '15m',
    '30m': '30m',
    '1h': '1h',
    '4h': '4h',
    '1d': '1d',
    '1wk': '1w',
  };
  const baseUrl = isFutures
    ? 'https://fapi.binance.com/fapi/v1/klines'
    : 'https://data-api.binance.vision/api/v3/klines';
  const url = `${baseUrl}?symbol=${encodeURIComponent(symbol)}&interval=${intervalMap[interval]}&limit=${limit}`;

  const response = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (!response.ok) {
    if (isFutures) {
      return fetchBinanceBars(symbol, interval, limit, false);
    }
    throw new Error(`Binance HTTP ${response.status}`);
  }
  const rows = (await response.json()) as Array<[number, string, string, string, string, string]>;
  return rows
    .map((r) => ({
      time: Math.floor(Number(r[0]) / 1000),
      open: Number(r[1]),
      high: Number(r[2]),
      low: Number(r[3]),
      close: Number(r[4]),
      volume: Number(r[5]) || 1,
    }))
    .filter((b) => Number.isFinite(b.close) && b.time > 0);
}

async function fetchYahooBars(
  symbol: string,
  interval: Timeframe,
  limit: number
): Promise<OhlcvBar[]> {
  const yahooIntervalMap: Record<Timeframe, { yInt: string; range: string }> = {
    '1m': { yInt: '1m', range: '5d' },
    '5m': { yInt: '5m', range: '5d' },
    '15m': { yInt: '15m', range: '1mo' },
    '30m': { yInt: '30m', range: '1mo' },
    '1h': { yInt: '60m', range: '3mo' },
    '4h': { yInt: '60m', range: '6mo' },
    '1d': { yInt: '1d', range: '2y' },
    '1wk': { yInt: '1wk', range: '5y' },
  };
  const cfg = yahooIntervalMap[interval];
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${cfg.yInt}&range=${cfg.range}`;
  const response = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(7000),
  });
  if (!response.ok) {
    throw new Error(`Yahoo HTTP ${response.status}`);
  }
  const payload = (await response.json()) as {
    chart?: {
      result?: Array<{
        timestamp?: number[];
        indicators?: {
          quote?: Array<{
            open?: Array<number | null>;
            high?: Array<number | null>;
            low?: Array<number | null>;
            close?: Array<number | null>;
            volume?: Array<number | null>;
          }>;
        };
      }>;
    };
  };

  const result = payload.chart?.result?.[0];
  const timestamps = result?.timestamp ?? [];
  const quote = result?.indicators?.quote?.[0];
  if (!quote || timestamps.length === 0) {
    throw new Error('Empty Yahoo chart response');
  }

  let bars: OhlcvBar[] = [];
  for (let i = 0; i < timestamps.length; i++) {
    const t = timestamps[i];
    const open = quote.open?.[i];
    const high = quote.high?.[i];
    const low = quote.low?.[i];
    const close = quote.close?.[i];
    const vol = quote.volume?.[i];
    if (
      t == null ||
      open == null ||
      high == null ||
      low == null ||
      close == null ||
      !Number.isFinite(close)
    ) {
      continue;
    }
    bars.push({
      time: t,
      open,
      high,
      low,
      close,
      volume: vol && vol > 0 ? vol : Math.round(Math.abs(close - open) * 100000 + 250),
    });
  }

  if (interval === '4h') {
    bars = resampleTo4h(bars);
  }
  return bars.slice(-limit);
}

async function getBarsForInstrument(
  instrument: InstrumentInfo,
  interval: Timeframe,
  limit: number
): Promise<BarsResponse> {
  const cacheKey = `bars:${instrument.id}:${interval}:${limit}`;
  const cached = getCached<BarsResponse>(cacheKey);
  if (cached) {
    return cached;
  }

  let bars: OhlcvBar[] = [];
  let sourceMode: 'live' | 'fallback' = 'live';

  try {
    if (instrument.provider === 'BINANCE' || instrument.provider === 'BINANCEF') {
      bars = await fetchBinanceBars(
        instrument.symbol,
        interval,
        limit,
        instrument.provider === 'BINANCEF'
      );
    } else {
      bars = await fetchYahooBars(instrument.symbol, interval, limit);
    }
    if (bars.length < 20) {
      throw new Error('Insufficient bars');
    }
  } catch {
    bars = generateDeterministicBars(instrument, interval, limit);
    sourceMode = 'fallback';
  }

  const lastBar = bars[bars.length - 1];
  const prevBar = bars[Math.max(0, bars.length - 2)];
  const last = lastBar.close;
  const spread = instrument.typicalSpreadPips * instrument.pipSize;
  const bid = Number((last - spread / 2).toFixed(instrument.decimals));
  const ask = Number((last + spread / 2).toFixed(instrument.decimals));
  const changePct =
    prevBar.close > 0
      ? Number((((last - bars[Math.max(0, bars.length - 25)].close) / bars[Math.max(0, bars.length - 25)].close) * 100).toFixed(2))
      : 0;

  const result: BarsResponse = {
    instrument,
    interval,
    bars,
    quote: {
      last,
      bid,
      ask,
      spreadPips: instrument.typicalSpreadPips,
      changePct,
    },
    sourceMode,
    fetchedAt: Date.now(),
  };

  setCached(cacheKey, result, 8000);
  return result;
}

const DEFAULT_CALENDAR: MacroEvent[] = [
  {
    time: '15:30',
    currency: 'USD',
    title: 'Tarım Dışı İstihdam (NFP)',
    impact: 'Yüksek',
    forecast: '195K',
    previous: '184K',
  },
  {
    time: '15:30',
    currency: 'USD',
    title: 'Çekirdek TÜFE (Aylık)',
    impact: 'Yüksek',
    forecast: '%0.3',
    previous: '%0.3',
  },
  {
    time: '16:15',
    currency: 'EUR',
    title: 'ECB Politika Faiz Kararı',
    impact: 'Yüksek',
    forecast: '%3.00',
    previous: '%3.25',
  },
  {
    time: '14:00',
    currency: 'TRY',
    title: 'TCMB Haftalık Repo Faizi',
    impact: 'Yüksek',
    forecast: '%47.5',
    previous: '%50.0',
  },
  {
    time: '18:00',
    currency: 'GBP',
    title: 'BoE Başkanı Konuşması',
    impact: 'Orta',
    forecast: '—',
    previous: '—',
  },
];

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, timestamp: Date.now() });
  });

  app.get('/api/market/instruments', (_req, res) => {
    res.json({ instruments: INSTRUMENTS });
  });

  app.get('/api/market/bars', async (req, res) => {
    const rawId = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    const rawSymbol = typeof req.query.symbol === 'string' ? req.query.symbol.trim() : '';
    const rawProvider =
      typeof req.query.provider === 'string' ? req.query.provider.trim() : undefined;
    const rawInterval =
      typeof req.query.interval === 'string' ? req.query.interval.trim() : '15m';
    const rawLimit = Number(req.query.limit ?? 240);

    const interval: Timeframe = ALLOWED_INTERVALS.has(rawInterval as Timeframe)
      ? (rawInterval as Timeframe)
      : '15m';
    const limit = Number.isFinite(rawLimit)
      ? Math.max(40, Math.min(400, Math.round(rawLimit)))
      : 240;

    const instrument = findInstrument(rawId || rawSymbol || 'OANDA:EURUSD', rawProvider);
    const data = await getBarsForInstrument(instrument, interval, limit);
    res.json(data);
  });

  app.get('/api/market/quote', async (req, res) => {
    const rawId = typeof req.query.id === 'string' ? req.query.id.trim() : 'OANDA:EURUSD';
    const instrument = findInstrument(rawId);
    const cacheKey = `quote:${instrument.id}`;
    const cached = getCached<MarketQuote>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const barsResp = await getBarsForInstrument(instrument, '15m', 120);
    const bars = barsResp.bars;
    const last = barsResp.quote.last;
    const high24h = Math.max(...bars.slice(-96).map((b) => b.high));
    const low24h = Math.min(...bars.slice(-96).map((b) => b.low));
    const volume24h = Math.round(
      bars.slice(-96).reduce((acc, b) => acc + b.volume, 0)
    );

    let { bids, asks } = buildOrderBook(
      last,
      instrument.pipSize,
      instrument.typicalSpreadPips,
      instrument.decimals
    );

    if (instrument.provider === 'BINANCE' || instrument.provider === 'BINANCEF') {
      try {
        const depthRes = await fetch(
          `https://data-api.binance.vision/api/v3/depth?symbol=${encodeURIComponent(instrument.symbol)}&limit=8`,
          { signal: AbortSignal.timeout(4000) }
        );
        if (depthRes.ok) {
          const depth = (await depthRes.json()) as {
            bids?: [string, string][];
            asks?: [string, string][];
          };
          if (depth.bids?.length && depth.asks?.length) {
            let cumB = 0;
            bids = depth.bids.map(([p, s]) => {
              const size = Number(Number(s).toFixed(3));
              cumB = Number((cumB + size).toFixed(3));
              return { price: Number(p), size, total: cumB, side: 'bid' };
            });
            let cumA = 0;
            asks = depth.asks.map(([p, s]) => {
              const size = Number(Number(s).toFixed(3));
              cumA = Number((cumA + size).toFixed(3));
              return { price: Number(p), size, total: cumA, side: 'ask' };
            });
          }
        }
      } catch {
        // Fallback depth already constructed
      }
    }

    const quote: MarketQuote = {
      symbol: instrument.symbol,
      displaySymbol: instrument.displaySymbol,
      provider: instrument.provider as MarketProvider,
      last,
      bid: barsResp.quote.bid,
      ask: barsResp.quote.ask,
      spreadPips: barsResp.quote.spreadPips,
      changePct: barsResp.quote.changePct,
      high24h,
      low24h,
      volume24h,
      bids,
      asks,
      sourceMode: barsResp.sourceMode,
      updatedAt: Date.now(),
    };

    setCached(cacheKey, quote, 5000);
    res.json(quote);
  });

  app.get('/api/market/macro', async (_req, res) => {
    const cacheKey = 'macro:overview';
    const cached = getCached<MacroOverviewResponse>(cacheKey);
    if (cached) {
      res.json(cached);
      return;
    }

    const [fngRes, fxRes, screenerRows] = await Promise.all([
      fetch('https://api.alternative.me/fng/?limit=1', {
        signal: AbortSignal.timeout(4500),
      })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      fetch('https://api.frankfurter.app/latest?from=USD&to=EUR,GBP,JPY,CHF,TRY,CAD,AUD', {
        signal: AbortSignal.timeout(4500),
      })
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null),
      Promise.all(
        INSTRUMENTS.slice(0, 8).map(async (inst): Promise<ScreenerRow> => {
          const b = await getBarsForInstrument(inst, '1h', 60);
          const pct = b.quote.changePct;
          const signal: ScreenerRow['signal'] =
            pct > 0.6
              ? 'Güçlü Al'
              : pct > 0.1
                ? 'Al'
                : pct < -0.6
                  ? 'Güçlü Sat'
                  : pct < -0.1
                    ? 'Sat'
                    : 'Nötr';
          return {
            id: inst.id,
            displaySymbol: inst.displaySymbol,
            provider: inst.provider,
            category: inst.category,
            price: b.quote.last,
            changePct: pct,
            spreadPips: inst.typicalSpreadPips,
            signal,
            decimals: inst.decimals,
          };
        })
      ),
    ]);

    const fngRaw = (
      fngRes as { data?: Array<{ value: string; value_classification: string; timestamp: string }> } | null
    )?.data?.[0];

    const fearGreed: FearGreedEntry | null = fngRaw
      ? {
          value: Number(fngRaw.value) || 55,
          classification: fngRaw.value_classification || 'Neutral',
          timestamp: Number(fngRaw.timestamp) * 1000 || Date.now(),
        }
      : { value: 64, classification: 'Greed', timestamp: Date.now() };

    const fxRatesBaseUsd: Record<string, number> =
      (fxRes as { rates?: Record<string, number> } | null)?.rates ?? {
        EUR: 0.922,
        GBP: 0.788,
        JPY: 151.4,
        CHF: 0.881,
        TRY: 34.68,
        CAD: 1.398,
        AUD: 1.528,
      };

    const overview: MacroOverviewResponse = {
      fearGreed,
      fxRatesBaseUsd,
      screener: screenerRows,
      calendar: DEFAULT_CALENDAR,
      fetchedAt: Date.now(),
    };

    setCached(cacheKey, overview, 20000);
    res.json(overview);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
