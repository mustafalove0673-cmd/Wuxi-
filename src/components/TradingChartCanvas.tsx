import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AreaSeries,
  BarSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  IChartApi,
  ISeriesApi,
  LineSeries,
  SeriesMarker,
  SeriesType,
  Time,
  createChart,
  createSeriesMarkers,
} from 'lightweight-charts';
import type { CandleStyle, OhlcvBar } from '../types/market';
import type { ActiveIndicator } from '../indicators/catalog';
import { findIndicatorById } from '../indicators/catalog';
import { heikinAshi } from '../indicators/math';
import type { OrderFlowSummary } from '../indicators/orderFlow';
import type { ScriptExecutionResult } from '../scripting/pineTranspiler';
import type { ChartDrawing, DrawingToolType } from '../utils/drawingMath';
import type { SystemId } from '../utils/themeState';
import { DrawingOverlay } from './DrawingOverlay';

interface TradingChartCanvasProps {
  bars: OhlcvBar[];
  candleStyle: CandleStyle;
  decimals: number;
  pipSize: number;
  systemId: SystemId;
  activeIndicators: ActiveIndicator[];
  orderFlow: OrderFlowSummary | null;
  showOrderFlow: boolean;
  scriptResult: ScriptExecutionResult | null;
  activeTool: DrawingToolType;
  drawings: ChartDrawing[];
  onAddDrawing: (d: ChartDrawing) => void;
  onToolComplete: () => void;
  replayIndex: number | null;
  compact?: boolean;
}

