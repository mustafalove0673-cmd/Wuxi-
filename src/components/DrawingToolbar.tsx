import React from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  MousePointer2,
  RotateCcw,
  Ruler,
  SlidersHorizontal,
  Square,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import type { DrawingToolType } from '../utils/drawingMath';

interface DrawingToolbarProps {
  activeTool: DrawingToolType;
  onSelectTool: (tool: DrawingToolType) => void;
  drawingCount: number;
  onUndo: () => void;
  onClearAll: () => void;
}

const TOOLS: Array<{
  id: DrawingToolType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'cursor', label: 'İmleç', icon: MousePointer2 },
  { id: 'trendline', label: 'Trend', icon: TrendingUp },
  { id: 'hline', label: 'Yatay', icon: Minus },
  { id: 'fib', label: 'Fib', icon: SlidersHorizontal },
  { id: 'rect', label: 'Bölge', icon: Square },
  { id: 'long', label: 'Alış R:R', icon: ArrowUpRight },
  { id: 'short', label: 'Satış R:R', icon: ArrowDownRight },
  { id: 'measure', label: 'Ölçüm', icon: Ruler },
];

export const DrawingToolbar: React.FC<DrawingToolbarProps> = ({
  activeTool,
  onSelectTool,
  drawingCount,
  onUndo,
  onClearAll,
}) => {
  return (
    <aside
      aria-label="Çizim Araçları"
      className="origin-top-left scale-[0.76] sm:scale-[0.7] flex flex-col items-center gap-1 p-1 rounded-[18px] border border-white/80 shrink-0 self-start"
      style={{
        background:
          'linear-gradient(160deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.68) 100%)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        boxShadow:
          '0 10px 26px -8px rgba(15, 36, 56, 0.2), inset 0 1px 1px rgba(255, 255, 255, 0.95)',
      }}
    >
      {TOOLS.map((tool) => {
        const Icon = tool.icon;
        const active = activeTool === tool.id;
        return (
          <button
            key={tool.id}
            type="button"
            aria-label={tool.label}
            aria-pressed={active}
            title={tool.label}
            onClick={() => onSelectTool(tool.id)}
            className={`w-8 h-8 rounded-[11px] flex items-center justify-center transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
              active
                ? 'bg-slate-900 text-white shadow-sm'
                : 'text-slate-800 hover:bg-white/75'
            }`}
          >
            <Icon className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        );
      })}

      <div className="w-5 h-px bg-slate-300/80 my-0.5" />

      <button
        type="button"
        aria-label="Son çizimi geri al"
        title="Geri Al"
        disabled={drawingCount === 0}
        onClick={onUndo}
        className="w-8 h-8 rounded-[11px] flex items-center justify-center text-slate-800 hover:bg-white/75 disabled:opacity-35 cursor-pointer disabled:cursor-default"
      >
        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
      </button>

      <button
        type="button"
        aria-label="Tüm çizimleri temizle"
        title="Temizle"
        disabled={drawingCount === 0}
        onClick={onClearAll}
        className="w-8 h-8 rounded-[11px] flex items-center justify-center text-rose-700 hover:bg-rose-50 disabled:opacity-35 cursor-pointer disabled:cursor-default"
      >
        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </aside>
  );
};
