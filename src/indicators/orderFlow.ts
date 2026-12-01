import type { OhlcvBar } from '../types/market';

export interface VolumeProfileBucket {
  priceMid: number;
  priceLow: number;
  priceHigh: number;
  buyVolume: number;
  sellVolume: number;
  totalVolume: number;
}

export interface FvgZone {
  type: 'bullish' | 'bearish';
  startTime: number;
  top: number;
  bottom: number;
  mitigated: boolean;
}

export interface OrderFlowSummary {
  barDeltas: number[];
  cvd: number[];
  lastDelta: number;
  lastCvd: number;
  buyRatioPct: number;
  poc: number;
  vah: number;
  val: number;
  profile: VolumeProfileBucket[];
  fvgZones: FvgZone[];
}

export function computeOrderFlow(
  bars: OhlcvBar[],
  bucketCount = 24
): OrderFlowSummary {
  if (bars.length === 0) {
    return {
      barDeltas: [],
      cvd: [],
      lastDelta: 0,
      lastCvd: 0,
      buyRatioPct: 50,
      poc: 0,
      vah: 0,
      val: 0,
      profile: [],
      fvgZones: [],
    };
  }

  const barDeltas: number[] = [];
  const cvd: number[] = [];
  let runningCvd = 0;
  let totalBuy = 0;
  let totalVol = 0;

  let minLow = Infinity;
  let maxHigh = -Infinity;

  for (const b of bars) {
    if (b.low < minLow) minLow = b.low;
    if (b.high > maxHigh) maxHigh = b.high;
    const range = Math.max(1e-9, b.high - b.low);
    const closePos = Math.max(0, Math.min(1, (b.close - b.low) / range));
    const bodyBias = b.close >= b.open ? 0.62 : 0.38;
    const buyShare = closePos * 0.65 + bodyBias * 0.35;
    const buyVol = b.volume * buyShare;
    const sellVol = b.volume * (1 - buyShare);
    const delta = buyVol - sellVol;
    barDeltas.push(Number(delta.toFixed(2)));
    runningCvd += delta;
    cvd.push(Number(runningCvd.toFixed(2)));
    totalBuy += buyVol;
    totalVol += b.volume;
  }

  const span = Math.max(1e-9, maxHigh - minLow);
  const step = span / Math.max(6, bucketCount);
  const buckets: VolumeProfileBucket[] = Array.from(
    { length: Math.max(6, bucketCount) },
    (_, idx) => ({
      priceLow: minLow + idx * step,
      priceHigh: minLow + (idx + 1) * step,
      priceMid: minLow + (idx + 0.5) * step,
      buyVolume: 0,
      sellVolume: 0,
      totalVolume: 0,
    })
  );

  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    const buyShare = b.volume > 0 ? Math.max(0, Math.min(1, (b.volume + barDeltas[i]) / (2 * b.volume))) : 0.5;
    const idx = Math.min(
      buckets.length - 1,
      Math.max(0, Math.floor(((b.high + b.low) / 2 - minLow) / step))
    );
    buckets[idx].buyVolume += b.volume * buyShare;
    buckets[idx].sellVolume += b.volume * (1 - buyShare);
    buckets[idx].totalVolume += b.volume;
  }

  let pocIdx = 0;
  for (let i = 1; i < buckets.length; i++) {
    if (buckets[i].totalVolume > buckets[pocIdx].totalVolume) {
      pocIdx = i;
    }
  }

  const targetVol = totalVol * 0.7;
  let vaVol = buckets[pocIdx].totalVolume;
  let lowIdx = pocIdx;
  let highIdx = pocIdx;
  while (vaVol < targetVol && (lowIdx > 0 || highIdx < buckets.length - 1)) {
    const leftVol = lowIdx > 0 ? buckets[lowIdx - 1].totalVolume : -1;
    const rightVol = highIdx < buckets.length - 1 ? buckets[highIdx + 1].totalVolume : -1;
    if (rightVol >= leftVol && highIdx < buckets.length - 1) {
      highIdx++;
      vaVol += buckets[highIdx].totalVolume;
    } else if (lowIdx > 0) {
      lowIdx--;
      vaVol += buckets[lowIdx].totalVolume;
    } else {
      break;
    }
  }

  const fvgZones: FvgZone[] = [];
  for (let i = 2; i < bars.length; i++) {
    const b0 = bars[i - 2];
    const b2 = bars[i];
    if (b2.low > b0.high) {
      const top = b2.low;
      const bottom = b0.high;
      const mitigated = bars.slice(i + 1).some((later) => later.low <= bottom);
      fvgZones.push({
        type: 'bullish',
        startTime: bars[i - 1].time,
        top,
        bottom,
        mitigated,
      });
    } else if (b2.high < b0.low) {
      const top = b0.low;
      const bottom = b2.high;
      const mitigated = bars.slice(i + 1).some((later) => later.high >= top);
      fvgZones.push({
        type: 'bearish',
        startTime: bars[i - 1].time,
        top,
        bottom,
        mitigated,
      });
    }
  }

  return {
    barDeltas,
    cvd,
    lastDelta: barDeltas[barDeltas.length - 1] ?? 0,
    lastCvd: cvd[cvd.length - 1] ?? 0,
    buyRatioPct: totalVol > 0 ? Number(((totalBuy / totalVol) * 100).toFixed(1)) : 50,
    poc: buckets[pocIdx].priceMid,
    vah: buckets[highIdx].priceHigh,
    val: buckets[lowIdx].priceLow,
    profile: buckets,
    fvgZones: fvgZones.slice(-8),
  };
}
