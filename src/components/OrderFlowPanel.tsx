import React, { useState } from 'react';
import { Calendar, Globe2, Layers, X } from 'lucide-react';
import type { OrderFlowSummary } from '../indicators/orderFlow';
import type { MacroOverviewResponse, MarketQuote } from '../types/market';

interface OrderFlowPanelProps {
  isOpen: boolean;
  onClose: () => void;
  orderFlow: OrderFlowSummary | null;
  quote: MarketQuote | null;
  macro: MacroOverviewResponse | null;
  decimals: number;
  onSelectInstrumentId: (id: string) => void;
}

export const OrderFlowPanel: React.FC<OrderFlowPanelProps> = ({
  isOpen,
  onClose,
  orderFlow,
  quote,
  macro,
  decimals,
  onSelectInstrumentId,
}) => {
  const [tab, setTab] = useState<'flow' | 'macro'>('flow');

  if (!isOpen) return null;

  const maxBidTotal = Math.max(1, ...(quote?.bids.map((b) => b.total) ?? [1]));
  const maxAskTotal = Math.max(1, ...(quote?.asks.map((a) => a.total) ?? [1]));

  return (
    <aside
      aria-label="Order Flow ve Makro Veri Paneli"
      className="w-full sm:w-[270px] shrink-0 h-full flex flex-col rounded-[20px] border border-white/75 overflow-hidden text-slate-900"
      style={{
        background:
          'linear-gradient(160deg, rgba(255,255,255,0.9) 0%, rgba(244,249,255,0.8) 100%)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        boxShadow: '0 16px 36px -10px rgba(15, 36, 56, 0.24)',
      }}
    >
      {/* Tabs + Close */}
      <div className="px-2.5 py-2 border-b border-slate-200/75 flex items-center justify-between gap-1">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTab('flow')}
            className={`px-2 py-1 rounded-[10px] text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
              tab === 'flow' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-white'
            }`}
          >
            <Layers className="w-3 h-3" aria-hidden="true" />
            <span>Order Flow</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('macro')}
            className={`px-2 py-1 rounded-[10px] text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
              tab === 'macro' ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-white'
            }`}
          >
            <Globe2 className="w-3 h-3" aria-hidden="true" />
            <span>Makro Veri</span>
          </button>
        </div>

        <button
          type="button"
          aria-label="Sağ paneli kapat"
          onClick={onClose}
          className="p-1 rounded-full hover:bg-slate-200/70 text-slate-700 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-2.5 flex flex-col gap-2.5 text-[10px]">
        {tab === 'flow' ? (
          <>
            {/* Flow Summary Metrics */}
            <div className="grid grid-cols-2 gap-1.5">
              <div className="p-2 rounded-[12px] bg-white/80 border border-white">
                <div className="text-[9px] text-slate-500 font-bold">CVD Akışı</div>
                <div className="text-xs font-extrabold tabular-nums">
                  {orderFlow ? Math.round(orderFlow.lastCvd).toLocaleString('en-US') : '—'}
                </div>
              </div>
              <div className="p-2 rounded-[12px] bg-white/80 border border-white">
                <div className="text-[9px] text-slate-500 font-bold">Alıcı Baskısı</div>
                <div className="text-xs font-extrabold text-emerald-700 tabular-nums">
                  %{orderFlow ? orderFlow.buyRatioPct : 50}
                </div>
              </div>
              <div className="p-2 rounded-[12px] bg-white/80 border border-white">
                <div className="text-[9px] text-slate-500 font-bold">POC Seviyesi</div>
                <div className="text-[11px] font-extrabold text-amber-700 tabular-nums">
                  {orderFlow ? orderFlow.poc.toFixed(decimals) : '—'}
                </div>
              </div>
              <div className="p-2 rounded-[12px] bg-white/80 border border-white">
                <div className="text-[9px] text-slate-500 font-bold">Açık FVG</div>
                <div className="text-xs font-extrabold text-sky-700 tabular-nums">
                  {orderFlow ? orderFlow.fvgZones.filter((z) => !z.mitigated).length : 0} Bölge
                </div>
              </div>
            </div>

            {/* Buy / Sell Ratio Gauge */}
            <div className="p-2 rounded-[12px] bg-white/80 border border-white">
              <div className="flex justify-between text-[9px] font-bold mb-1">
                <span className="text-emerald-700">
                  Alış %{orderFlow?.buyRatioPct ?? 50}
                </span>
                <span className="text-rose-700">
                  Satış %{(100 - (orderFlow?.buyRatioPct ?? 50)).toFixed(1)}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-rose-500/80 overflow-hidden">
                <div
                  className="h-full bg-emerald-500"
                  style={{ width: `${orderFlow?.buyRatioPct ?? 50}%` }}
                />
              </div>
            </div>

            {/* DOM / Order Book Depth Ladder */}
            <div className="p-2 rounded-[14px] bg-white/85 border border-white flex flex-col gap-1">
              <div className="flex justify-between items-center text-[9.5px] font-extrabold text-slate-700 pb-1 border-b border-slate-200/70">
                <span>Emir Defteri (DOM)</span>
                <span>Spread {quote?.spreadPips ?? '0.7'} pip</span>
              </div>

              <div className="flex flex-col gap-0.5">
                {(quote?.asks ?? []).slice(0, 6).reverse().map((lvl, idx) => (
                  <div
                    key={`ask-${idx}`}
                    className="relative flex justify-between px-1.5 py-0.5 rounded-[5px] tabular-nums font-bold"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute right-0 inset-y-0 bg-rose-500/15 rounded-[5px]"
                      style={{ width: `${(lvl.total / maxAskTotal) * 100}%` }}
                    />
                    <span className="relative text-rose-700">
                      {lvl.price.toFixed(decimals)}
                    </span>
                    <span className="relative text-slate-700">{lvl.size}</span>
                  </div>
                ))}
              </div>

              <div className="text-center py-1 my-0.5 rounded-[8px] bg-slate-900 text-white text-[10.5px] font-extrabold tabular-nums">
                {quote ? quote.last.toFixed(decimals) : '—'}
              </div>

              <div className="flex flex-col gap-0.5">
                {(quote?.bids ?? []).slice(0, 6).map((lvl, idx) => (
                  <div
                    key={`bid-${idx}`}
                    className="relative flex justify-between px-1.5 py-0.5 rounded-[5px] tabular-nums font-bold"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute right-0 inset-y-0 bg-emerald-500/15 rounded-[5px]"
                      style={{ width: `${(lvl.total / maxBidTotal) * 100}%` }}
                    />
                    <span className="relative text-emerald-700">
                      {lvl.price.toFixed(decimals)}
                    </span>
                    <span className="relative text-slate-700">{lvl.size}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Fear & Greed + FX Crosses */}
            {macro?.fearGreed && (
              <div className="p-2.5 rounded-[14px] bg-slate-900 text-white flex items-center justify-between">
                <div>
                  <div className="text-[9px] text-slate-400 font-bold">
                    Piyasa Duyarlılığı (F&amp;G)
                  </div>
                  <div className="text-xs font-extrabold">
                    {macro.fearGreed.classification}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-[10px] bg-sky-400 text-slate-950 text-xs font-extrabold tabular-nums">
                  {macro.fearGreed.value}/100
                </span>
              </div>
            )}

            {/* Live Multi-Market Screener */}
            <div className="p-2 rounded-[14px] bg-white/85 border border-white flex flex-col gap-1">
              <div className="text-[9.5px] font-extrabold text-slate-800 pb-1 border-b border-slate-200/70">
                Çoklu Piyasa Tarayıcı (Tıkla &amp; Aç)
              </div>
              {(macro?.screener ?? []).map((row) => (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => onSelectInstrumentId(row.id)}
                  className="w-full px-1.5 py-1 rounded-[8px] hover:bg-slate-100 flex items-center justify-between text-left cursor-pointer"
                >
                  <div>
                    <div className="font-extrabold text-slate-900">
                      {row.displaySymbol}
                    </div>
                    <div className="text-[8.5px] text-slate-500">
                      {row.provider} · {row.signal}
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="font-extrabold text-slate-900">
                      {row.price.toFixed(row.decimals)}
                    </div>
                    <div
                      className={`text-[9px] font-bold ${
                        row.changePct >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {row.changePct >= 0 ? '+' : ''}
                      {row.changePct}%
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* USD FX Cross Matrix */}
            {macro?.fxRatesBaseUsd && (
              <div className="p-2 rounded-[14px] bg-white/85 border border-white">
                <div className="text-[9.5px] font-extrabold text-slate-800 mb-1.5">
                  Canlı USD Döviz Kurları
                </div>
                <div className="grid grid-cols-2 gap-1 tabular-nums">
                  {Object.entries(macro.fxRatesBaseUsd).map(([ccy, rate]) => (
                    <div
                      key={ccy}
                      className="px-2 py-1 rounded-[8px] bg-slate-100/80 flex justify-between font-bold"
                    >
                      <span>USD/{ccy}</span>
                      <span>{Number(rate).toFixed(ccy === 'JPY' ? 2 : 3)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Economic Calendar */}
            <div className="p-2 rounded-[14px] bg-white/85 border border-white flex flex-col gap-1">
              <div className="flex items-center gap-1 text-[9.5px] font-extrabold text-slate-800 pb-1 border-b border-slate-200/70">
                <Calendar className="w-3 h-3" aria-hidden="true" />
                <span>Ekonomik Takvim</span>
              </div>
              {(macro?.calendar ?? []).map((ev, idx) => (
                <div
                  key={`${ev.time}-${idx}`}
                  className="py-1 border-b border-slate-200/50 last:border-b-0"
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>
                      {ev.time} · {ev.currency}
                    </span>
                    <span
                      className={`px-1.5 py-0.2 rounded-[5px] text-[8.5px] ${
                        ev.impact === 'Yüksek'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {ev.impact}
                    </span>
                  </div>
                  <div className="text-slate-800 font-semibold">{ev.title}</div>
                  <div className="text-[8.5px] text-slate-500">
                    Beklenti: {ev.forecast} · Önceki: {ev.previous}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </aside>
  );
};
