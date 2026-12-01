import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  Code2,
  Layers,
  Mic,
  MicOff,
  Sliders,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import type { ActiveIndicator } from '../indicators/catalog';
import type { OrderFlowSummary } from '../indicators/orderFlow';
import type { ScriptExecutionResult } from '../scripting/pineTranspiler';
import type {
  CandleStyle,
  InstrumentInfo,
  OhlcvBar,
  Timeframe,
} from '../types/market';
import {
  SystemConfig,
  SystemId,
  formatClockTime,
  formatUsdBalance,
  resolveMobileSwipeSystem,
} from '../utils/themeState';
import { TradingChartCanvas } from './TradingChartCanvas';

interface MobileInterfaceProps {
  systemId: SystemId;
  onSelectSystem: (systemId: SystemId) => void;
  viewMode: 'chart' | 'focus';
  onSelectViewMode: (mode: 'chart' | 'focus') => void;
  config: SystemConfig;
  balance: number;
  enhancedEffects: boolean;
  onToggleEnhancedEffects: (enhanced: boolean) => void;
  liveTickerEnabled: boolean;
  onToggleLiveTicker: (enabled: boolean) => void;
  isListening: boolean;
  userPaused: boolean;
  voiceNote: string;
  onToggleVoice: () => void;
  instruments: InstrumentInfo[];
  currentInstrument: InstrumentInfo;
  instrumentId: string;
  onSelectInstrument: (id: string) => void;
  timeframe: Timeframe;
  onSelectTimeframe: (tf: Timeframe) => void;
  candleStyle: CandleStyle;
  onSelectCandleStyle: (st: CandleStyle) => void;
  bars: OhlcvBar[];
  orderFlow: OrderFlowSummary | null;
  showOrderFlow: boolean;
  onToggleOrderFlow: () => void;
  activeIndicators: ActiveIndicator[];
  onOpenIndicators: () => void;
  onOpenScript: () => void;
  scriptResult: ScriptExecutionResult | null;
}

const MOBILE_TFS: Timeframe[] = ['5m', '15m', '1h', '4h', '1d'];

