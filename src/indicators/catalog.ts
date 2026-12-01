import type { OhlcvBar } from '../types/market';
import {
  SeriesValues,
  alma,
  atr,
  bollinger,
  cci,
  dema,
  dmi,
  ema,
  extractSource,
  highest,
  hma,
  ichimoku,
  kama,
  linreg,
  lowest,
  macd,
  mcginley,
  mfi,
  obv,
  psar,
  rma,
  roc,
  rsi,
  sma,
  stdev,
  stochastic,
  supertrend,
  t3,
  tema,
  trima,
  trueRange,
  vwap,
  vwma,
  wma,
  wpr,
  zlema,
} from './math';
import { computeOrderFlow } from './orderFlow';

export type IndicatorCategory =
  | 'Hareketli Ortalamalar'
  | 'Trend & Kanal'
  | 'Momentum & Osilatör'
  | 'Volatilite & İstatistik'
  | 'Hacim & Order Flow';

export interface IndicatorPlot {
  id: string;
  label: string;
  kind: 'line' | 'histogram';
  color: string;
  lineWidth?: number;
  values: SeriesValues;
}

export interface IndicatorDefinition {
  id: string;
  name: string;
  shortName: string;
  category: IndicatorCategory;
  placement: 'overlay' | 'pane';
  defaultParams: Record<string, number>;
  description: string;
  compute: (bars: OhlcvBar[], params: Record<string, number>) => IndicatorPlot[];
}

export interface ActiveIndicator {
  id: string;
  params: Record<string, number>;
  visible: boolean;
}

function makeMa(
  id: string,
  name: string,
  shortName: string,
  period: number,
  color: string,
  fn: (vals: SeriesValues, p: number) => SeriesValues,
  description: string
): IndicatorDefinition {
  return {
    id,
    name,
    shortName,
    category: 'Hareketli Ortalamalar',
    placement: 'overlay',
    defaultParams: { period },
    description,
    compute: (bars, params) => {
      const p = params.period ?? period;
      return [
        {
          id: `${id}-main`,
          label: `${shortName}(${p})`,
          kind: 'line',
          color,
          lineWidth: 2,
          values: fn(extractSource(bars, 'close'), p),
        },
      ];
    },
  };
}

function makeOscillator(
  id: string,
  name: string,
  shortName: string,
  category: IndicatorCategory,
  defaultParams: Record<string, number>,
  description: string,
  compute: (bars: OhlcvBar[], params: Record<string, number>) => IndicatorPlot[]
): IndicatorDefinition {
  return {
    id,
    name,
    shortName,
    category,
    placement: 'pane',
    defaultParams,
    description,
    compute,
  };
}

function makeOverlay(
  id: string,
  name: string,
  shortName: string,
  category: IndicatorCategory,
  defaultParams: Record<string, number>,
  description: string,
  compute: (bars: OhlcvBar[], params: Record<string, number>) => IndicatorPlot[]
): IndicatorDefinition {
  return {
    id,
    name,
    shortName,
    category,
    placement: 'overlay',
    defaultParams,
    description,
    compute,
  };
}

function zeroLineAwareDiff(a: SeriesValues, b: SeriesValues): SeriesValues {
  return a.map((v, i) => (v !== null && b[i] !== null ? v - (b[i] as number) : null));
}

