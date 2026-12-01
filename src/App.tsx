/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Code2,
  Layers,
  Play,
  Sliders,
  Square,
  X,
} from 'lucide-react';
import { NatureBackdrop } from './components/NatureBackdrop';
import { TopLeftGlassMenu } from './components/TopLeftGlassMenu';
import { BalanceDisplay } from './components/BalanceDisplay';
import { SystemControls } from './components/SystemControls';
import { LiveClock } from './components/LiveClock';
import { MobileInterface } from './components/MobileInterface';
import { DrawingToolbar } from './components/DrawingToolbar';
import { TradingChartCanvas } from './components/TradingChartCanvas';
import { IndicatorModal } from './components/IndicatorModal';
import { ScriptEditorModal } from './components/ScriptEditorModal';
import { OrderFlowPanel } from './components/OrderFlowPanel';
import { useVoiceSystemSwitch } from './hooks/useVoiceSystemSwitch';
import { useMarketData } from './hooks/useMarketData';
import { ActiveIndicator, findIndicatorById } from './indicators/catalog';
import {
  SCRIPT_PRESETS,
  ScriptExecutionResult,
  runTradingScript,
} from './scripting/pineTranspiler';
import type { CandleStyle, Timeframe } from './types/market';
import type { ChartDrawing, DrawingToolType } from './utils/drawingMath';
import {
  SystemId,
  clampParallaxOffset,
  formatUsdBalance,
  getSystemConfig,
  stepLiveBalance,
} from './utils/themeState';

const TIMEFRAMES: Timeframe[] = ['1m', '5m', '15m', '1h', '4h', '1d'];
const CANDLE_STYLES: Array<{ id: CandleStyle; label: string }> = [
  { id: 'candles', label: 'Mum' },
  { id: 'heikin', label: 'Heikin' },
  { id: 'hollow', label: 'Boş' },
  { id: 'bars', label: 'Çubuk' },
  { id: 'area', label: 'Alan' },
];

