export type MarketProvider = 'OANDA' | 'FOREXCOM' | 'BINANCE' | 'BINANCEF' | 'YAHOO';

export type MarketCategory = 'Forex' | 'Emtia' | 'Kripto' | 'Vadeli';

export type Timeframe = '1m' | '5m' | '15m' | '30m' | '1h' | '4h' | '1d' | '1wk';

export type CandleStyle = 'candles' | 'heikin' | 'hollow' | 'bars' | 'area';

export interface OhlcvBar {
  time: number; // UNIX timestamp in seconds
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface InstrumentInfo {
  id: string;
  symbol: string; // Yahoo/Binance API symbol
  displaySymbol: string;
  name: string;
  provider: MarketProvider;
  category: MarketCategory;
  decimals: number;
  pipSize: number;
  typicalSpreadPips: number;
  wsStream?: string;
}

export interface OrderBookLevel {
  price: number;
  size: number;
  total: number;
  side: 'bid' | 'ask';
}

export interface MarketQuote {
  symbol: string;
  displaySymbol: string;
  provider: MarketProvider;
  last: number;
  bid: number;
  ask: number;
  spreadPips: number;
  changePct: number;
  high24h: number;
  low24h: number;
  volume24h: number;
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
  sourceMode: 'live' | 'fallback';
  updatedAt: number;
}

export interface BarsResponse {
  instrument: InstrumentInfo;
  interval: Timeframe;
  bars: OhlcvBar[];
  quote: {
    last: number;
    bid: number;
    ask: number;
    spreadPips: number;
    changePct: number;
  };
  sourceMode: 'live' | 'fallback';
  fetchedAt: number;
}

export interface FearGreedEntry {
  value: number;
  classification: string;
  timestamp: number;
}

export interface ScreenerRow {
  id: string;
  displaySymbol: string;
  provider: MarketProvider;
  category: MarketCategory;
  price: number;
  changePct: number;
  spreadPips: number;
  signal: 'Güçlü Al' | 'Al' | 'Nötr' | 'Sat' | 'Güçlü Sat';
  decimals: number;
}

export interface MacroEvent {
  time: string;
  currency: string;
  title: string;
  impact: 'Yüksek' | 'Orta' | 'Düşük';
  forecast: string;
  previous: string;
}

export interface MacroOverviewResponse {
  fearGreed: FearGreedEntry | null;
  fxRatesBaseUsd: Record<string, number>;
  screener: ScreenerRow[];
  calendar: MacroEvent[];
  fetchedAt: number;
}
