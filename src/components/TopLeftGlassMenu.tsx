import React, { useState } from 'react';
import {
  Activity,
  CandlestickChart,
  Maximize2,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';

interface TopLeftGlassMenuProps {
  enhancedEffects: boolean;
  onToggleEnhancedEffects: (enhanced: boolean) => void;
  liveTickerEnabled: boolean;
  onToggleLiveTicker: (enabled: boolean) => void;
  viewMode: 'chart' | 'focus';
  onToggleViewMode: (mode: 'chart' | 'focus') => void;
}

export const TopLeftGlassMenu: React.FC<TopLeftGlassMenuProps> = ({
  enhancedEffects,
  onToggleEnhancedEffects,
  liveTickerEnabled,
  onToggleLiveTicker,
  viewMode,
  onToggleViewMode,
}) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="relative z-40 w-[86px] h-[40px] shrink-0">
      <nav
        aria-label="Üst Cam Menü"
        className="absolute top-0 left-0 z-40 origin-top-left scale-[0.65] sm:scale-[0.6] flex items-start"
      >
      <div
        className="relative overflow-hidden rounded-[30px] p-2 flex items-center gap-2 border border-white transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{
          background:
            'linear-gradient(135deg, rgba(255,255,255,0.99) 0%, rgba(255,255,255,0.92) 52%, rgba(248,252,255,0.98) 100%)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          boxShadow:
            '0 20px 48px -10px rgba(15, 36, 56, 0.24), 0 4px 16px rgba(15, 36, 56, 0.1), inset 0 2px 1px rgba(255, 255, 255, 1), inset 0 -1px 2px rgba(203, 219, 236, 0.45)',
        }}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white to-transparent animate-glass-sheen"
        />

        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={isOpen ? 'Menüyü kapat' : 'Menüyü aç'}
          onClick={() => setIsOpen((prev) => !prev)}
          className="relative z-10 flex items-center gap-2.5 pl-3.5 pr-3.5 py-2.5 rounded-[22px] bg-white shadow-[inset_0_1px_1px_rgba(255,255,255,1),0_3px_10px_rgba(15,36,56,0.08)] border border-slate-200/75 cursor-pointer hover:bg-slate-50/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
        >
          <span className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-900 text-white shadow-sm">
            <Smartphone className="w-4 h-4" aria-hidden="true" />
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-slate-900/95">
            <span className="w-4 h-1 rounded-full bg-white/40" />
            <span className="w-1.5 h-1.5 rounded-full bg-sky-300/95" />
          </span>
        </button>

        {isOpen && (
          <div className="animate-horizontal-drawer relative z-10 flex items-center gap-2 pl-1 pr-1.5">
            <button
              type="button"
              onClick={() =>
                onToggleViewMode(viewMode === 'chart' ? 'focus' : 'chart')
              }
              className={`px-4 py-2.5 rounded-[20px] text-sm font-bold tracking-tight flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                viewMode === 'chart'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-800 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              {viewMode === 'chart' ? (
                <CandlestickChart className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="w-4 h-4" aria-hidden="true" />
              )}
              <span>
                {viewMode === 'chart' ? 'Mod: Grafik' : 'Mod: Bakiye Odak'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onToggleEnhancedEffects(!enhancedEffects)}
              className={`px-4 py-2.5 rounded-[20px] text-sm font-bold tracking-tight flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                enhancedEffects
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-800 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Cam Efekt: {enhancedEffects ? 'Üstün' : 'Sade'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleLiveTicker(!liveTickerEnabled)}
              className={`px-4 py-2.5 rounded-[20px] text-sm font-bold tracking-tight flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
                liveTickerEnabled
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-white text-slate-800 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              <Activity className="w-4 h-4" aria-hidden="true" />
              <span>Canlı Akış: {liveTickerEnabled ? 'Açık' : 'Sabit'}</span>
            </button>

            <button
              type="button"
              aria-label="Kapat"
              onClick={() => setIsOpen(false)}
              className="p-2.5 rounded-full text-slate-600 hover:text-slate-950 hover:bg-slate-200/70 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </nav>
    </div>
  );
};
