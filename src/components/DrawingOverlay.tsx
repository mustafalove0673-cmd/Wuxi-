import React, { useMemo, useRef, useState } from 'react';
import type { IChartApi, ISeriesApi, SeriesType, Time } from 'lightweight-charts';
import {
  ChartDrawing,
  ChartPoint,
  DrawingToolType,
  computeFibonacciPrices,
  computeMeasureStats,
  computePositionStats,
} from '../utils/drawingMath';

interface DrawingOverlayProps {
  chart: IChartApi | null;
  mainSeries: ISeriesApi<SeriesType, Time> | null;
  activeTool: DrawingToolType;
  drawings: ChartDrawing[];
  onAddDrawing: (drawing: ChartDrawing) => void;
  onToolComplete: () => void;
  pipSize: number;
  decimals: number;
  renderVersion: number;
}

const TOOL_COLORS: Record<Exclude<DrawingToolType, 'cursor'>, string> = {
  trendline: '#38BDF8',
  hline: '#FACC15',
  fib: '#C084FC',
  rect: '#22D3EE',
  long: '#22C55E',
  short: '#EF4444',
  measure: '#F8FAFC',
};

export const DrawingOverlay: React.FC<DrawingOverlayProps> = ({
  chart,
  mainSeries,
  activeTool,
  drawings,
  onAddDrawing,
  onToolComplete,
  pipSize,
  decimals,
  renderVersion,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [draftStart, setDraftStart] = useState<ChartPoint | null>(null);
  const [draftEnd, setDraftEnd] = useState<ChartPoint | null>(null);

  const clientToPoint = (clientX: number, clientY: number): ChartPoint | null => {
    if (!chart || !mainSeries || !svgRef.current) return null;
    const rect = svgRef.current.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const timeVal = chart.timeScale().coordinateToTime(x);
    const priceVal = mainSeries.coordinateToPrice(y);
    if (timeVal === null || priceVal === null) return null;
    const tNum = typeof timeVal === 'number' ? timeVal : Number(timeVal);
    if (!Number.isFinite(tNum) || !Number.isFinite(priceVal)) return null;
    return { time: tNum, price: Number(priceVal) };
  };

  const pointToXY = (pt: ChartPoint): { x: number; y: number } | null => {
    if (!chart || !mainSeries) return null;
    const x = chart.timeScale().timeToCoordinate(pt.time as Time);
    const y = mainSeries.priceToCoordinate(pt.price);
    if (x === null || y === null) return null;
    return { x: Number(x), y: Number(y) };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activeTool === 'cursor') return;
    const pt = clientToPoint(e.clientX, e.clientY);
    if (!pt) return;

    if (activeTool === 'hline') {
      onAddDrawing({
        id: `draw-${Date.now()}`,
        tool: 'hline',
        p1: pt,
        p2: pt,
        color: TOOL_COLORS.hline,
      });
      onToolComplete();
      return;
    }

    if (!draftStart) {
      setDraftStart(pt);
      setDraftEnd(pt);
    } else {
      onAddDrawing({
        id: `draw-${Date.now()}`,
        tool: activeTool,
        p1: draftStart,
        p2: pt,
        color: TOOL_COLORS[activeTool],
      });
      setDraftStart(null);
      setDraftEnd(null);
      onToolComplete();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activeTool === 'cursor' || !draftStart) return;
    const pt = clientToPoint(e.clientX, e.clientY);
    if (pt) setDraftEnd(pt);
  };

  const allItems = useMemo(() => {
    void renderVersion;
    const list: ChartDrawing[] = [...drawings];
    if (activeTool !== 'cursor' && draftStart && draftEnd) {
      list.push({
        id: 'draft-preview',
        tool: activeTool,
        p1: draftStart,
        p2: draftEnd,
        color: TOOL_COLORS[activeTool],
      });
    }
    return list;
  }, [drawings, activeTool, draftStart, draftEnd, renderVersion]);

  const isInteractive = activeTool !== 'cursor';

  return (
    <svg
      ref={svgRef}
      data-testid="chart-drawing-overlay"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      className={`absolute inset-0 w-full h-full z-20 ${
        isInteractive ? 'pointer-events-auto cursor-crosshair' : 'pointer-events-none'
      }`}
    >
      {allItems.map((item) => {
        const c1 = pointToXY(item.p1);
        const c2 = pointToXY(item.p2);
        if (!c1) return null;

        if (item.tool === 'hline') {
          return (
            <g key={item.id}>
              <line
                x1={0}
                x2="100%"
                y1={c1.y}
                y2={c1.y}
                stroke={item.color}
                strokeWidth={1.5}
                strokeDasharray="6 4"
              />
              <rect
                x={8}
                y={c1.y - 10}
                width={72}
                height={18}
                rx={6}
                fill="rgba(15,23,42,0.78)"
                stroke="rgba(255,255,255,0.45)"
              />
              <text
                x={14}
                y={c1.y + 3}
                fill="#FACC15"
                fontSize={10}
                fontWeight="700"
              >
                {item.p1.price.toFixed(decimals)}
              </text>
            </g>
          );
        }

        if (!c2) return null;

        if (item.tool === 'trendline') {
          return (
            <g key={item.id}>
              <line
                x1={c1.x}
                y1={c1.y}
                x2={c2.x}
                y2={c2.y}
                stroke={item.color}
                strokeWidth={2}
              />
              <circle cx={c1.x} cy={c1.y} r={3.5} fill="#FFFFFF" stroke={item.color} strokeWidth={1.5} />
              <circle cx={c2.x} cy={c2.y} r={3.5} fill="#FFFFFF" stroke={item.color} strokeWidth={1.5} />
            </g>
          );
        }

        if (item.tool === 'rect') {
          const rx = Math.min(c1.x, c2.x);
          const ry = Math.min(c1.y, c2.y);
          const rw = Math.max(4, Math.abs(c2.x - c1.x));
          const rh = Math.max(4, Math.abs(c2.y - c1.y));
          return (
            <rect
              key={item.id}
              x={rx}
              y={ry}
              width={rw}
              height={rh}
              rx={4}
              fill="rgba(34, 211, 238, 0.14)"
              stroke={item.color}
              strokeWidth={1.5}
            />
          );
        }

        if (item.tool === 'fib') {
          const levels = computeFibonacciPrices(item.p1.price, item.p2.price);
          const leftX = Math.min(c1.x, c2.x);
          const rightX = Math.max(c1.x, c2.x, leftX + 120);
          return (
            <g key={item.id}>
              {levels.map((lvl) => {
                const ly = mainSeries?.priceToCoordinate(lvl.price);
                if (ly === null || ly === undefined) return null;
                return (
                  <g key={lvl.ratio}>
                    <line
                      x1={leftX}
                      x2={rightX}
                      y1={ly}
                      y2={ly}
                      stroke={lvl.ratio === 0.618 ? '#FACC15' : '#C084FC'}
                      strokeWidth={lvl.ratio === 0.618 ? 1.6 : 1}
                      strokeDasharray="4 3"
                    />
                    <text
                      x={leftX + 4}
                      y={Number(ly) - 3}
                      fill="#F8FAFC"
                      fontSize={9}
                      fontWeight="700"
                    >
                      {lvl.ratio.toFixed(3)} ({lvl.price.toFixed(decimals)})
                    </text>
                  </g>
                );
              })}
            </g>
          );
        }

        if (item.tool === 'long' || item.tool === 'short') {
          const stats = computePositionStats(
            item.tool,
            item.p1.price,
            item.p2.price,
            pipSize
          );
          const stopY = mainSeries?.priceToCoordinate(stats.stopPrice);
          if (stopY === null || stopY === undefined) return null;
          const x = Math.min(c1.x, c2.x);
          const w = Math.max(90, Math.abs(c2.x - c1.x));
          const profitTop = Math.min(c1.y, c2.y);
          const profitH = Math.max(6, Math.abs(c2.y - c1.y));
          const riskTop = Math.min(c1.y, Number(stopY));
          const riskH = Math.max(6, Math.abs(Number(stopY) - c1.y));
          return (
            <g key={item.id}>
              <rect
                x={x}
                y={profitTop}
                width={w}
                height={profitH}
                fill="rgba(34, 197, 94, 0.22)"
                stroke="#22C55E"
                strokeWidth={1}
              />
              <rect
                x={x}
                y={riskTop}
                width={w}
                height={riskH}
                fill="rgba(239, 68, 68, 0.22)"
                stroke="#EF4444"
                strokeWidth={1}
              />
              <rect
                x={x + 4}
                y={c1.y - 10}
                width={118}
                height={18}
                rx={5}
                fill="rgba(15,23,42,0.85)"
              />
              <text x={x + 8} y={c1.y + 3} fill="#FFFFFF" fontSize={9.5} fontWeight="700">
                R:R 1:{stats.rrRatio} ({stats.profitPct}%)
              </text>
            </g>
          );
        }

        if (item.tool === 'measure') {
          const m = computeMeasureStats(item.p1, item.p2, pipSize);
          const rx = Math.min(c1.x, c2.x);
          const ry = Math.min(c1.y, c2.y);
          const rw = Math.max(2, Math.abs(c2.x - c1.x));
          const rh = Math.max(2, Math.abs(c2.y - c1.y));
          return (
            <g key={item.id}>
              <rect
                x={rx}
                y={ry}
                width={rw}
                height={rh}
                fill={m.priceDelta >= 0 ? 'rgba(56,189,248,0.18)' : 'rgba(244,63,94,0.18)'}
                stroke={m.priceDelta >= 0 ? '#38BDF8' : '#F43F5E'}
                strokeWidth={1.2}
                strokeDasharray="4 2"
              />
              <rect
                x={c2.x - 56}
                y={c2.y - 24}
                width={126}
                height={20}
                rx={6}
                fill="rgba(15,23,42,0.88)"
                stroke="rgba(255,255,255,0.4)"
              />
              <text x={c2.x - 50} y={c2.y - 11} fill="#FFFFFF" fontSize={9.5} fontWeight="700">
                {m.pips} pip · {m.pctChange > 0 ? `+${m.pctChange}%` : `${m.pctChange}%`} · {m.durationLabel}
              </text>
            </g>
          );
        }

        return null;
      })}
    </svg>
  );
};