export const MobileInterface: React.FC<MobileInterfaceProps> = ({
  systemId,
  onSelectSystem,
  viewMode,
  onSelectViewMode,
  config,
  balance,
  enhancedEffects,
  onToggleEnhancedEffects,
  liveTickerEnabled,
  onToggleLiveTicker,
  isListening,
  userPaused,
  voiceNote,
  onToggleVoice,
  instruments,
  currentInstrument,
  instrumentId,
  onSelectInstrument,
  timeframe,
  onSelectTimeframe,
  candleStyle,
  onSelectCandleStyle,
  bars,
  orderFlow,
  showOrderFlow,
  onToggleOrderFlow,
  activeIndicators,
  onOpenIndicators,
  onOpenScript,
  scriptResult,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [now, setNow] = useState<Date>(() => new Date());
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const clock = formatClockTime(now);
  const formattedBalance = formatUsdBalance(balance);

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartXRef.current = e.changedTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const deltaX = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    const nextSystem = resolveMobileSwipeSystem(deltaX, systemId);
    if (nextSystem) onSelectSystem(nextSystem);
  };

  return (
    <main
      aria-label="Mobil Tema ve Grafik Görünümü"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="flex sm:hidden relative z-10 w-full h-full flex-col justify-between gap-2 overflow-hidden rounded-[24px] p-2.5 transition-all duration-500"
      style={{
        background: enhancedEffects
          ? 'linear-gradient(165deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.04) 52%, rgba(255,255,255,0.12) 100%)'
          : 'rgba(255, 255, 255, 0.06)',
        border: '1px solid rgba(255, 255, 255, 0.45)',
        boxShadow:
          '0 24px 60px -16px rgba(10, 26, 44, 0.25), inset 0 1.5px 1px rgba(255, 255, 255, 0.65)',
      }}
    >
      {/* Mobile Top Bar: Small pure-white iPhone capsule + Unscaled Live Balance + Small Clock */}
      <header className="relative z-30 flex flex-col gap-1.5 w-full shrink-0">
        <div className="flex items-center justify-between gap-1.5 w-full">
          <button
            type="button"
            aria-expanded={menuOpen}
            aria-label={menuOpen ? 'Mobil menüyü kapat' : 'Mobil menüyü aç'}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="origin-top-left scale-[0.65] px-2.5 py-2 rounded-[18px] flex items-center gap-1.5 border border-white cursor-pointer"
            style={{
              background:
                'linear-gradient(135deg, rgba(255,255,255,0.98) 0%, rgba(255,255,255,0.88) 100%)',
              backdropFilter: 'blur(14px)',
              WebkitBackdropFilter: 'blur(14px)',
            }}
          >
            <span className="flex items-center justify-center w-5 h-5 rounded-full bg-slate-900 text-white">
              <Smartphone className="w-3 h-3" aria-hidden="true" />
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-1 rounded-full bg-slate-900">
              <span className="w-2.5 h-1 rounded-full bg-white/40" />
              <span className="w-1 h-1 rounded-full bg-sky-300" />
            </span>
          </button>

          {viewMode === 'chart' && (
            <span
              data-testid="mobile-live-balance"
              className="font-wide-custom tabular-nums text-lg font-extrabold tracking-tight leading-none whitespace-nowrap"
              style={{
                backgroundImage: config.balanceGradient,
                WebkitBackgroundClip: 'text',
                backgroundClip: 'text',
                color: 'transparent',
                WebkitTextStroke: '0.6px rgba(255,255,255,0.85)',
                filter: 'drop-shadow(0 6px 12px rgba(10,26,44,0.34))',
              }}
            >
              {formattedBalance}
            </span>
          )}

          <time
            dateTime={clock.formatted}
            aria-label={`Mobil saat ${clock.formatted}`}
            data-testid="mobile-live-clock"
            className="origin-top-right scale-[0.65] font-wide-custom tabular-nums text-xs font-bold tracking-tight px-2.5 py-1.5 inline-flex items-center rounded-[14px] border border-white/40 select-none whitespace-nowrap"
            style={{
              color: config.clockTextColor,
              background: 'rgba(13, 27, 42, 0.56)',
              backdropFilter: 'blur(10px)',
              WebkitBackdropFilter: 'blur(10px)',
            }}
          >
            {clock.hours}:{clock.minutes}
            <span className="opacity-80 text-[0.85em]">:{clock.seconds}</span>
          </time>
        </div>

        {menuOpen && (
          <div
            className="animate-horizontal-drawer origin-top-left scale-[0.75] self-start rounded-[16px] p-1.5 flex items-center gap-1.5 border border-white"
            style={{
              background: 'rgba(255, 255, 255, 0.94)',
              backdropFilter: 'blur(14px)',
              WebkitBackdropFilter: 'blur(14px)',
            }}
          >
            <button
              type="button"
              onClick={() => onToggleEnhancedEffects(!enhancedEffects)}
              className={`px-2.5 py-1 rounded-[10px] text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                enhancedEffects ? 'bg-slate-900 text-white' : 'bg-white text-slate-800'
              }`}
            >
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              <span>{enhancedEffects ? 'Üstün' : 'Sade'}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleLiveTicker(!liveTickerEnabled)}
              className={`px-2.5 py-1 rounded-[10px] text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                liveTickerEnabled ? 'bg-slate-900 text-white' : 'bg-white text-slate-800'
              }`}
            >
              <Activity className="w-3 h-3" aria-hidden="true" />
              <span>{liveTickerEnabled ? 'Akış' : 'Sabit'}</span>
            </button>
            <button
              type="button"
              aria-label="Kapat"
              onClick={() => setMenuOpen(false)}
              className="p-1 rounded-full bg-slate-200 text-slate-800 cursor-pointer"
            >
              <X className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
        )}

        {/* Mobile Small Controls Strip (60% reduced) */}
        {viewMode === 'chart' && (
        <>
        <div className="flex items-center justify-between gap-1 w-full">
          <select
            aria-label="Mobil Enstrüman"
            value={instrumentId}
            onChange={(e) => onSelectInstrument(e.target.value)}
            className="flex-1 min-w-0 px-1.5 py-1 rounded-[10px] bg-white/88 border border-white text-[9.5px] font-extrabold text-slate-900"
          >
            {instruments.map((inst) => (
              <option key={inst.id} value={inst.id}>
                {inst.provider} · {inst.displaySymbol}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-0.5 p-0.5 rounded-[10px] bg-white/88 border border-white shrink-0">
            {MOBILE_TFS.map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => onSelectTimeframe(tf)}
                className={`px-1.5 py-0.5 rounded-[7px] text-[9px] font-bold cursor-pointer ${
                  timeframe === tf ? 'bg-slate-900 text-white' : 'text-slate-800'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-1 w-full">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onOpenIndicators}
              className="px-2 py-1 rounded-[10px] bg-slate-900/90 text-white text-[9.5px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Sliders className="w-2.5 h-2.5" aria-hidden="true" />
              <span>İnd ({activeIndicators.length})</span>
            </button>
            <button
              type="button"
              onClick={onToggleOrderFlow}
              className={`px-2 py-1 rounded-[10px] text-[9.5px] font-bold flex items-center gap-1 cursor-pointer ${
                showOrderFlow
                  ? 'bg-slate-900 text-white'
                  : 'bg-white/85 text-slate-900 border border-white'
              }`}
            >
              <Layers className="w-2.5 h-2.5" aria-hidden="true" />
              <span>Akış</span>
            </button>
            <button
              type="button"
              onClick={onOpenScript}
              className="px-2 py-1 rounded-[10px] bg-white/85 text-slate-900 border border-white text-[9.5px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Code2 className="w-2.5 h-2.5" aria-hidden="true" />
              <span>Pine</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              onSelectCandleStyle(candleStyle === 'candles' ? 'heikin' : 'candles')
            }
            className="px-2 py-1 rounded-[10px] bg-white/85 text-slate-900 border border-white text-[9.5px] font-bold cursor-pointer"
          >
            {candleStyle === 'heikin' ? 'Heikin' : 'Mum'}
          </button>
        </div>
        </>
        )}
      </header>

      {/* Mobile Content Area: Ana Sayfa Hero Balance or Transparent Chart */}
      {viewMode === 'focus' ? (
        <section
          aria-label="Mobil Canlı Bakiye"
          className="relative flex flex-col items-center justify-center select-none my-auto px-1"
        >
          <span
            className="font-wide-custom text-[10px] font-bold tracking-[0.2em] uppercase text-white/85 mb-1.5"
            style={{ textShadow: '0 2px 10px rgba(10, 22, 36, 0.35)' }}
          >
            Bakiye
          </span>

          <h1
            data-testid="mobile-live-balance"
            className={`font-wide-custom tabular-nums font-extrabold tracking-tight leading-none text-center whitespace-nowrap ${
              enhancedEffects ? 'animate-baki-shimmer' : ''
            }`}
            style={{
              fontSize: 'clamp(2.1rem, 10.5vw, 3.1rem)',
              letterSpacing: '-0.04em',
              backgroundImage: config.balanceGradient,
              WebkitBackgroundClip: 'text',
              backgroundClip: 'text',
              color: 'transparent',
              WebkitTextStroke: '0.8px rgba(255, 255, 255, 0.85)',
              filter:
                'drop-shadow(0 12px 26px rgba(10, 26, 44, 0.38)) drop-shadow(0 2px 6px rgba(10, 26, 44, 0.25))',
            }}
          >
            {formattedBalance}
          </h1>

          <p
            className="font-wide-custom mt-3 text-[10px] font-semibold tracking-wide text-white/80 text-center"
            style={{ textShadow: '0 1px 6px rgba(10, 22, 36, 0.45)' }}
          >
            Ana Sayfa · {systemId === '2' ? 'Sistem 2 · Daha gelecek' : 'Grafik'}
          </p>
        </section>
      ) : (
        <section aria-label="Mobil Grafik" className="relative flex-1 min-h-0 w-full flex">
          <TradingChartCanvas
            bars={bars}
            candleStyle={candleStyle}
            decimals={currentInstrument.decimals}
            pipSize={currentInstrument.pipSize}
            systemId={systemId}
            activeIndicators={activeIndicators}
            orderFlow={orderFlow}
            showOrderFlow={showOrderFlow}
            scriptResult={scriptResult}
            activeTool="cursor"
            drawings={[]}
            onAddDrawing={() => {}}
            onToolComplete={() => {}}
            replayIndex={null}
            compact
          />
        </section>
      )}

      {/* Mobile Bottom Small Dock */}
      <footer className="relative z-20 origin-bottom scale-[0.72] flex flex-col items-center gap-1 w-full shrink-0">
        {voiceNote && (
          <span
            role="status"
            aria-live="polite"
            className="font-wide-custom px-2.5 py-0.5 rounded-[10px] text-[10px] font-bold text-white bg-slate-900/75 border border-white/25 whitespace-nowrap"
          >
            {voiceNote}
          </span>
        )}

        <div
          role="group"
          aria-label="Mobil Sayfa ve Sistem Seçimi"
          className="inline-flex items-center gap-1 p-1 rounded-[18px] border border-white/85"
          style={{
            background:
              'linear-gradient(135deg, rgba(255,255,255,0.94) 0%, rgba(255,255,255,0.78) 100%)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
          }}
        >
          <button
            type="button"
            aria-pressed={viewMode === 'focus'}
            onClick={() => onSelectViewMode('focus')}
            className={`font-wide-custom px-2.5 py-1.5 rounded-[12px] text-[10px] font-bold whitespace-nowrap cursor-pointer ${
              viewMode === 'focus' ? 'bg-slate-900 text-white' : 'text-slate-800'
            }`}
          >
            Ana Sayfa
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'chart' && systemId === '1'}
            onClick={() => {
              onSelectSystem('1');
              onSelectViewMode('chart');
            }}
            className={`font-wide-custom px-2.5 py-1.5 rounded-[12px] text-[10px] font-bold whitespace-nowrap cursor-pointer ${
              viewMode === 'chart' && systemId === '1'
                ? 'bg-slate-900 text-white'
                : 'text-slate-800'
            }`}
          >
            Grafik
          </button>
          <button
            type="button"
            aria-pressed={systemId === '2'}
            onClick={() => onSelectSystem('2')}
            className={`font-wide-custom px-2.5 py-1.5 rounded-[12px] text-[10px] font-bold whitespace-nowrap cursor-pointer ${
              systemId === '2' ? 'bg-slate-900 text-white' : 'text-slate-800'
            }`}
          >
            Sistem 2 · Daha gelecek
          </button>
          <button
            type="button"
            aria-pressed={!userPaused && isListening}
            aria-label="Mobil 7/24 sesli komut"
            onClick={onToggleVoice}
            className={`font-wide-custom px-2 py-1.5 rounded-[12px] text-[10px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer ${
              !userPaused && isListening ? 'bg-slate-900 text-white' : 'text-slate-800'
            }`}
          >
            {!userPaused && isListening ? (
              <Mic className="w-3 h-3" aria-hidden="true" />
            ) : (
              <MicOff className="w-3 h-3" aria-hidden="true" />
            )}
            <span>Sesli</span>
          </button>
        </div>
      </footer>
    </main>
  );
};