export default function App() {
  const [systemId, setSystemId] = useState<SystemId>('1');
  const [enhancedEffects, setEnhancedEffects] = useState<boolean>(true);
  const [liveTickerEnabled, setLiveTickerEnabled] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'chart' | 'focus'>('chart');
  const [balance, setBalance] = useState<number>(14820.5);
  const [parallax, setParallax] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Trading Terminal State
  const [instrumentId, setInstrumentId] = useState<string>('OANDA:EURUSD');
  const [timeframe, setTimeframe] = useState<Timeframe>('15m');
  const [candleStyle, setCandleStyle] = useState<CandleStyle>('candles');
  const [activeIndicators, setActiveIndicators] = useState<ActiveIndicator[]>([
    { id: 'ema-20', params: { period: 20 }, visible: true },
    { id: 'rsi-14', params: { period: 14 }, visible: true },
  ]);
  const [showIndicatorsModal, setShowIndicatorsModal] = useState(false);
  const [showOrderFlow, setShowOrderFlow] = useState(false);
  const [showScriptModal, setShowScriptModal] = useState(false);

  // Pine / JS Strategy State
  const [scriptCode, setScriptCode] = useState<string>(SCRIPT_PRESETS[0].code);
  const [scriptMode, setScriptMode] = useState<'pine' | 'js'>(SCRIPT_PRESETS[0].mode);
  const [scriptEnabled, setScriptEnabled] = useState<boolean>(false);

  // Drawings & Bar Replay State
  const [activeTool, setActiveTool] = useState<DrawingToolType>('cursor');
  const [drawings, setDrawings] = useState<ChartDrawing[]>([]);
  const [replayIndex, setReplayIndex] = useState<number | null>(null);
  const [replayPlaying, setReplayPlaying] = useState<boolean>(false);

  const config = getSystemConfig(systemId);
  const { isListening, userPaused, voiceNote, toggleVoiceRecognition } =
    useVoiceSystemSwitch(setSystemId, setViewMode);

  const {
    instruments,
    currentInstrument,
    bars,
    quote,
    macro,
    orderFlow,
    sourceMode,
    isLoading,
  } = useMarketData(instrumentId, timeframe, liveTickerEnabled);

  useEffect(() => {
    document.body.dataset.system = systemId;
  }, [systemId]);

  useEffect(() => {
    if (!liveTickerEnabled) return;
    let tick = 1;
    const timer = window.setInterval(() => {
      tick += 1;
      setBalance((prev) => stepLiveBalance(prev, tick));
    }, 2800);
    return () => window.clearInterval(timer);
  }, [liveTickerEnabled]);

  // Bar Replay Timer
  useEffect(() => {
    if (replayIndex === null || !replayPlaying) return;
    const timer = window.setInterval(() => {
      setReplayIndex((prev) => {
        if (prev === null) return null;
        if (prev >= bars.length) {
          setReplayPlaying(false);
          return null;
        }
        return prev + 1;
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [replayIndex, replayPlaying, bars.length]);

  const scriptResult: ScriptExecutionResult | null = useMemo(() => {
    if (!scriptEnabled || bars.length === 0) return null;
    return runTradingScript(scriptCode, scriptMode, bars);
  }, [scriptEnabled, scriptCode, scriptMode, bars]);

  const handleToggleIndicator = useCallback(
    (id: string, defaultParams: Record<string, number>) => {
      setActiveIndicators((prev) => {
        const exists = prev.some((i) => i.id === id);
        if (exists) return prev.filter((i) => i.id !== id);
        return [...prev, { id, params: { ...defaultParams }, visible: true }];
      });
    },
    []
  );

  const handleUpdateIndicatorParam = useCallback(
    (id: string, key: string, value: number) => {
      setActiveIndicators((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, params: { ...item.params, [key]: value } }
            : item
        )
      );
    },
    []
  );

  const handleRunScript = useCallback((code: string, mode: 'pine' | 'js') => {
    setScriptCode(code);
    setScriptMode(mode);
    setScriptEnabled(true);
  }, []);

  const handleClearScript = useCallback(() => {
    setScriptEnabled(false);
  }, []);

  const handleToggleReplay = useCallback(() => {
    if (replayIndex !== null) {
      setReplayIndex(null);
      setReplayPlaying(false);
    } else if (bars.length > 30) {
      setReplayIndex(Math.max(25, Math.floor(bars.length * 0.65)));
      setReplayPlaying(true);
    }
  }, [replayIndex, bars.length]);

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (!enhancedEffects) return;
      const nx = (event.clientX / window.innerWidth) * 2 - 1;
      const ny = (event.clientY / window.innerHeight) * 2 - 1;
      setParallax({
        x: clampParallaxOffset(nx, 14),
        y: clampParallaxOffset(ny, 8),
      });
    },
    [enhancedEffects]
  );

  const handlePointerLeave = useCallback(() => {
    setParallax({ x: 0, y: 0 });
  }, []);

  const formattedBalance = formatUsdBalance(balance);

  return (
    <div
      data-system={systemId}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="relative w-screen h-screen overflow-hidden flex items-center justify-center p-2 sm:p-3.5"
    >
      <NatureBackdrop
        config={config}
        parallaxX={parallax.x}
        parallaxY={parallax.y}
        enhancedEffects={enhancedEffects}
      />

      {/* Desktop View (>= 640px) */}
      <main
        className="hidden sm:flex relative z-10 w-full h-full flex-col justify-between gap-2 overflow-hidden rounded-[24px] sm:rounded-[28px] p-3 sm:p-4 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{
          background: enhancedEffects
            ? 'linear-gradient(155deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.04) 55%, rgba(255,255,255,0.1) 100%)'
            : 'rgba(255, 255, 255, 0.06)',
          border: '1px solid rgba(255, 255, 255, 0.44)',
          boxShadow: enhancedEffects
            ? '0 28px 70px -16px rgba(10, 26, 44, 0.25), inset 0 1.5px 1px rgba(255, 255, 255, 0.65), inset 0 -1px 1px rgba(255, 255, 255, 0.22)'
            : '0 16px 40px -12px rgba(10, 26, 44, 0.18)',
        }}
      >
        {/* Top Row: Pure-White iPhone Capsule + Prominent USD Balance + Compact 40%-reduced Chart Toolbar */}
        <header className="relative z-30 flex items-start justify-between gap-2 w-full shrink-0">
          <div className="flex items-start gap-2.5">
            <TopLeftGlassMenu
              enhancedEffects={enhancedEffects}
              onToggleEnhancedEffects={setEnhancedEffects}
              liveTickerEnabled={liveTickerEnabled}
              onToggleLiveTicker={setLiveTickerEnabled}
              viewMode={viewMode}
              onToggleViewMode={setViewMode}
            />

            {viewMode === 'chart' && (
              <div className="flex items-center gap-2 pt-0.5">
                <div
                  data-testid="live-balance"
                  aria-label={`Canlı Bakiye ${formattedBalance}`}
                  className="font-wide-custom tabular-nums text-xl lg:text-2xl font-extrabold tracking-tight leading-none whitespace-nowrap"
                  style={{
                    backgroundImage: config.balanceGradient,
                    WebkitBackgroundClip: 'text',
                    backgroundClip: 'text',
                    color: 'transparent',
                    WebkitTextStroke: '0.8px rgba(15, 23, 42, 0.35)',
                    filter:
                      'drop-shadow(0 3px 10px rgba(10,26,44,0.52)) drop-shadow(0 1px 3px rgba(10,26,44,0.4))',
                  }}
                >
                  {formattedBalance}
                </div>

                {quote && (
                  <div
                    className="px-2 py-1 rounded-[10px] border border-white/75 flex items-center gap-1.5 text-[9.5px] font-bold text-slate-900 whitespace-nowrap"
                    style={{
                      background: 'rgba(255, 255, 255, 0.84)',
                      backdropFilter: 'blur(10px)',
                      WebkitBackdropFilter: 'blur(10px)',
                    }}
                  >
                    <span className="text-slate-500">{currentInstrument.provider}</span>
                    <span>
                      Alış {quote.ask.toFixed(currentInstrument.decimals)}
                    </span>
                    <span className="text-rose-700">
                      Satış {quote.bid.toFixed(currentInstrument.decimals)}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded-[6px] ${
                        quote.changePct >= 0
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {quote.changePct >= 0 ? '+' : ''}
                      {quote.changePct}%
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 40%-reduced Translucent Chart Controls */}
          {viewMode === 'chart' && (
            <div className="flex flex-wrap items-center justify-end gap-1 min-w-0">
              {/* Symbol / Provider Picker */}
              <div
                className="inline-flex items-center p-0.5 rounded-[12px] border border-white/85"
                style={{
                  background: 'rgba(255, 255, 255, 0.88)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                }}
              >
                <select
                  aria-label="Piyasa enstrümanı seç"
                  data-testid="instrument-select"
                  value={instrumentId}
                  onChange={(e) => setInstrumentId(e.target.value)}
                  className="px-2 py-1 rounded-[10px] bg-transparent text-[10px] font-extrabold text-slate-900 cursor-pointer focus:outline-none"
                >
                  {instruments.map((inst) => (
                    <option key={inst.id} value={inst.id}>
                      {inst.provider} · {inst.displaySymbol}
                    </option>
                  ))}
                </select>
              </div>

              {/* Timeframes */}
              <div
                role="group"
                aria-label="Zaman Dilimi"
                className="inline-flex items-center gap-0.5 p-0.5 rounded-[12px] border border-white/85"
                style={{
                  background: 'rgba(255, 255, 255, 0.86)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                }}
              >
                {TIMEFRAMES.map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    aria-pressed={timeframe === tf}
                    onClick={() => setTimeframe(tf)}
                    className={`px-1.5 py-1 rounded-[8px] text-[9.5px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      timeframe === tf
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-800 hover:bg-white'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>

              {/* Candle Type */}
              <div
                role="group"
                aria-label="Mum Tipi"
                className="inline-flex items-center gap-0.5 p-0.5 rounded-[12px] border border-white/85"
                style={{
                  background: 'rgba(255, 255, 255, 0.86)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                }}
              >
                {CANDLE_STYLES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    aria-pressed={candleStyle === st.id}
                    onClick={() => setCandleStyle(st.id)}
                    className={`px-1.5 py-1 rounded-[8px] text-[9.5px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      candleStyle === st.id
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-800 hover:bg-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {/* Pro Tools: 100+ Indicators, Order Flow, Pine/JS, Replay */}
              <div
                className="inline-flex items-center gap-0.5 p-0.5 rounded-[12px] border border-white/85"
                style={{
                  background: 'rgba(255, 255, 255, 0.88)',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setShowIndicatorsModal(true)}
                  className="px-2 py-1 rounded-[8px] bg-slate-900 text-white text-[9.5px] font-bold whitespace-nowrap flex items-center gap-1 cursor-pointer hover:bg-slate-800"
                >
                  <Sliders className="w-2.5 h-2.5" aria-hidden="true" />
                  <span>İndikatör ({activeIndicators.length})</span>
                </button>

                <button
                  type="button"
                  aria-pressed={showOrderFlow}
                  onClick={() => setShowOrderFlow((prev) => !prev)}
                  className={`px-2 py-1 rounded-[8px] text-[9.5px] font-bold whitespace-nowrap flex items-center gap-1 cursor-pointer ${
                    showOrderFlow
                      ? 'bg-slate-900 text-white'
                      : 'text-slate-800 hover:bg-white'
                  }`}
                >
                  <Layers className="w-2.5 h-2.5" aria-hidden="true" />
                  <span>Order Flow</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowScriptModal(true)}
                  className={`px-2 py-1 rounded-[8px] text-[9.5px] font-bold whitespace-nowrap flex items-center gap-1 cursor-pointer ${
                    scriptEnabled
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-800 hover:bg-white'
                  }`}
                >
                  <Code2 className="w-2.5 h-2.5" aria-hidden="true" />
                  <span>Pine / JS</span>
                </button>

                <button
                  type="button"
                  aria-pressed={replayIndex !== null}
                  onClick={handleToggleReplay}
                  className={`px-1.5 py-1 rounded-[8px] text-[9.5px] font-bold whitespace-nowrap flex items-center gap-1 cursor-pointer ${
                    replayIndex !== null
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-800 hover:bg-white'
                  }`}
                >
                  {replayIndex !== null ? (
                    <Square className="w-2.5 h-2.5" aria-hidden="true" />
                  ) : (
                    <Play className="w-2.5 h-2.5" aria-hidden="true" />
                  )}
                  <span>Tekrar</span>
                </button>
              </div>
            </div>
          )}
        </header>

        {/* Main Workspace */}
        {viewMode === 'focus' ? (
          <BalanceDisplay
            balance={balance}
            config={config}
            enhancedEffects={enhancedEffects}
          />
        ) : (
          <div className="relative flex-1 min-h-0 flex items-stretch gap-2 w-full">
            <DrawingToolbar
              activeTool={activeTool}
              onSelectTool={setActiveTool}
              drawingCount={drawings.length}
              onUndo={() => setDrawings((prev) => prev.slice(0, -1))}
              onClearAll={() => setDrawings([])}
            />

            <div className="relative flex-1 min-w-0 flex flex-col gap-1.5">
              {isLoading && bars.length === 0 ? (
                <div className="flex-1 rounded-[20px] border border-white/45 flex items-center justify-center text-white text-sm font-bold">
                  Piyasa verileri yükleniyor...
                </div>
              ) : (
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
                  activeTool={activeTool}
                  drawings={drawings}
                  onAddDrawing={(d) => setDrawings((prev) => [...prev, d])}
                  onToolComplete={() => setActiveTool('cursor')}
                  replayIndex={replayIndex}
                />
              )}

              {/* Compact Bar Replay Bar */}
              {replayIndex !== null && (
                <div className="self-center px-3 py-1 rounded-[14px] bg-slate-900/85 border border-white/30 text-white text-[10px] font-bold flex items-center gap-2">
                  <span>
                    Bar Tekrarı: {replayIndex} / {bars.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setReplayIndex((p) => (p !== null ? Math.max(15, p - 1) : null))
                    }
                    aria-label="Bir bar geri"
                    className="p-1 rounded bg-white/15 hover:bg-white/25 cursor-pointer"
                  >
                    <ChevronLeft className="w-3 h-3" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setReplayPlaying((p) => !p)}
                    className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 cursor-pointer"
                  >
                    {replayPlaying ? 'Duraklat' : 'Yürüt'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setReplayIndex((p) =>
                        p !== null ? Math.min(bars.length, p + 1) : null
                      )
                    }
                    aria-label="Bir bar ileri"
                    className="p-1 rounded bg-white/15 hover:bg-white/25 cursor-pointer"
                  >
                    <ChevronRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <OrderFlowPanel
              isOpen={showOrderFlow}
              onClose={() => setShowOrderFlow(false)}
              orderFlow={orderFlow}
              quote={quote}
              macro={macro}
              decimals={currentInstrument.decimals}
              onSelectInstrumentId={(id) => setInstrumentId(id)}
            />
          </div>
        )}

        {/* Bottom Row: 40%-reduced Sistem 1/2 + 24/7 Voice & Active Indicator Chips & Live Clock */}
        <footer className="flex items-end justify-between gap-2 w-full shrink-0">
          <SystemControls
            activeSystem={systemId}
            onSelectSystem={setSystemId}
            viewMode={viewMode}
            onSelectViewMode={setViewMode}
            isListening={isListening}
            userPaused={userPaused}
            voiceNote={voiceNote}
            onToggleVoice={toggleVoiceRecognition}
          />

          {viewMode === 'chart' && (
            <div className="origin-bottom scale-[0.72] hidden md:flex flex-wrap items-center justify-center gap-1 max-w-md">
              {activeIndicators.map((ind) => {
                const def = findIndicatorById(ind.id);
                if (!def) return null;
                return (
                  <button
                    key={ind.id}
                    type="button"
                    onClick={() => handleToggleIndicator(ind.id, def.defaultParams)}
                    className="px-2 py-1 rounded-[10px] bg-white/80 hover:bg-white text-slate-900 border border-white text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <span>{def.shortName}</span>
                    <X className="w-2.5 h-2.5 text-slate-500" aria-hidden="true" />
                  </button>
                );
              })}
              {scriptEnabled && scriptResult && !scriptResult.error && (
                <button
                  type="button"
                  onClick={() => setShowScriptModal(true)}
                  className="px-2 py-1 rounded-[10px] bg-emerald-600/90 text-white text-[10px] font-bold cursor-pointer"
                >
                  {scriptResult.title}
                  {scriptResult.backtest
                    ? ` (${scriptResult.backtest.netProfitPct}%)`
                    : ''}
                </button>
              )}
              <span className="px-2 py-1 rounded-[10px] bg-slate-900/65 text-white/90 text-[10px] font-bold">
                {sourceMode === 'live' ? 'Canlı Veri' : 'Yedek Akış'}
              </span>
            </div>
          )}

          <LiveClock config={config} />
        </footer>
      </main>

      {/* Dedicated Mobile System (< 640px only) */}
      <MobileInterface
        systemId={systemId}
        onSelectSystem={setSystemId}
        viewMode={viewMode}
        onSelectViewMode={setViewMode}
        config={config}
        balance={balance}
        enhancedEffects={enhancedEffects}
        onToggleEnhancedEffects={setEnhancedEffects}
        liveTickerEnabled={liveTickerEnabled}
        onToggleLiveTicker={setLiveTickerEnabled}
        isListening={isListening}
        userPaused={userPaused}
        voiceNote={voiceNote}
        onToggleVoice={toggleVoiceRecognition}
        instruments={instruments}
        currentInstrument={currentInstrument}
        instrumentId={instrumentId}
        onSelectInstrument={setInstrumentId}
        timeframe={timeframe}
        onSelectTimeframe={setTimeframe}
        candleStyle={candleStyle}
        onSelectCandleStyle={setCandleStyle}
        bars={bars}
        orderFlow={orderFlow}
        showOrderFlow={showOrderFlow}
        onToggleOrderFlow={() => setShowOrderFlow((p) => !p)}
        activeIndicators={activeIndicators}
        onOpenIndicators={() => setShowIndicatorsModal(true)}
        onOpenScript={() => setShowScriptModal(true)}
        scriptResult={scriptResult}
      />

      {/* Shared Modals for Both Desktop & Mobile */}
      <IndicatorModal
        isOpen={showIndicatorsModal}
        onClose={() => setShowIndicatorsModal(false)}
        activeIndicators={activeIndicators}
        onToggleIndicator={handleToggleIndicator}
        onUpdateParam={handleUpdateIndicatorParam}
      />

      <ScriptEditorModal
        isOpen={showScriptModal}
        onClose={() => setShowScriptModal(false)}
        scriptCode={scriptCode}
        scriptMode={scriptMode}
        onChangeCode={setScriptCode}
        onChangeMode={setScriptMode}
        onRunScript={handleRunScript}
        onClearScript={handleClearScript}
        scriptResult={scriptResult}
      />
    </div>
  );
}