interface CrosshairInfo {
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export const TradingChartCanvas: React.FC<TradingChartCanvasProps> = ({
  bars,
  candleStyle,
  decimals,
  pipSize,
  systemId,
  activeIndicators,
  orderFlow,
  showOrderFlow,
  scriptResult,
  activeTool,
  drawings,
  onAddDrawing,
  onToolComplete,
  replayIndex,
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const mainSeriesRef = useRef<ISeriesApi<SeriesType, Time> | null>(null);
  const extraSeriesRef = useRef<Array<ISeriesApi<SeriesType, Time>>>([]);
  const [chartState, setChartState] = useState<{
    chart: IChartApi | null;
    series: ISeriesApi<SeriesType, Time> | null;
  }>({ chart: null, series: null });
  const [renderVersion, setRenderVersion] = useState(0);
  const [hoverBar, setHoverBar] = useState<CrosshairInfo | null>(null);

  const visibleBars = useMemo(() => {
    if (replayIndex === null || replayIndex >= bars.length) return bars;
    return bars.slice(0, Math.max(10, replayIndex));
  }, [bars, replayIndex]);

  const displayBars = useMemo(() => {
    if (candleStyle === 'heikin') {
      return heikinAshi(visibleBars);
    }
    return visibleBars;
  }, [visibleBars, candleStyle]);

  const latestBar = visibleBars[visibleBars.length - 1] ?? null;
  const shownOhlcv: CrosshairInfo | null = hoverBar ?? latestBar;

  // Create chart once & handle ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const chart = createChart(el, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: systemId === '2' ? 'rgba(241, 245, 249, 0.92)' : 'rgba(15, 23, 42, 0.88)',
        fontFamily: 'Syne, sans-serif',
        fontSize: compact ? 10 : 11,
      },
      grid: {
        vertLines: { color: 'rgba(255, 255, 255, 0.14)' },
        horzLines: { color: 'rgba(255, 255, 255, 0.14)' },
      },
      crosshair: {
        mode: CrosshairMode.Normal,
        vertLine: {
          color: 'rgba(255, 255, 255, 0.55)',
          labelBackgroundColor: '#0F172A',
        },
        horzLine: {
          color: 'rgba(255, 255, 255, 0.55)',
          labelBackgroundColor: '#0F172A',
        },
      },
      rightPriceScale: {
        borderColor: 'rgba(255, 255, 255, 0.35)',
        scaleMargins: { top: 0.08, bottom: 0.08 },
      },
      timeScale: {
        borderColor: 'rgba(255, 255, 255, 0.35)',
        timeVisible: true,
        secondsVisible: false,
      },
      handleScroll: { mouseWheel: true, pressedMouseMove: true },
      handleScale: { axisPressedMouseMove: true, mouseWheel: true, pinch: true },
    });

    chartRef.current = chart;

    const bump = () => setRenderVersion((v) => v + 1);
    chart.timeScale().subscribeVisibleLogicalRangeChange(bump);

    const resizeObs = new ResizeObserver(() => {
      bump();
    });
    resizeObs.observe(el);

    return () => {
      resizeObs.disconnect();
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(bump);
      chart.remove();
      chartRef.current = null;
      mainSeriesRef.current = null;
      extraSeriesRef.current = [];
      setChartState({ chart: null, series: null });
    };
  }, [compact]);

  // Update theme colors when Sistem 1 / Sistem 2 switches
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    chart.applyOptions({
      layout: {
        textColor: systemId === '2' ? 'rgba(248, 250, 252, 0.94)' : 'rgba(15, 23, 42, 0.9)',
      },
      grid: {
        vertLines: {
          color: systemId === '2' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.18)',
        },
        horzLines: {
          color: systemId === '2' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(255, 255, 255, 0.18)',
        },
      },
    });
  }, [systemId]);

  // Rebuild series whenever data, candle style, indicators, or scripts change
  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;

    // Clear existing series and extra panes safely
    for (const s of extraSeriesRef.current) {
      try {
        chart.removeSeries(s);
      } catch {
        // Ignore already removed series
      }
    }
    extraSeriesRef.current = [];

    if (mainSeriesRef.current) {
      try {
        chart.removeSeries(mainSeriesRef.current);
      } catch {
        // Ignore
      }
      mainSeriesRef.current = null;
    }

    const panes = chart.panes();
    for (let idx = panes.length - 1; idx >= 1; idx--) {
      try {
        chart.removePane(idx);
      } catch {
        // Ignore
      }
    }

    const priceFormat = {
      type: 'price' as const,
      precision: decimals,
      minMove: Number(Math.pow(10, -decimals).toFixed(decimals)),
    };

    let mainSeries: ISeriesApi<SeriesType, Time>;
    if (candleStyle === 'area') {
      mainSeries = chart.addSeries(AreaSeries, {
        lineColor: '#38BDF8',
        topColor: 'rgba(56, 189, 248, 0.36)',
        bottomColor: 'rgba(56, 189, 248, 0.02)',
        lineWidth: 2,
        priceFormat,
      });
      mainSeries.setData(
        displayBars.map((b) => ({ time: b.time as Time, value: b.close }))
      );
    } else if (candleStyle === 'bars') {
      mainSeries = chart.addSeries(BarSeries, {
        upColor: '#10B981',
        downColor: '#EF4444',
        priceFormat,
      });
      mainSeries.setData(
        displayBars.map((b) => ({
          time: b.time as Time,
          open: b.open,
          high: b.high,
          low: b.low,
          close: b.close,
        }))
      );
    } else {
      const isHollow = candleStyle === 'hollow';
      mainSeries = chart.addSeries(CandlestickSeries, {
        upColor: isHollow ? 'transparent' : '#10B981',
        downColor: '#EF4444',
        borderUpColor: '#10B981',
        borderDownColor: '#EF4444',
        wickUpColor: '#10B981',
        wickDownColor: '#EF4444',
        priceFormat,
      });
      mainSeries.setData(
        displayBars.map((b) => ({
          time: b.time as Time,
          open: b.open,
          high: b.high,
          low: b.low,
          close: b.close,
        }))
      );
    }

    mainSeriesRef.current = mainSeries;

    // Crosshair hover OHLCV readout
    const barByTime = new Map<number, OhlcvBar>();
    for (const b of visibleBars) {
      barByTime.set(b.time, b);
    }
    const onCrosshair = (param: { time?: Time }) => {
      if (param.time === undefined) {
        setHoverBar(null);
        return;
      }
      const match = barByTime.get(Number(param.time));
      if (match) {
        setHoverBar({
          open: match.open,
          high: match.high,
          low: match.low,
          close: match.close,
          volume: match.volume,
        });
      }
    };
    chart.subscribeCrosshairMove(onCrosshair);

    // Add active indicators
    let nextPaneIndex = 1;
    for (const active of activeIndicators) {
      if (!active.visible) continue;
      const def = findIndicatorById(active.id);
      if (!def) continue;
      const plots = def.compute(visibleBars, active.params);
      const targetPane = def.placement === 'overlay' ? 0 : nextPaneIndex++;
      if (targetPane > 0) {
        try {
          const p = chart.addPane();
          p.setHeight(compact ? 62 : 92);
        } catch {
          // addSeries paneIndex creates pane if needed
        }
      }

      for (const plot of plots) {
        const seriesData = visibleBars
          .map((b, idx) => {
            const val = plot.values[idx];
            if (val === null || !Number.isFinite(val)) return null;
            return {
              time: b.time as Time,
              value: val,
              ...(plot.kind === 'histogram'
                ? { color: val >= 0 ? 'rgba(16,185,129,0.75)' : 'rgba(239,68,68,0.75)' }
                : {}),
            };
          })
          .filter((d): d is { time: Time; value: number; color?: string } => d !== null);

        if (seriesData.length === 0) continue;

        if (plot.kind === 'histogram') {
          const hs = chart.addSeries(
            HistogramSeries,
            {
              color: plot.color,
              priceLineVisible: false,
              lastValueVisible: false,
            },
            targetPane
          );
          hs.setData(seriesData);
          extraSeriesRef.current.push(hs);
        } else {
          const ls = chart.addSeries(
            LineSeries,
            {
              color: plot.color,
              lineWidth: (plot.lineWidth === 1 ? 1 : 2) as 1 | 2,
              priceLineVisible: false,
              lastValueVisible: true,
              title: plot.label,
            },
            targetPane
          );
          ls.setData(seriesData);
          extraSeriesRef.current.push(ls);
        }
      }
    }

    // Add Pine / JS script plots + Buy/Sell markers
    if (scriptResult && !scriptResult.error) {
      let scriptPane: number | null = null;
      for (const sPlot of scriptResult.plots) {
        let paneIdx = 0;
        if (!sPlot.overlay) {
          if (scriptPane === null) {
            scriptPane = nextPaneIndex++;
            try {
              const p = chart.addPane();
              p.setHeight(compact ? 62 : 88);
            } catch {
              // Auto-created
            }
          }
          paneIdx = scriptPane;
        }
        const seriesData = visibleBars
          .map((b, idx) => {
            const val = sPlot.values[idx];
            if (val === null || !Number.isFinite(val)) return null;
            return { time: b.time as Time, value: val };
          })
          .filter((d): d is { time: Time; value: number } => d !== null);

        if (seriesData.length > 0) {
          const ls = chart.addSeries(
            LineSeries,
            {
              color: sPlot.color,
              lineWidth: (sPlot.lineWidth === 1 ? 1 : 2) as 1 | 2,
              priceLineVisible: false,
              title: sPlot.title,
            },
            paneIdx
          );
          ls.setData(seriesData);
          extraSeriesRef.current.push(ls);
        }
      }

      if (scriptResult.markers.length > 0) {
        const sortedMarkers: SeriesMarker<Time>[] = [...scriptResult.markers]
          .sort((a, b) => a.time - b.time)
          .map((m) => ({
            time: m.time as Time,
            position: m.side === 'buy' ? 'belowBar' : 'aboveBar',
            color: m.side === 'buy' ? '#10B981' : '#EF4444',
            shape: m.side === 'buy' ? 'arrowUp' : 'arrowDown',
            text: m.label,
          }));
        createSeriesMarkers(mainSeries, sortedMarkers);
      }
    }

    chart.timeScale().fitContent();
    setChartState({ chart, series: mainSeries });
    setRenderVersion((v) => v + 1);

    return () => {
      chart.unsubscribeCrosshairMove(onCrosshair);
    };
  }, [displayBars, visibleBars, candleStyle, decimals, activeIndicators, scriptResult, compact]);

  // Compute pixel geometry for Order Flow Volume Profile + POC/VAH/VAL + FVG overlay
  const orderFlowVisuals = useMemo(() => {
    void renderVersion;
    if (!showOrderFlow || !orderFlow || !chartState.series) return null;
    const series = chartState.series;
    const maxVol = Math.max(
      1,
      ...orderFlow.profile.map((b) => b.totalVolume)
    );
    const pocY = series.priceToCoordinate(orderFlow.poc);
    const vahY = series.priceToCoordinate(orderFlow.vah);
    const valY = series.priceToCoordinate(orderFlow.val);

    const profileRows = orderFlow.profile
      .map((bucket) => {
        const yTop = series.priceToCoordinate(bucket.priceHigh);
        const yBot = series.priceToCoordinate(bucket.priceLow);
        if (yTop === null || yBot === null) return null;
        const h = Math.max(2, Math.abs(Number(yBot) - Number(yTop)) - 1);
        const widthPct = (bucket.totalVolume / maxVol) * 14;
        const buyPct =
          bucket.totalVolume > 0 ? bucket.buyVolume / bucket.totalVolume : 0.5;
        return {
          key: bucket.priceMid,
          y: Math.min(Number(yTop), Number(yBot)),
          h,
          widthPct,
          buyPct,
          isPoc: Math.abs(bucket.priceMid - orderFlow.poc) < 1e-9,
        };
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    const fvgs = orderFlow.fvgZones
      .filter((z) => !z.mitigated)
      .slice(-4)
      .map((z, idx) => {
        const yTop = series.priceToCoordinate(z.top);
        const yBot = series.priceToCoordinate(z.bottom);
        const xStart = chartState.chart?.timeScale().timeToCoordinate(z.startTime as Time);
        if (yTop === null || yBot === null) return null;
        return {
          key: `${z.startTime}-${idx}`,
          type: z.type,
          y: Math.min(Number(yTop), Number(yBot)),
          h: Math.max(3, Math.abs(Number(yBot) - Number(yTop))),
          xStart: xStart !== null && xStart !== undefined ? Math.max(0, Number(xStart)) : 0,
        };
      })
      .filter((f): f is NonNullable<typeof f> => f !== null);

    return {
      pocY: pocY !== null ? Number(pocY) : null,
      vahY: vahY !== null ? Number(vahY) : null,
      valY: valY !== null ? Number(valY) : null,
      profileRows,
      fvgs,
    };
  }, [showOrderFlow, orderFlow, chartState, renderVersion]);

  const isUp = shownOhlcv ? shownOhlcv.close >= shownOhlcv.open : true;

  return (
    <div
      data-testid="trading-chart-container"
      className="relative flex-1 w-full h-full min-h-[220px] rounded-[20px] overflow-hidden border border-white/45"
      style={{
        background:
          systemId === '2'
            ? 'rgba(10, 20, 34, 0.24)'
            : 'rgba(255, 255, 255, 0.14)',
        boxShadow: 'inset 0 1px 1px rgba(255, 255, 255, 0.45)',
      }}
    >
      {/* Live OHLCV Crosshair HUD */}
      {shownOhlcv && (
        <div
          data-testid="chart-ohlcv-hud"
          className="pointer-events-none absolute top-2 left-2.5 z-10 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 px-2.5 py-1 rounded-[12px] border border-white/55 text-[10px] font-bold tracking-tight"
          style={{
            background: 'rgba(255, 255, 255, 0.72)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            color: '#0F172A',
          }}
        >
          <span>A {shownOhlcv.open.toFixed(decimals)}</span>
          <span>Y {shownOhlcv.high.toFixed(decimals)}</span>
          <span>D {shownOhlcv.low.toFixed(decimals)}</span>
          <span className={isUp ? 'text-emerald-700' : 'text-rose-700'}>
            K {shownOhlcv.close.toFixed(decimals)}
          </span>
          {!compact && (
            <span className="text-slate-600">
              H {Math.round(shownOhlcv.volume).toLocaleString('en-US')}
            </span>
          )}
        </div>
      )}

      {/* Order Flow SVG Layer (Volume Profile + POC/VAH/VAL + FVG) */}
      {orderFlowVisuals && (
        <svg
          data-testid="orderflow-chart-overlay"
          className="pointer-events-none absolute inset-0 w-full h-full z-10"
        >
          {orderFlowVisuals.fvgs.map((fvg) => (
            <rect
              key={fvg.key}
              x={fvg.xStart}
              y={fvg.y}
              width="88%"
              height={fvg.h}
              fill={
                fvg.type === 'bullish'
                  ? 'rgba(16, 185, 129, 0.14)'
                  : 'rgba(239, 68, 68, 0.14)'
              }
              stroke={
                fvg.type === 'bullish'
                  ? 'rgba(16, 185, 129, 0.55)'
                  : 'rgba(239, 68, 68, 0.55)'
              }
              strokeWidth={0.8}
              strokeDasharray="3 3"
            />
          ))}

          {orderFlowVisuals.profileRows.map((row) => (
            <g key={row.key}>
              <rect
                x={`${86 - row.widthPct}%`}
                y={row.y}
                width={`${row.widthPct}%`}
                height={row.h}
                rx={1.5}
                fill={
                  row.isPoc
                    ? 'rgba(250, 204, 21, 0.72)'
                    : row.buyPct >= 0.5
                      ? 'rgba(16, 185, 129, 0.42)'
                      : 'rgba(239, 68, 68, 0.42)'
                }
              />
            </g>
          ))}

          {orderFlowVisuals.pocY !== null && orderFlow && (
            <g>
              <line
                x1={0}
                x2="88%"
                y1={orderFlowVisuals.pocY}
                y2={orderFlowVisuals.pocY}
                stroke="#FACC15"
                strokeWidth={1.4}
                strokeDasharray="5 3"
              />
              <text
                x={10}
                y={orderFlowVisuals.pocY - 4}
                fill="#FEF08A"
                fontSize={9}
                fontWeight="800"
              >
                POC {orderFlow.poc.toFixed(decimals)}
              </text>
            </g>
          )}
          {orderFlowVisuals.vahY !== null && (
            <line
              x1="45%"
              x2="88%"
              y1={orderFlowVisuals.vahY}
              y2={orderFlowVisuals.vahY}
              stroke="rgba(56,189,248,0.7)"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          )}
          {orderFlowVisuals.valY !== null && (
            <line
              x1="45%"
              x2="88%"
              y1={orderFlowVisuals.valY}
              y2={orderFlowVisuals.valY}
              stroke="rgba(56,189,248,0.7)"
              strokeWidth={1}
              strokeDasharray="3 3"
            />
          )}
        </svg>
      )}

      {/* Interactive Drawings SVG Layer */}
      <DrawingOverlay
        chart={chartState.chart}
        mainSeries={chartState.series}
        activeTool={activeTool}
        drawings={drawings}
        onAddDrawing={onAddDrawing}
        onToolComplete={onToolComplete}
        pipSize={pipSize}
        decimals={decimals}
        renderVersion={renderVersion}
      />

      {/* Lightweight Charts transparent mount point */}
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
};
