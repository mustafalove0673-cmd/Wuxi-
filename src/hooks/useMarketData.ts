import { useCallback, useEffect, useMemo, useState } from 'react';
import { computeOrderFlow, OrderFlowSummary } from '../indicators/orderFlow';
import type {
  BarsResponse,
  InstrumentInfo,
  MacroOverviewResponse,
  MarketQuote,
  OhlcvBar,
  Timeframe,
} from '../types/market';

const FALLBACK_INSTRUMENTS: InstrumentInfo[] = [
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
];

export function useMarketData(
  instrumentId: string,
  timeframe: Timeframe,
  liveFeedEnabled: boolean
) {
  const [instruments, setInstruments] = useState<InstrumentInfo[]>(FALLBACK_INSTRUMENTS);
  const [bars, setBars] = useState<OhlcvBar[]>([]);
  const [quote, setQuote] = useState<MarketQuote | null>(null);
  const [macro, setMacro] = useState<MacroOverviewResponse | null>(null);
  const [sourceMode, setSourceMode] = useState<'live' | 'fallback'>('live');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const currentInstrument = useMemo(() => {
    return instruments.find((i) => i.id === instrumentId) ?? instruments[0];
  }, [instruments, instrumentId]);

  useEffect(() => {
    let active = true;
    fetch('/api/market/instruments')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { instruments?: InstrumentInfo[] } | null) => {
        if (active && data?.instruments?.length) {
          setInstruments(data.instruments);
        }
      })
      .catch(() => {
        // Keep initial instruments
      });
    return () => {
      active = false;
    };
  }, []);

  const fetchMarketSnapshot = useCallback(
    async (showLoader: boolean) => {
      if (showLoader) setIsLoading(true);
      try {
        const [barsRes, quoteRes] = await Promise.all([
          fetch(
            `/api/market/bars?id=${encodeURIComponent(instrumentId)}&interval=${encodeURIComponent(timeframe)}&limit=260`
          ),
          fetch(`/api/market/quote?id=${encodeURIComponent(instrumentId)}`),
        ]);
        if (!barsRes.ok) throw new Error(`HTTP ${barsRes.status}`);
        const barsPayload = (await barsRes.json()) as BarsResponse;
        setBars(barsPayload.bars);
        setSourceMode(barsPayload.sourceMode);
        setError(null);
        if (quoteRes.ok) {
          const quotePayload = (await quoteRes.json()) as MarketQuote;
          setQuote(quotePayload);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Veri akışı hatası');
      } finally {
        if (showLoader) setIsLoading(false);
      }
    },
    [instrumentId, timeframe]
  );

  useEffect(() => {
    void fetchMarketSnapshot(true);
  }, [fetchMarketSnapshot]);

  // Periodic REST refresh (Forex / Futures / Quotes)
  useEffect(() => {
    if (!liveFeedEnabled) return;
    const timer = window.setInterval(() => {
      void fetchMarketSnapshot(false);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [liveFeedEnabled, fetchMarketSnapshot]);

  // Real-time Binance WebSocket stream for Crypto instruments
  useEffect(() => {
    if (!liveFeedEnabled || !currentInstrument?.wsStream) return;
    const wsInterval = timeframe === '1wk' ? '1w' : timeframe;
    const isFutures = currentInstrument.provider === 'BINANCEF';
    const host = isFutures
      ? 'wss://fstream.binance.com/ws'
      : 'wss://stream.binance.com:9443/ws';
    const wsUrl = `${host}/${currentInstrument.wsStream}_${wsInterval}`;

    let ws: WebSocket | null = null;
    let pendingBar: OhlcvBar | null = null;
    const flushTimer = window.setInterval(() => {
      if (!pendingBar) return;
      const barToApply = pendingBar;
      pendingBar = null;
      setBars((prev) => {
        if (prev.length === 0) return [barToApply];
        const last = prev[prev.length - 1];
        if (last.time === barToApply.time) {
          return [...prev.slice(0, -1), barToApply];
        }
        if (barToApply.time > last.time) {
          return [...prev.slice(-299), barToApply];
        }
        return prev;
      });
      setSourceMode('live');
    }, 600);

    try {
      ws = new WebSocket(wsUrl);
      ws.onmessage = (evt) => {
        try {
          const msg = JSON.parse(evt.data) as {
            k?: { t: number; o: string; h: string; l: string; c: string; v: string };
          };
          if (!msg.k) return;
          const k = msg.k;
          pendingBar = {
            time: Math.floor(k.t / 1000),
            open: Number(k.o),
            high: Number(k.h),
            low: Number(k.l),
            close: Number(k.c),
            volume: Number(k.v) || 1,
          };
        } catch {
          // Ignore malformed frame
        }
      };
    } catch {
      // Ignore WS connection failures in restricted environments
    }

    return () => {
      window.clearInterval(flushTimer);
      if (ws && ws.readyState < 2) {
        ws.close();
      }
    };
  }, [liveFeedEnabled, currentInstrument, timeframe]);

  // External Macro + Screener + Economic Calendar
  useEffect(() => {
    let active = true;
    const loadMacro = () => {
      fetch('/api/market/macro')
        .then((r) => (r.ok ? r.json() : null))
        .then((data: MacroOverviewResponse | null) => {
          if (active && data) setMacro(data);
        })
        .catch(() => {
          // Non-fatal
        });
    };
    loadMacro();
    if (!liveFeedEnabled) return () => {
      active = false;
    };
    const timer = window.setInterval(loadMacro, 25000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [liveFeedEnabled]);

  const orderFlow: OrderFlowSummary | null = useMemo(() => {
    if (bars.length === 0) return null;
    return computeOrderFlow(bars, 24);
  }, [bars]);

  return {
    instruments,
    currentInstrument,
    bars,
    quote,
    macro,
    orderFlow,
    sourceMode,
    isLoading,
    error,
  };
}