export const INDICATORS_CATALOG: IndicatorDefinition[] = [
  // === 1. HAREKETLİ ORTALAMALAR (26) ===
  makeMa('sma-9', 'Basit Hareketli Ortalama (9)', 'SMA9', 9, '#38BDF8', sma, '9 barlık kapanış ortalaması'),
  makeMa('sma-20', 'Basit Hareketli Ortalama (20)', 'SMA20', 20, '#0EA5E9', sma, 'Kısa-orta vade basit ortalama'),
  makeMa('sma-50', 'Basit Hareketli Ortalama (50)', 'SMA50', 50, '#F59E0B', sma, 'Orta vade kurumsal trend ortalaması'),
  makeMa('sma-100', 'Basit Hareketli Ortalama (100)', 'SMA100', 100, '#EC4899', sma, 'Geniş dalga destek/direnç ortalaması'),
  makeMa('sma-200', 'Basit Hareketli Ortalama (200)', 'SMA200', 200, '#EF4444', sma, 'Ana boğa/ayı eşiği'),
  makeMa('ema-9', 'Üssel Hareketli Ortalama (9)', 'EMA9', 9, '#22D3EE', ema, 'Hızlı scalping üssel ortalaması'),
  makeMa('ema-12', 'Üssel Hareketli Ortalama (12)', 'EMA12', 12, '#06B6D4', ema, 'MACD hızlı bacak ortalaması'),
  makeMa('ema-20', 'Üssel Hareketli Ortalama (20)', 'EMA20', 20, '#3B82F6', ema, 'Trend geri çekilme ortalaması'),
  makeMa('ema-26', 'Üssel Hareketli Ortalama (26)', 'EMA26', 26, '#6366F1', ema, 'MACD yavaş bacak ortalaması'),
  makeMa('ema-50', 'Üssel Hareketli Ortalama (50)', 'EMA50', 50, '#A855F7', ema, 'Orta vade dinamik destek'),
  makeMa('ema-100', 'Üssel Hareketli Ortalama (100)', 'EMA100', 100, '#D946EF', ema, 'Uzun vade dinamik eşik'),
  makeMa('ema-200', 'Üssel Hareketli Ortalama (200)', 'EMA200', 200, '#F43F5E', ema, 'Makro üssel trend hattı'),
  makeMa('wma-20', 'Ağırlıklı Hareketli Ortalama', 'WMA', 20, '#10B981', wma, 'Yakın barlara doğrusal ağırlık verir'),
  makeMa('rma-14', 'Wilder RMA Ortalaması', 'RMA', 14, '#14B8A6', rma, 'RSI ve ATR tabanlı yumuşatma'),
  makeMa('hma-21', 'Hull Hareketli Ortalama (HMA)', 'HMA', 21, '#FBBF24', hma, 'Minimum gecikmeli keskin trend eğrisi'),
  makeMa('dema-20', 'Çift Üssel Ortalama (DEMA)', 'DEMA', 20, '#34D399', dema, 'Gecikmesi azaltılmış çift EMA'),
  makeMa('tema-20', 'Üçlü Üssel Ortalama (TEMA)', 'TEMA', 20, '#60A5FA', tema, 'Ultra hızlı üçlü EMA'),
  makeMa('alma-9', 'Arnaud Legoux MA (ALMA)', 'ALMA', 9, '#F472B6', (v, p) => alma(v, p, 0.85, 6), 'Gauss pencereli gürültü filtresi'),
  makeMa('kama-10', 'Kaufman Adaptif MA (KAMA)', 'KAMA', 10, '#FB923C', (v, p) => kama(v, p, 2, 30), 'Volatiliteye uyumlu adaptif ortalama'),
  makeMa('zlema-20', 'Zero-Lag EMA (ZLEMA)', 'ZLEMA', 20, '#2DD4BF', zlema, 'Momentum telafili sıfır gecikme EMA'),
  makeMa('t3-10', 'Tillson T3 Ortalaması', 'T3', 10, '#C084FC', (v, p) => t3(v, p, 0.7), 'Yüksek pürüzsüzlüklü Tillson eğrisi'),
  makeMa('mcginley-14', 'McGinley Dynamic', 'MD', 14, '#A3E635', mcginley, 'Piyasa hızına otomatik ayarlanan ortalama'),
  makeMa('trima-20', 'Üçgen Hareketli Ortalama', 'TRIMA', 20, '#38BDF8', trima, 'Çift düzleştirilmiş orta ağırlıklı MA'),
  makeMa('linreg-20', 'Doğrusal Regresyon Eğrisi', 'LinReg', 20, '#E879F9', linreg, 'En küçük kareler trend projeksiyonu'),
  makeOverlay('vwma-20', 'Hacim Ağırlıklı MA (VWMA)', 'VWMA', 'Hareketli Ortalamalar', { period: 20 }, 'Hacim yoğunluklu fiyat ortalaması', (bars, p) => [
    { id: 'vwma-line', label: `VWMA(${p.period ?? 20})`, kind: 'line', color: '#4ADE80', lineWidth: 2, values: vwma(bars, p.period ?? 20) },
  ]),
  makeOverlay('ema-ribbon', 'Üçlü EMA Şeridi (9/21/55)', 'Ribbon', 'Hareketli Ortalamalar', { fast: 9, mid: 21, slow: 55 }, 'Hızlı-orta-yavaş çoklu trend şeridi', (bars, p) => {
    const c = extractSource(bars, 'close');
    return [
      { id: 'rib-1', label: 'EMA Fast', kind: 'line', color: '#22D3EE', lineWidth: 1, values: ema(c, p.fast ?? 9) },
      { id: 'rib-2', label: 'EMA Mid', kind: 'line', color: '#FBBF24', lineWidth: 2, values: ema(c, p.mid ?? 21) },
      { id: 'rib-3', label: 'EMA Slow', kind: 'line', color: '#F43F5E', lineWidth: 2, values: ema(c, p.slow ?? 55) },
    ];
  }),

  // === 2. TREND & KANAL (24) ===
  makeOverlay('bb-20', 'Bollinger Bantları (BB)', 'BB', 'Trend & Kanal', { period: 20, mult: 2 }, 'Standart sapma tabanlı üst/orta/alt bant', (bars, p) => {
    const b = bollinger(extractSource(bars, 'close'), p.period ?? 20, p.mult ?? 2);
    return [
      { id: 'bb-u', label: 'BB Üst', kind: 'line', color: '#38BDF8', lineWidth: 1, values: b.upper },
      { id: 'bb-m', label: 'BB Baz', kind: 'line', color: '#94A3B8', lineWidth: 1, values: b.basis },
      { id: 'bb-l', label: 'BB Alt', kind: 'line', color: '#38BDF8', lineWidth: 1, values: b.lower },
    ];
  }),
  makeOverlay('keltner-20', 'Keltner Kanalı', 'KC', 'Trend & Kanal', { period: 20, mult: 1.5 }, 'EMA ve ATR tabanlı dinamik kanal', (bars, p) => {
    const mid = ema(extractSource(bars, 'close'), p.period ?? 20);
    const a = atr(bars, p.period ?? 20);
    const mult = p.mult ?? 1.5;
    return [
      { id: 'kc-u', label: 'KC Üst', kind: 'line', color: '#A855F7', lineWidth: 1, values: mid.map((m, i) => (m !== null && a[i] !== null ? m + mult * (a[i] as number) : null)) },
      { id: 'kc-m', label: 'KC Orta', kind: 'line', color: '#C084FC', lineWidth: 1, values: mid },
      { id: 'kc-l', label: 'KC Alt', kind: 'line', color: '#A855F7', lineWidth: 1, values: mid.map((m, i) => (m !== null && a[i] !== null ? m - mult * (a[i] as number) : null)) },
    ];
  }),
  makeOverlay('donchian-20', 'Donchian Kanalı', 'DC', 'Trend & Kanal', { period: 20 }, 'N-bar en yüksek/en düşük kırılım kanalı', (bars, p) => {
    const per = p.period ?? 20;
    const hh = highest(bars.map((b) => b.high), per);
    const ll = lowest(bars.map((b) => b.low), per);
    const mid = hh.map((h, i) => (h !== null && ll[i] !== null ? (h + (ll[i] as number)) / 2 : null));
    return [
      { id: 'dc-u', label: 'DC Üst', kind: 'line', color: '#10B981', lineWidth: 1, values: hh },
      { id: 'dc-m', label: 'DC Orta', kind: 'line', color: '#6EE7B7', lineWidth: 1, values: mid },
      { id: 'dc-l', label: 'DC Alt', kind: 'line', color: '#EF4444', lineWidth: 1, values: ll },
    ];
  }),
  makeOverlay('supertrend', 'Supertrend', 'ST', 'Trend & Kanal', { period: 10, mult: 3 }, 'ATR tabanlı trend takip durağı', (bars, p) => {
    const st = supertrend(bars, p.period ?? 10, p.mult ?? 3);
    return [{ id: 'st-line', label: 'Supertrend', kind: 'line', color: '#22C55E', lineWidth: 2, values: st.line }];
  }),
  makeOverlay('psar', 'Parabolic SAR', 'PSAR', 'Trend & Kanal', { step: 0.02, max: 0.2 }, 'İvmeli iz süren stop noktaları', (bars, p) => [
    { id: 'psar-line', label: 'PSAR', kind: 'line', color: '#FBBF24', lineWidth: 2, values: psar(bars, p.step ?? 0.02, p.max ?? 0.2) },
  ]),
  makeOverlay('ichimoku', 'Ichimoku Bulutu', 'ICHI', 'Trend & Kanal', {}, 'Tenkan, Kijun, Senkou Span A/B', (bars) => {
    const ich = ichimoku(bars);
    return [
      { id: 'ichi-t', label: 'Tenkan', kind: 'line', color: '#38BDF8', lineWidth: 1, values: ich.tenkan },
      { id: 'ichi-k', label: 'Kijun', kind: 'line', color: '#EF4444', lineWidth: 2, values: ich.kijun },
      { id: 'ichi-a', label: 'Senkou A', kind: 'line', color: '#10B981', lineWidth: 1, values: ich.senkouA },
      { id: 'ichi-b', label: 'Senkou B', kind: 'line', color: '#F59E0B', lineWidth: 1, values: ich.senkouB },
    ];
  }),
  makeOverlay('alligator', 'Williams Alligator', 'GATOR', 'Trend & Kanal', {}, 'Çene(13), Diş(8), Dudak(5) smoothed çizgileri', (bars) => {
    const hl2 = extractSource(bars, 'hl2');
    return [
      { id: 'jaw', label: 'Jaw(13)', kind: 'line', color: '#3B82F6', lineWidth: 2, values: rma(hl2, 13) },
      { id: 'teeth', label: 'Teeth(8)', kind: 'line', color: '#EF4444', lineWidth: 1, values: rma(hl2, 8) },
      { id: 'lips', label: 'Lips(5)', kind: 'line', color: '#22C55E', lineWidth: 1, values: rma(hl2, 5) },
    ];
  }),
  makeOverlay('envelope-20', 'Hareketli Ortalama Zarfı (%1)', 'ENV', 'Trend & Kanal', { period: 20, pct: 1 }, 'SMA etrafında yüzde tabanlı zarf bandı', (bars, p) => {
    const m = sma(extractSource(bars, 'close'), p.period ?? 20);
    const f = (p.pct ?? 1) / 100;
    return [
      { id: 'env-u', label: 'Zarf Üst', kind: 'line', color: '#38BDF8', lineWidth: 1, values: m.map((v) => (v !== null ? v * (1 + f) : null)) },
      { id: 'env-l', label: 'Zarf Alt', kind: 'line', color: '#38BDF8', lineWidth: 1, values: m.map((v) => (v !== null ? v * (1 - f) : null)) },
    ];
  }),
  makeOverlay('chandelier', 'Chandelier Exit', 'CHAND', 'Trend & Kanal', { period: 22, mult: 3 }, 'ATR tabanlı çıkış kanalı', (bars, p) => {
    const per = p.period ?? 22;
    const mult = p.mult ?? 3;
    const hh = highest(bars.map((b) => b.high), per);
    const ll = lowest(bars.map((b) => b.low), per);
    const a = atr(bars, per);
    return [
      { id: 'ch-long', label: 'Long Stop', kind: 'line', color: '#22C55E', lineWidth: 1, values: hh.map((h, i) => (h !== null && a[i] !== null ? h - mult * (a[i] as number) : null)) },
      { id: 'ch-short', label: 'Short Stop', kind: 'line', color: '#EF4444', lineWidth: 1, values: ll.map((l, i) => (l !== null && a[i] !== null ? l + mult * (a[i] as number) : null)) },
    ];
  }),
  makeOverlay('pivot-hl', 'Klasik Pivot Noktası (R1/P/S1)', 'PIVOT', 'Trend & Kanal', {}, 'Önceki bar hlc3 tabanlı destek/direnç', (bars) => {
    const p = bars.map((_, i) => {
      const ref = bars[Math.max(0, i - 1)];
      return (ref.high + ref.low + ref.close) / 3;
    });
    const r1 = bars.map((_, i) => 2 * p[i] - bars[Math.max(0, i - 1)].low);
    const s1 = bars.map((_, i) => 2 * p[i] - bars[Math.max(0, i - 1)].high);
    return [
      { id: 'piv-r1', label: 'R1', kind: 'line', color: '#FB7185', lineWidth: 1, values: r1 },
      { id: 'piv-p', label: 'Pivot', kind: 'line', color: '#FACC15', lineWidth: 1, values: p },
      { id: 'piv-s1', label: 'S1', kind: 'line', color: '#4ADE80', lineWidth: 1, values: s1 },
    ];
  }),
  makeOverlay('linreg-channel', 'Doğrusal Regresyon Kanalı', 'LRC', 'Trend & Kanal', { period: 25, mult: 2 }, 'Regresyon hattı + 2x standart sapma', (bars, p) => {
    const per = p.period ?? 25;
    const mult = p.mult ?? 2;
    const c = extractSource(bars, 'close');
    const lr = linreg(c, per);
    const sd = stdev(c, per);
    return [
      { id: 'lrc-u', label: 'LRC Üst', kind: 'line', color: '#F472B6', lineWidth: 1, values: lr.map((v, i) => (v !== null && sd[i] !== null ? v + mult * (sd[i] as number) : null)) },
      { id: 'lrc-m', label: 'LRC Orta', kind: 'line', color: '#E879F9', lineWidth: 1, values: lr },
      { id: 'lrc-l', label: 'LRC Alt', kind: 'line', color: '#F472B6', lineWidth: 1, values: lr.map((v, i) => (v !== null && sd[i] !== null ? v - mult * (sd[i] as number) : null)) },
    ];
  }),
  makeOverlay('price-channel-50', '50 Bar Fiyat Kanalı', 'PC50', 'Trend & Kanal', { period: 50 }, 'Orta vade kırılım kanalı', (bars, p) => {
    const per = p.period ?? 50;
    return [
      { id: 'pc-h', label: 'Tepe(50)', kind: 'line', color: '#60A5FA', lineWidth: 1, values: highest(bars.map((b) => b.high), per) },
      { id: 'pc-l', label: 'Dip(50)', kind: 'line', color: '#F87171', lineWidth: 1, values: lowest(bars.map((b) => b.low), per) },
    ];
  }),
  makeOverlay('heikin-trend', 'Heikin Ashi Yumuşatılmış Trend', 'HA-MA', 'Trend & Kanal', { period: 14 }, 'OHLC4 tabanlı EMA trend hattı', (bars, p) => [
    { id: 'ha-tr', label: 'HA Trend', kind: 'line', color: '#34D399', lineWidth: 2, values: ema(extractSource(bars, 'ohlc4'), p.period ?? 14) },
  ]),
  makeOverlay('median-line', 'Medyan Fiyat Hattı (HL2 EMA)', 'HL2', 'Trend & Kanal', { period: 21 }, 'Mum orta noktası trendi', (bars, p) => [
    { id: 'hl2-tr', label: 'HL2 EMA', kind: 'line', color: '#38BDF8', lineWidth: 2, values: ema(extractSource(bars, 'hl2'), p.period ?? 21) },
  ]),
  makeOverlay('typical-trend', 'Tipik Fiyat Hattı (HLC3 SMA)', 'HLC3', 'Trend & Kanal', { period: 20 }, 'HLC3 ortalaması', (bars, p) => [
    { id: 'hlc3-tr', label: 'HLC3', kind: 'line', color: '#FBBF24', lineWidth: 2, values: sma(extractSource(bars, 'hlc3'), p.period ?? 20) },
  ]),
  makeOverlay('fractal-band', '5-Bar Fraktal Bantları', 'FRAC', 'Trend & Kanal', {}, 'Kısa vadeli tepe ve dip fraktalları', (bars) => [
    { id: 'fr-h', label: 'Fraktal Tepe', kind: 'line', color: '#22D3EE', lineWidth: 1, values: highest(bars.map((b) => b.high), 5) },
    { id: 'fr-l', label: 'Fraktal Dip', kind: 'line', color: '#FB7185', lineWidth: 1, values: lowest(bars.map((b) => b.low), 5) },
  ]),
  makeOverlay('atr-trailing', 'ATR İz Süren Stop (2x)', 'ATRS', 'Trend & Kanal', { period: 14, mult: 2 }, 'Kapanış eksi 2x ATR iz süren çizgi', (bars, p) => {
    const a = atr(bars, p.period ?? 14);
    const mult = p.mult ?? 2;
    return [
      { id: 'atrs', label: 'ATR Stop', kind: 'line', color: '#F59E0B', lineWidth: 2, values: bars.map((b, i) => (a[i] !== null ? b.close - mult * (a[i] as number) : null)) },
    ];
  }),
  makeOscillator('adx-14', 'ADX / DMI Yön Endeksi', 'ADX', 'Trend & Kanal', { period: 14 }, 'Trend gücü (ADX) ve +DI / -DI çizgileri', (bars, p) => {
    const res = dmi(bars, p.period ?? 14);
    return [
      { id: 'adx', label: 'ADX', kind: 'line', color: '#FBBF24', lineWidth: 2, values: res.adx },
      { id: 'pdi', label: '+DI', kind: 'line', color: '#22C55E', lineWidth: 1, values: res.plusDi },
      { id: 'mdi', label: '-DI', kind: 'line', color: '#EF4444', lineWidth: 1, values: res.minusDi },
    ];
  }),
  makeOscillator('aroon-14', 'Aroon Osilatörü', 'AROON', 'Trend & Kanal', { period: 14 }, 'Tepe/dip zamanlaması ile trend yönü', (bars, p) => {
    const per = p.period ?? 14;
    const osc = bars.map((_, i) => {
      if (i < per) return null;
      let maxIdx = 0;
      let minIdx = 0;
      for (let j = 1; j <= per; j++) {
        if (bars[i - per + j].high >= bars[i - per + maxIdx].high) maxIdx = j;
        if (bars[i - per + j].low <= bars[i - per + minIdx].low) minIdx = j;
      }
      return ((maxIdx - minIdx) / per) * 100;
    });
    return [{ id: 'aroon-osc', label: 'Aroon Osc', kind: 'line', color: '#38BDF8', lineWidth: 2, values: osc }];
  }),
  makeOscillator('vortex-14', 'Vortex Göstergesi (VI+/VI-)', 'VTX', 'Trend & Kanal', { period: 14 }, 'Pozitif/negatif trend girdap kesişimleri', (bars, p) => {
    const per = p.period ?? 14;
    const trS = trueRange(bars);
    const vip: SeriesValues = new Array(bars.length).fill(null);
    const vim: SeriesValues = new Array(bars.length).fill(null);
    for (let i = per; i < bars.length; i++) {
      let sP = 0;
      let sM = 0;
      let sTr = 0;
      for (let j = i - per + 1; j <= i; j++) {
        sP += Math.abs(bars[j].high - bars[j - 1].low);
        sM += Math.abs(bars[j].low - bars[j - 1].high);
        sTr += trS[j] ?? 0;
      }
      if (sTr > 0) {
        vip[i] = sP / sTr;
        vim[i] = sM / sTr;
      }
    }
    return [
      { id: 'vi-p', label: 'VI+', kind: 'line', color: '#22C55E', lineWidth: 2, values: vip },
      { id: 'vi-m', label: 'VI-', kind: 'line', color: '#EF4444', lineWidth: 2, values: vim },
    ];
  }),
  makeOscillator('mass-index', 'Mass Index (Trend Dönüşü)', 'MASS', 'Trend & Kanal', { period: 25 }, 'Yüksek-düşük yayılım genişlemesi', (bars, p) => {
    const spread = bars.map((b) => b.high - b.low);
    const e1 = ema(spread, 9);
    const e2 = ema(e1, 9);
    const ratio = e1.map((v, i) => (v !== null && e2[i] ? v / (e2[i] as number) : null));
    const per = p.period ?? 25;
    const sum = ratio.map((_, i) => {
      if (i < per) return null;
      let acc = 0;
      for (let j = i - per + 1; j <= i; j++) {
        acc += ratio[j] ?? 0;
      }
      return acc;
    });
    return [{ id: 'mass', label: 'Mass Index', kind: 'line', color: '#A855F7', lineWidth: 2, values: sum }];
  }),
  makeOscillator('squeeze-mom', 'TTM Squeeze Momentum', 'SQZ', 'Trend & Kanal', { period: 20 }, 'Bollinger / Keltner sıkışma histogramı', (bars, p) => {
    const per = p.period ?? 20;
    const c = extractSource(bars, 'close');
    const hh = highest(bars.map((b) => b.high), per);
    const ll = lowest(bars.map((b) => b.low), per);
    const sm = sma(c, per);
    const mid = hh.map((h, i) => (h !== null && ll[i] !== null && sm[i] !== null ? ((h + (ll[i] as number)) / 2 + (sm[i] as number)) / 2 : null));
    const val = linreg(c.map((v, i) => (mid[i] !== null ? v - (mid[i] as number) : null)), per);
    return [{ id: 'sqz-h', label: 'Squeeze Mom', kind: 'histogram', color: '#22D3EE', values: val }];
  }),
  makeOscillator('linreg-slope', 'Regresyon Eğimi (Slope)', 'SLOPE', 'Trend & Kanal', { period: 20 }, 'Trend eğim açısının yüzdesel değişimi', (bars, p) => {
    const lr = linreg(extractSource(bars, 'close'), p.period ?? 20);
    const slope = lr.map((v, i) => (i > 0 && v !== null && lr[i - 1] ? ((v - (lr[i - 1] as number)) / (lr[i - 1] as number)) * 1000 : null));
    return [{ id: 'slope-v', label: 'Reg Slope', kind: 'histogram', color: '#38BDF8', values: slope }];
  }),
  makeOscillator('elder-impulse', 'Elder Impulse Sinyal Skoru', 'IMP', 'Trend & Kanal', { period: 13 }, 'EMA eğimi ve MACD histogram yön bileşimi', (bars, p) => {
    const c = extractSource(bars, 'close');
    const e = ema(c, p.period ?? 13);
    const m = macd(c, 12, 26, 9).hist;
    const sig = bars.map((_, i) => {
      if (i === 0 || e[i] === null || e[i - 1] === null || m[i] === null || m[i - 1] === null) return 0;
      const eUp = (e[i] as number) > (e[i - 1] as number);
      const mUp = (m[i] as number) > (m[i - 1] as number);
      if (eUp && mUp) return 1;
      if (!eUp && !mUp) return -1;
      return 0;
    });
    return [{ id: 'imp-v', label: 'Impulse', kind: 'histogram', color: '#22C55E', values: sig }];
  }),

  // === 3. MOMENTUM & OSİLATÖR (30) ===
  makeOscillator('rsi-14', 'Göreceli Güç Endeksi (RSI 14)', 'RSI', 'Momentum & Osilatör', { period: 14 }, 'Standart aşırı alım/satım momentum göstergesi', (bars, p) => [
    { id: 'rsi-main', label: `RSI(${p.period ?? 14})`, kind: 'line', color: '#38BDF8', lineWidth: 2, values: rsi(extractSource(bars, 'close'), p.period ?? 14) },
  ]),
  makeOscillator('rsi-7', 'Hızlı RSI (7)', 'RSI7', 'Momentum & Osilatör', { period: 7 }, 'Kısa vadeli keskin momentum RSI', (bars, p) => [
    { id: 'rsi-7-main', label: `RSI(${p.period ?? 7})`, kind: 'line', color: '#F472B6', lineWidth: 2, values: rsi(extractSource(bars, 'close'), p.period ?? 7) },
  ]),
  makeOscillator('macd-std', 'MACD (12, 26, 9)', 'MACD', 'Momentum & Osilatör', { fast: 12, slow: 26, signal: 9 }, 'Trend takip momentum osilatörü ve histogram', (bars, p) => {
    const m = macd(extractSource(bars, 'close'), p.fast ?? 12, p.slow ?? 26, p.signal ?? 9);
    return [
      { id: 'macd-h', label: 'Hist', kind: 'histogram', color: '#22D3EE', values: m.hist },
      { id: 'macd-l', label: 'MACD', kind: 'line', color: '#3B82F6', lineWidth: 2, values: m.macd },
      { id: 'macd-s', label: 'Sinyal', kind: 'line', color: '#F59E0B', lineWidth: 1, values: m.signal },
    ];
  }),
  makeOscillator('stoch-14', 'Stokastik Osilatör (%K/%D)', 'STOCH', 'Momentum & Osilatör', { k: 14, d: 3, smooth: 3 }, 'Aralık içi kapanış konum osilatörü', (bars, p) => {
    const s = stochastic(bars, p.k ?? 14, p.d ?? 3, p.smooth ?? 3);
    return [
      { id: 'stoch-k', label: '%K', kind: 'line', color: '#38BDF8', lineWidth: 2, values: s.k },
      { id: 'stoch-d', label: '%D', kind: 'line', color: '#F59E0B', lineWidth: 1, values: s.d },
    ];
  }),
  makeOscillator('stoch-rsi', 'Stokastik RSI', 'SRSI', 'Momentum & Osilatör', { period: 14 }, 'RSI değerlerinin stokastik normalize hali', (bars, p) => {
    const r = rsi(extractSource(bars, 'close'), p.period ?? 14);
    const hh = highest(r, p.period ?? 14);
    const ll = lowest(r, p.period ?? 14);
    const k = r.map((v, i) => (v !== null && hh[i] !== null && ll[i] !== null && hh[i] !== ll[i] ? ((v - (ll[i] as number)) / ((hh[i] as number) - (ll[i] as number))) * 100 : null));
    return [
      { id: 'srsi-k', label: 'StochRSI K', kind: 'line', color: '#22D3EE', lineWidth: 2, values: sma(k, 3) },
      { id: 'srsi-d', label: 'StochRSI D', kind: 'line', color: '#FB7185', lineWidth: 1, values: sma(sma(k, 3), 3) },
    ];
  }),
  makeOscillator('cci-20', 'Emtia Kanal Endeksi (CCI)', 'CCI', 'Momentum & Osilatör', { period: 20 }, 'İstatistiksel sapma osilatörü (+/-100)', (bars, p) => [
    { id: 'cci-v', label: `CCI(${p.period ?? 20})`, kind: 'line', color: '#A855F7', lineWidth: 2, values: cci(bars, p.period ?? 20) },
  ]),
  makeOscillator('wpr-14', 'Williams %R', 'W%R', 'Momentum & Osilatör', { period: 14 }, '-100 ile 0 arası momentum göstergesi', (bars, p) => [
    { id: 'wpr-v', label: '%R', kind: 'line', color: '#EC4899', lineWidth: 2, values: wpr(bars, p.period ?? 14) },
  ]),
  makeOscillator('roc-12', 'Değişim Oranı (ROC)', 'ROC', 'Momentum & Osilatör', { period: 12 }, 'Yüzdesel fiyat hız göstergesi', (bars, p) => [
    { id: 'roc-v', label: 'ROC', kind: 'line', color: '#10B981', lineWidth: 2, values: roc(extractSource(bars, 'close'), p.period ?? 12) },
  ]),
  makeOscillator('mom-10', 'Momentum (MOM)', 'MOM', 'Momentum & Osilatör', { period: 10 }, 'N bar önceki fiyattan fark', (bars, p) => {
    const per = p.period ?? 10;
    return [{ id: 'mom-v', label: 'MOM', kind: 'line', color: '#38BDF8', lineWidth: 2, values: bars.map((b, i) => (i >= per ? b.close - bars[i - per].close : null)) }];
  }),
  makeOscillator('ppo-std', 'Yüzde Fiyat Osilatörü (PPO)', 'PPO', 'Momentum & Osilatör', { fast: 12, slow: 26 }, 'Yüzdesel normalize MACD', (bars, p) => {
    const c = extractSource(bars, 'close');
    const f = ema(c, p.fast ?? 12);
    const s = ema(c, p.slow ?? 26);
    const ppoLine = f.map((v, i) => (v !== null && s[i] ? ((v - (s[i] as number)) / (s[i] as number)) * 100 : null));
    return [
      { id: 'ppo-l', label: 'PPO', kind: 'line', color: '#06B6D4', lineWidth: 2, values: ppoLine },
      { id: 'ppo-s', label: 'Signal', kind: 'line', color: '#F59E0B', lineWidth: 1, values: ema(ppoLine, 9) },
    ];
  }),
  makeOscillator('cmo-14', 'Chande Momentum Osilatörü (CMO)', 'CMO', 'Momentum & Osilatör', { period: 14 }, '-100/+100 saf momentum ölçümü', (bars, p) => {
    const per = p.period ?? 14;
    const out: SeriesValues = new Array(bars.length).fill(null);
    for (let i = per; i < bars.length; i++) {
      let su = 0;
      let sd = 0;
      for (let j = i - per + 1; j <= i; j++) {
        const d = bars[j].close - bars[j - 1].close;
        if (d > 0) su += d;
        else sd -= d;
      }
      out[i] = su + sd > 0 ? ((su - sd) / (su + sd)) * 100 : 0;
    }
    return [{ id: 'cmo-v', label: 'CMO', kind: 'line', color: '#818CF8', lineWidth: 2, values: out }];
  }),
  makeOscillator('trix-15', 'TRIX (Üçlü Üssel Değişim)', 'TRIX', 'Momentum & Osilatör', { period: 15 }, 'Gürültüden arındırılmış momentum', (bars, p) => {
    const per = p.period ?? 15;
    const e3 = ema(ema(ema(extractSource(bars, 'close'), per), per), per);
    const out = e3.map((v, i) => (i > 0 && v !== null && e3[i - 1] ? ((v - (e3[i - 1] as number)) / (e3[i - 1] as number)) * 1000 : null));
    return [{ id: 'trix-v', label: 'TRIX', kind: 'line', color: '#2DD4BF', lineWidth: 2, values: out }];
  }),
  makeOscillator('awesome', 'Awesome Oscillator (AO)', 'AO', 'Momentum & Osilatör', {}, 'HL2 5/34 SMA fark histogramı', (bars) => {
    const hl2 = extractSource(bars, 'hl2');
    return [{ id: 'ao-v', label: 'AO', kind: 'histogram', color: '#22C55E', values: zeroLineAwareDiff(sma(hl2, 5), sma(hl2, 34)) }];
  }),
  makeOscillator('ac-osc', 'Accelerator Oscillator (AC)', 'AC', 'Momentum & Osilatör', {}, 'AO ile 5 SMA(AO) ivme farkı', (bars) => {
    const hl2 = extractSource(bars, 'hl2');
    const ao = zeroLineAwareDiff(sma(hl2, 5), sma(hl2, 34));
    return [{ id: 'ac-v', label: 'AC', kind: 'histogram', color: '#38BDF8', values: zeroLineAwareDiff(ao, sma(ao, 5)) }];
  }),
  makeOscillator('dpo-20', 'Detrended Price Oscillator (DPO)', 'DPO', 'Momentum & Osilatör', { period: 20 }, 'Trendden arındırılmış döngü osilatörü', (bars, p) => {
    const per = p.period ?? 20;
    const c = extractSource(bars, 'close');
    const sm = sma(c, per);
    return [{ id: 'dpo-v', label: 'DPO', kind: 'line', color: '#FB923C', lineWidth: 2, values: zeroLineAwareDiff(c, sm) }];
  }),
  makeOscillator('bop', 'Balance of Power (BOP)', 'BOP', 'Momentum & Osilatör', { period: 14 }, 'Alıcı/satıcı kapanış gücü dengesi', (bars, p) => {
    const raw = bars.map((b) => (b.high !== b.low ? (b.close - b.open) / (b.high - b.low) : 0));
    return [{ id: 'bop-v', label: 'BOP', kind: 'histogram', color: '#A855F7', values: sma(raw, p.period ?? 14) }];
  }),
  makeOscillator('tsi', 'True Strength Index (TSI)', 'TSI', 'Momentum & Osilatör', {}, 'Çift düzleştirilmiş momentum indeksi', (bars) => {
    const diff = bars.map((b, i) => (i > 0 ? b.close - bars[i - 1].close : null));
    const absDiff = diff.map((v) => (v !== null ? Math.abs(v) : null));
    const num = ema(ema(diff, 25), 13);
    const den = ema(ema(absDiff, 25), 13);
    return [{ id: 'tsi-v', label: 'TSI', kind: 'line', color: '#38BDF8', lineWidth: 2, values: num.map((v, i) => (v !== null && den[i] ? (100 * v) / (den[i] as number) : null)) }];
  }),
  makeOscillator('ultimate', 'Ultimate Oscillator', 'UO', 'Momentum & Osilatör', {}, 'Üç farklı periyotlu alım baskısı osilatörü', (bars) => {
    const bp = bars.map((b, i) => (i > 0 ? b.close - Math.min(b.low, bars[i - 1].close) : null));
    const tr = trueRange(bars);
    const avgRatio = (per: number) => {
      const sBp = sma(bp, per);
      const sTr = sma(tr, per);
      return sBp.map((v, i) => (v !== null && sTr[i] ? v / (sTr[i] as number) : null));
    };
    const r7 = avgRatio(7);
    const r14 = avgRatio(14);
    const r28 = avgRatio(28);
    const uo = r28.map((v, i) => (v !== null && r7[i] !== null && r14[i] !== null ? (100 * (4 * (r7[i] as number) + 2 * (r14[i] as number) + v)) / 7 : null));
    return [{ id: 'uo-v', label: 'UO', kind: 'line', color: '#FACC15', lineWidth: 2, values: uo }];
  }),
  makeOscillator('fisher', 'Fisher Transform', 'FISH', 'Momentum & Osilatör', { period: 10 }, 'Gauss dönüşümü ile keskin tepe/dip sinyali', (bars, p) => {
    const per = p.period ?? 10;
    const hl2 = extractSource(bars, 'hl2');
    const hh = highest(hl2, per);
    const ll = lowest(hl2, per);
    const fish: SeriesValues = new Array(bars.length).fill(null);
    let val = 0;
    let prevFish = 0;
    for (let i = per - 1; i < bars.length; i++) {
      const h = hh[i];
      const l = ll[i];
      if (h === null || l === null || h === l) continue;
      const norm = 2 * ((hl2[i] - l) / (h - l) - 0.5);
      val = Math.max(-0.999, Math.min(0.999, 0.33 * norm + 0.67 * val));
      const f = 0.5 * Math.log((1 + val) / (1 - val)) + 0.5 * prevFish;
      fish[i] = f;
      prevFish = f;
    }
    return [{ id: 'fish-v', label: 'Fisher', kind: 'line', color: '#22D3EE', lineWidth: 2, values: fish }];
  }),
  makeOscillator('rvi', 'Relative Vigor Index (RVI)', 'RVI', 'Momentum & Osilatör', { period: 10 }, 'Kapanış-açılış enerjisi / mum aralığı', (bars, p) => {
    const ratio = bars.map((b) => (b.high !== b.low ? (b.close - b.open) / (b.high - b.low) : 0));
    const rviL = sma(ratio, p.period ?? 10);
    return [
      { id: 'rvi-l', label: 'RVI', kind: 'line', color: '#22C55E', lineWidth: 2, values: rviL },
      { id: 'rvi-s', label: 'Signal', kind: 'line', color: '#EF4444', lineWidth: 1, values: sma(rviL, 4) },
    ];
  }),
  makeOscillator('elder-ray', 'Elder Ray (Bull / Bear Power)', 'ERAY', 'Momentum & Osilatör', { period: 13 }, 'Boğa ve ayı güç histogramı', (bars, p) => {
    const e = ema(extractSource(bars, 'close'), p.period ?? 13);
    return [
      { id: 'bull-p', label: 'Bull Power', kind: 'line', color: '#22C55E', lineWidth: 2, values: bars.map((b, i) => (e[i] !== null ? b.high - (e[i] as number) : null)) },
      { id: 'bear-p', label: 'Bear Power', kind: 'line', color: '#EF4444', lineWidth: 2, values: bars.map((b, i) => (e[i] !== null ? b.low - (e[i] as number) : null)) },
    ];
  }),
  makeOscillator('coppock', 'Coppock Curve', 'COPP', 'Momentum & Osilatör', {}, 'Uzun vadeli dip dönüş momentum eğrisi', (bars) => {
    const c = extractSource(bars, 'close');
    const r14 = roc(c, 14);
    const r11 = roc(c, 11);
    const sum = r14.map((v, i) => (v !== null && r11[i] !== null ? v + (r11[i] as number) : null));
    return [{ id: 'copp-v', label: 'Coppock', kind: 'histogram', color: '#38BDF8', values: wma(sum, 10) }];
  }),
  makeOscillator('qstick', 'QStick (Chande Mum Momentum)', 'QSTK', 'Momentum & Osilatör', { period: 14 }, 'Kapanış eksi açılış ortalaması', (bars, p) => [
    { id: 'qstk-v', label: 'QStick', kind: 'histogram', color: '#F472B6', values: sma(bars.map((b) => b.close - b.open), p.period ?? 14) },
  ]),
  makeOscillator('kst', 'Know Sure Thing (KST)', 'KST', 'Momentum & Osilatör', {}, 'Çoklu ROC ağırlıklı trend momentumu', (bars) => {
    const c = extractSource(bars, 'close');
    const r1 = sma(roc(c, 10), 10);
    const r2 = sma(roc(c, 15), 10);
    const r3 = sma(roc(c, 20), 10);
    const r4 = sma(roc(c, 30), 15);
    const kstLine = r4.map((v, i) => (v !== null && r1[i] !== null && r2[i] !== null && r3[i] !== null ? (r1[i] as number) + 2 * (r2[i] as number) + 3 * (r3[i] as number) + 4 * v : null));
    return [
      { id: 'kst-l', label: 'KST', kind: 'line', color: '#22C55E', lineWidth: 2, values: kstLine },
      { id: 'kst-s', label: 'Sinyal', kind: 'line', color: '#EF4444', lineWidth: 1, values: sma(kstLine, 9) },
    ];
  }),
  makeOscillator('stc', 'Schaff Trend Cycle (STC)', 'STC', 'Momentum & Osilatör', {}, 'MACD tabanlı çift stokastik döngü', (bars) => {
    const m = macd(extractSource(bars, 'close'), 23, 50, 10).macd;
    const hh = highest(m, 10);
    const ll = lowest(m, 10);
    const k = m.map((v, i) => (v !== null && hh[i] !== null && ll[i] !== null && hh[i] !== ll[i] ? ((v - (ll[i] as number)) / ((hh[i] as number) - (ll[i] as number))) * 100 : null));
    return [{ id: 'stc-v', label: 'STC', kind: 'line', color: '#C084FC', lineWidth: 2, values: ema(k, 3) }];
  }),
  makeOscillator('rsi-ma-cross', 'RSI & Hareketli Ortalaması', 'RSI-MA', 'Momentum & Osilatör', { period: 14 }, 'RSI + 9 periyotlu sinyal hattı', (bars, p) => {
    const r = rsi(extractSource(bars, 'close'), p.period ?? 14);
    return [
      { id: 'rsima-r', label: 'RSI', kind: 'line', color: '#38BDF8', lineWidth: 2, values: r },
      { id: 'rsima-m', label: 'RSI MA', kind: 'line', color: '#FACC15', lineWidth: 1, values: sma(r, 9) },
    ];
  }),
  makeOscillator('connors-rsi', 'Connors RSI (CRSI)', 'CRSI', 'Momentum & Osilatör', {}, 'RSI + ROC Rank bileşimi', (bars) => {
    const c = extractSource(bars, 'close');
    const r3 = rsi(c, 3);
    const roc1 = roc(c, 1);
    const r2 = rsi(roc1, 2);
    return [{ id: 'crsi-v', label: 'CRSI', kind: 'line', color: '#EC4899', lineWidth: 2, values: r3.map((v, i) => (v !== null && r2[i] !== null ? (v + (r2[i] as number)) / 2 : null)) }];
  }),
  makeOscillator('rsi-fast-slow', 'Çift RSI Spread (7 vs 21)', 'RSI-D', 'Momentum & Osilatör', {}, 'Hızlı RSI eksi yavaş RSI momentumu', (bars) => {
    const c = extractSource(bars, 'close');
    return [{ id: 'rsid', label: 'RSI7-21', kind: 'histogram', color: '#34D399', values: zeroLineAwareDiff(rsi(c, 7), rsi(c, 21)) }];
  }),
  makeOscillator('cfo', 'Chande Forecast Oscillator', 'CFO', 'Momentum & Osilatör', { period: 14 }, 'Regresyon öngörüsü ile kapanış farkı %', (bars, p) => {
    const c = extractSource(bars, 'close');
    const lr = linreg(c, p.period ?? 14);
    return [{ id: 'cfo-v', label: 'CFO', kind: 'line', color: '#60A5FA', lineWidth: 2, values: c.map((v, i) => (lr[i] !== null && v !== 0 ? ((v - (lr[i] as number)) / v) * 100 : null)) }];
  }),
  makeOscillator('price-osc', 'Fiyat Osilatörü (EMA10 vs EMA30)', 'PO', 'Momentum & Osilatör', {}, 'Kısa ve orta EMA yüzdesel farkı', (bars) => {
    const c = extractSource(bars, 'close');
    const e10 = ema(c, 10);
    const e30 = ema(c, 30);
    return [{ id: 'po-v', label: 'PO%', kind: 'histogram', color: '#38BDF8', values: e10.map((v, i) => (v !== null && e30[i] ? ((v - (e30[i] as number)) / (e30[i] as number)) * 100 : null)) }];
  }),

  // === 4. VOLATİLİTE & İSTATİSTİK (14) ===
  makeOscillator('atr-14', 'Average True Range (ATR 14)', 'ATR', 'Volatilite & İstatistik', { period: 14 }, 'Ortalama gerçek mum volatilitesi', (bars, p) => [
    { id: 'atr-v', label: `ATR(${p.period ?? 14})`, kind: 'line', color: '#F59E0B', lineWidth: 2, values: atr(bars, p.period ?? 14) },
  ]),
  makeOscillator('natr-14', 'Normalize ATR (NATR %)', 'NATR', 'Volatilite & İstatistik', { period: 14 }, 'Fiyata oranlı yüzdesel ATR', (bars, p) => {
    const a = atr(bars, p.period ?? 14);
    return [{ id: 'natr-v', label: 'NATR%', kind: 'line', color: '#FB923C', lineWidth: 2, values: bars.map((b, i) => (a[i] !== null && b.close > 0 ? ((a[i] as number) / b.close) * 100 : null)) }];
  }),
  makeOscillator('tr-raw', 'True Range (TR)', 'TR', 'Volatilite & İstatistik', {}, 'Tek barlık gerçek aralık genliği', (bars) => [
    { id: 'tr-v', label: 'TR', kind: 'histogram', color: '#FBBF24', values: trueRange(bars) },
  ]),
  makeOscillator('stdev-20', 'Standart Sapma (20)', 'STD', 'Volatilite & İstatistik', { period: 20 }, 'Fiyat dağılım standart sapması', (bars, p) => [
    { id: 'std-v', label: 'StdDev', kind: 'line', color: '#C084FC', lineWidth: 2, values: stdev(extractSource(bars, 'close'), p.period ?? 20) },
  ]),
  makeOscillator('bb-width', 'Bollinger Bant Genişliği (BBW %)', 'BBW', 'Volatilite & İstatistik', { period: 20 }, 'Sıkışma ve patlama öncesi bant genişliği', (bars, p) => {
    const b = bollinger(extractSource(bars, 'close'), p.period ?? 20, 2);
    return [{ id: 'bbw-v', label: 'BBW%', kind: 'line', color: '#22D3EE', lineWidth: 2, values: b.upper.map((u, i) => (u !== null && b.lower[i] !== null && b.basis[i] ? ((u - (b.lower[i] as number)) / (b.basis[i] as number)) * 100 : null)) }];
  }),
  makeOscillator('bb-pctb', 'Bollinger %B Konumu', '%B', 'Volatilite & İstatistik', { period: 20 }, 'Fiyatın alt/üst bant içindeki yüzdesel yeri', (bars, p) => {
    const b = bollinger(extractSource(bars, 'close'), p.period ?? 20, 2);
    return [{ id: 'pctb-v', label: '%B', kind: 'line', color: '#38BDF8', lineWidth: 2, values: bars.map((bar, i) => (b.upper[i] !== null && b.lower[i] !== null && b.upper[i] !== b.lower[i] ? (bar.close - (b.lower[i] as number)) / ((b.upper[i] as number) - (b.lower[i] as number)) : null)) }];
  }),
  makeOscillator('zscore-20', 'Fiyat Z-Score (20)', 'ZSCR', 'Volatilite & İstatistik', { period: 20 }, 'Ortalamadan kaç standart sapma uzakta', (bars, p) => {
    const per = p.period ?? 20;
    const c = extractSource(bars, 'close');
    const m = sma(c, per);
    const sd = stdev(c, per);
    return [{ id: 'z-v', label: 'Z-Score', kind: 'line', color: '#EC4899', lineWidth: 2, values: c.map((v, i) => (m[i] !== null && sd[i] ? (v - (m[i] as number)) / (sd[i] as number) : null)) }];
  }),
  makeOscillator('hist-vol', 'Tarihsel Volatilite (HV %)', 'HV', 'Volatilite & İstatistik', { period: 20 }, 'Yıllıklandırılmış log getiri volatilitesi', (bars, p) => {
    const ret = bars.map((b, i) => (i > 0 && bars[i - 1].close > 0 ? Math.log(b.close / bars[i - 1].close) : null));
    const sd = stdev(ret, p.period ?? 20);
    return [{ id: 'hv-v', label: 'HV%', kind: 'line', color: '#F43F5E', lineWidth: 2, values: sd.map((v) => (v !== null ? v * Math.sqrt(252) * 100 : null)) }];
  }),
  makeOscillator('ulcer-index', 'Ulcer Risk Endeksi', 'UI', 'Volatilite & İstatistik', { period: 14 }, 'Tepe noktasından düşüş derinliği ve süresi', (bars, p) => {
    const per = p.period ?? 14;
    const hh = highest(extractSource(bars, 'close'), per);
    const sq = bars.map((b, i) => (hh[i] ? Math.pow(((b.close - (hh[i] as number)) / (hh[i] as number)) * 100, 2) : null));
    return [{ id: 'ui-v', label: 'Ulcer', kind: 'line', color: '#FB7185', lineWidth: 2, values: sma(sq, per).map((v) => (v !== null ? Math.sqrt(v) : null)) }];
  }),
  makeOscillator('chaikin-vol', 'Chaikin Volatilitesi', 'CHKV', 'Volatilite & İstatistik', { period: 10 }, 'High-Low EMA değişim oranı', (bars, p) => {
    const hl = bars.map((b) => b.high - b.low);
    const e = ema(hl, p.period ?? 10);
    return [{ id: 'chkv-v', label: 'Chaikin Vol', kind: 'line', color: '#A3E635', lineWidth: 2, values: roc(e, p.period ?? 10) }];
  }),
  makeOscillator('parkinson-vol', 'Parkinson Yüksek-Düşük Volatilitesi', 'PARK', 'Volatilite & İstatistik', { period: 14 }, 'Gün içi ekstrem aralık bazlı volatilite', (bars, p) => {
    const raw = bars.map((b) => (b.low > 0 ? Math.pow(Math.log(b.high / b.low), 2) / (4 * Math.LN2) : 0));
    return [{ id: 'park-v', label: 'Parkinson', kind: 'line', color: '#38BDF8', lineWidth: 2, values: sma(raw, p.period ?? 14).map((v) => (v !== null ? Math.sqrt(v) * 100 : null)) }];
  }),
  makeOscillator('wick-ratio', 'Fitil Baskı Oranı (%)', 'WICK', 'Volatilite & İstatistik', {}, 'Üst ve alt fitillerin toplam mum boyuna oranı', (bars) => [
    { id: 'wick-v', label: 'Wick%', kind: 'histogram', color: '#94A3B8', values: bars.map((b) => (b.high > b.low ? (1 - Math.abs(b.close - b.open) / (b.high - b.low)) * 100 : 0)) },
  ]),
  makeOscillator('body-pct', 'Mum Gövde Gücü (%)', 'BODY', 'Volatilite & İstatistik', {}, 'Yönlü gövde büyüklüğü yüzdesi', (bars) => [
    { id: 'body-v', label: 'Body%', kind: 'histogram', color: '#22C55E', values: bars.map((b) => (b.high > b.low ? ((b.close - b.open) / (b.high - b.low)) * 100 : 0)) },
  ]),
  makeOscillator('rolling-sharpe', 'Kayan Sharpe Oranı', 'SHRP', 'Volatilite & İstatistik', { period: 20 }, 'Getiri / risk verimlilik skoru', (bars, p) => {
    const ret = bars.map((b, i) => (i > 0 && bars[i - 1].close > 0 ? (b.close - bars[i - 1].close) / bars[i - 1].close : null));
    const m = sma(ret, p.period ?? 20);
    const s = stdev(ret, p.period ?? 20);
    return [{ id: 'shrp-v', label: 'Sharpe', kind: 'line', color: '#10B981', lineWidth: 2, values: m.map((v, i) => (v !== null && s[i] ? (v / (s[i] as number)) * Math.sqrt(252) : null)) }];
  }),

  // === 5. HACİM & ORDER FLOW (14) ===
  makeOscillator('volume-bars', 'İşlem Hacmi Histogramı', 'VOL', 'Hacim & Order Flow', {}, 'Bar bazlı ham hacim ve 20 bar ortalaması', (bars) => {
    const v = bars.map((b) => b.volume);
    return [
      { id: 'vol-h', label: 'Hacim', kind: 'histogram', color: '#38BDF8', values: v },
      { id: 'vol-ma', label: 'Hacim MA(20)', kind: 'line', color: '#FACC15', lineWidth: 1, values: sma(v, 20) },
    ];
  }),
  makeOverlay('vwap', 'VWAP (Hacim Ağırlıklı Ortalama Fiyat)', 'VWAP', 'Hacim & Order Flow', {}, 'Kurumsal adil değer referans hattı', (bars) => [
    { id: 'vwap-l', label: 'VWAP', kind: 'line', color: '#FACC15', lineWidth: 2, values: vwap(bars) },
  ]),
  makeOscillator('obv', 'On-Balance Volume (OBV)', 'OBV', 'Hacim & Order Flow', {}, 'Birikimli hacim akışı eğrisi', (bars) => [
    { id: 'obv-v', label: 'OBV', kind: 'line', color: '#22D3EE', lineWidth: 2, values: obv(bars) },
  ]),
  makeOscillator('mfi-14', 'Para Akışı Endeksi (MFI 14)', 'MFI', 'Hacim & Order Flow', { period: 14 }, 'Hacim ağırlıklı RSI (0-100)', (bars, p) => [
    { id: 'mfi-v', label: 'MFI', kind: 'line', color: '#22C55E', lineWidth: 2, values: mfi(bars, p.period ?? 14) },
  ]),
  makeOscillator('cmf-20', 'Chaikin Money Flow (CMF)', 'CMF', 'Hacim & Order Flow', { period: 20 }, 'Akümülasyon / dağıtım baskısı (-1 ile +1)', (bars, p) => {
    const per = p.period ?? 20;
    const mfv = bars.map((b) => {
      const mfm = b.high !== b.low ? (2 * b.close - b.low - b.high) / (b.high - b.low) : 0;
      return mfm * b.volume;
    });
    const out: SeriesValues = new Array(bars.length).fill(null);
    for (let i = per - 1; i < bars.length; i++) {
      let sMfv = 0;
      let sVol = 0;
      for (let j = i - per + 1; j <= i; j++) {
        sMfv += mfv[j];
        sVol += bars[j].volume;
      }
      out[i] = sVol > 0 ? sMfv / sVol : 0;
    }
    return [{ id: 'cmf-v', label: 'CMF', kind: 'histogram', color: '#10B981', values: out }];
  }),
  makeOscillator('cvd-flow', 'Cumulative Volume Delta (CVD)', 'CVD', 'Hacim & Order Flow', {}, 'Birikimli alıcı-satıcı emir akışı deltası', (bars) => {
    const flow = computeOrderFlow(bars);
    return [{ id: 'cvd-v', label: 'CVD', kind: 'line', color: '#38BDF8', lineWidth: 2, values: flow.cvd }];
  }),
  makeOscillator('bar-delta', 'Bar Hacim Deltası (Alış - Satış)', 'DELTA', 'Hacim & Order Flow', {}, 'Her mumdaki net alıcı/satıcı hacim farkı', (bars) => {
    const flow = computeOrderFlow(bars);
    return [{ id: 'delta-v', label: 'Delta', kind: 'histogram', color: '#22C55E', values: flow.barDeltas }];
  }),
  makeOscillator('ad-line', 'Accumulation / Distribution (A/D)', 'ADL', 'Hacim & Order Flow', {}, 'Birikimli para giriş çıkış hattı', (bars) => {
    const out: SeriesValues = [];
    let acc = 0;
    for (const b of bars) {
      const mfm = b.high !== b.low ? (2 * b.close - b.low - b.high) / (b.high - b.low) : 0;
      acc += mfm * b.volume;
      out.push(acc);
    }
    return [{ id: 'adl-v', label: 'A/D', kind: 'line', color: '#A855F7', lineWidth: 2, values: out }];
  }),
  makeOscillator('vol-osc', 'Hacim Osilatörü (14/28 %)', 'VOSC', 'Hacim & Order Flow', {}, 'Kısa ve uzun hacim ortalaması yüzdesel farkı', (bars) => {
    const v = bars.map((b) => b.volume);
    const e14 = ema(v, 14);
    const e28 = ema(v, 28);
    return [{ id: 'vosc-v', label: 'Vol Osc', kind: 'histogram', color: '#38BDF8', values: e14.map((val, i) => (val !== null && e28[i] ? ((val - (e28[i] as number)) / (e28[i] as number)) * 100 : null)) }];
  }),
  makeOscillator('efi-13', 'Elder Force Index (EFI)', 'EFI', 'Hacim & Order Flow', { period: 13 }, 'Fiyat değişimi × hacim güç endeksi', (bars, p) => {
    const raw = bars.map((b, i) => (i > 0 ? (b.close - bars[i - 1].close) * b.volume : 0));
    return [{ id: 'efi-v', label: 'Force', kind: 'histogram', color: '#F59E0B', values: ema(raw, p.period ?? 13) }];
  }),
  makeOscillator('eom-14', 'Ease of Movement (EOM)', 'EOM', 'Hacim & Order Flow', { period: 14 }, 'Fiyatın düşük hacimle ilerleme kolaylığı', (bars, p) => {
    const raw = bars.map((b, i) => {
      if (i === 0) return null;
      const dm = (b.high + b.low) / 2 - (bars[i - 1].high + bars[i - 1].low) / 2;
      const box = b.high !== b.low ? (b.volume / 1000) / (b.high - b.low) : 1;
      return box !== 0 ? dm / box : 0;
    });
    return [{ id: 'eom-v', label: 'EOM', kind: 'line', color: '#34D399', lineWidth: 2, values: sma(raw, p.period ?? 14) }];
  }),
  makeOscillator('vpt', 'Volume Price Trend (VPT)', 'VPT', 'Hacim & Order Flow', {}, 'Yüzde değişim ağırlıklı hacim trendi', (bars) => {
    const out: SeriesValues = [0];
    for (let i = 1; i < bars.length; i++) {
      const prev = out[i - 1] ?? 0;
      const pct = bars[i - 1].close > 0 ? (bars[i].close - bars[i - 1].close) / bars[i - 1].close : 0;
      out.push(prev + bars[i].volume * pct);
    }
    return [{ id: 'vpt-v', label: 'VPT', kind: 'line', color: '#60A5FA', lineWidth: 2, values: out }];
  }),
  makeOscillator('rvol-20', 'Göreceli Hacim (RVOL)', 'RVOL', 'Hacim & Order Flow', { period: 20 }, 'Anlık hacmin 20 bar ortalamasına oranı', (bars, p) => {
    const v = bars.map((b) => b.volume);
    const m = sma(v, p.period ?? 20);
    return [{ id: 'rvol-v', label: 'RVOL', kind: 'histogram', color: '#EC4899', values: v.map((val, i) => (m[i] ? val / (m[i] as number) : null)) }];
  }),
  makeOscillator('vwmacd', 'Hacim Ağırlıklı MACD (VWMACD)', 'VWMACD', 'Hacim & Order Flow', {}, 'VWMA tabanlı MACD momentum sinyali', (bars) => {
    const f = vwma(bars, 12);
    const s = vwma(bars, 26);
    const line = zeroLineAwareDiff(f, s);
    return [
      { id: 'vwmacd-h', label: 'Hist', kind: 'histogram', color: '#22C55E', values: zeroLineAwareDiff(line, ema(line, 9)) },
      { id: 'vwmacd-l', label: 'VWMACD', kind: 'line', color: '#38BDF8', lineWidth: 2, values: line },
    ];
  }),
];

export const INDICATOR_CATEGORIES: IndicatorCategory[] = [
  'Hareketli Ortalamalar',
  'Trend & Kanal',
  'Momentum & Osilatör',
  'Volatilite & İstatistik',
  'Hacim & Order Flow',
];

export function findIndicatorById(id: string): IndicatorDefinition | undefined {
  return INDICATORS_CATALOG.find((item) => item.id === id);
}
