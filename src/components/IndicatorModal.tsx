import React, { useMemo, useState } from 'react';
import { Check, Plus, Search, Sliders, X } from 'lucide-react';
import {
  ActiveIndicator,
  INDICATOR_CATEGORIES,
  INDICATORS_CATALOG,
  IndicatorCategory,
} from '../indicators/catalog';

interface IndicatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeIndicators: ActiveIndicator[];
  onToggleIndicator: (id: string, defaultParams: Record<string, number>) => void;
  onUpdateParam: (id: string, key: string, value: number) => void;
}

export const IndicatorModal: React.FC<IndicatorModalProps> = ({
  isOpen,
  onClose,
  activeIndicators,
  onToggleIndicator,
  onUpdateParam,
}) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<IndicatorCategory | 'Tümü'>('Tümü');

  const activeMap = useMemo(() => {
    const map = new Map<string, ActiveIndicator>();
    for (const item of activeIndicators) {
      map.set(item.id, item);
    }
    return map;
  }, [activeIndicators]);

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    return INDICATORS_CATALOG.filter((ind) => {
      if (category !== 'Tümü' && ind.category !== category) return false;
      if (!q) return true;
      return (
        ind.name.toLocaleLowerCase('tr-TR').includes(q) ||
        ind.shortName.toLocaleLowerCase('tr-TR').includes(q) ||
        ind.description.toLocaleLowerCase('tr-TR').includes(q)
      );
    });
  }, [query, category]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="100+ İndikatör Kütüphanesi"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/35"
    >
      <div
        className="w-full max-w-2xl max-h-[82vh] flex flex-col rounded-[26px] border border-white/85 overflow-hidden text-slate-900"
        style={{
          background:
            'linear-gradient(155deg, rgba(255,255,255,0.95) 0%, rgba(244,249,255,0.9) 100%)',
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
          boxShadow: '0 28px 70px rgba(10, 26, 44, 0.35)',
        }}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/80">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-slate-800" aria-hidden="true" />
            <h2 className="text-sm font-extrabold tracking-tight">
              İndikatör Merkezi ({INDICATORS_CATALOG.length} Adet)
            </h2>
            <span className="px-2 py-0.5 rounded-[10px] bg-slate-900 text-white text-[10px] font-bold">
              {activeIndicators.length} Aktif
            </span>
          </div>

          <button
            type="button"
            aria-label="İndikatör penceresini kapat"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-200/70 text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-4 py-2.5 flex flex-col gap-2 border-b border-slate-200/70">
          <label className="relative flex items-center">
            <Search
              className="w-3.5 h-3.5 text-slate-500 absolute left-3 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="İndikatör ara (ör. RSI, Supertrend, CVD, Ichimoku, KAMA)..."
              aria-label="İndikatör ara"
              className="w-full pl-8 pr-3 py-1.5 rounded-[14px] bg-white/90 border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900"
            />
          </label>

          <div className="flex flex-wrap items-center gap-1">
            {(['Tümü', ...INDICATOR_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1 rounded-[10px] text-[10px] font-bold transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-slate-900 text-white'
                    : 'bg-white/75 text-slate-700 hover:bg-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {filtered.map((ind) => {
            const active = activeMap.get(ind.id);
            const paramEntries = Object.entries(
              active ? active.params : ind.defaultParams
            );
            return (
              <div
                key={ind.id}
                className={`p-2.5 rounded-[16px] border transition-all flex flex-col gap-1.5 ${
                  active
                    ? 'bg-slate-900/95 text-white border-slate-900 shadow-sm'
                    : 'bg-white/75 text-slate-900 border-white hover:bg-white'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="px-1.5 py-0.5 rounded-[6px] bg-sky-500/20 text-sky-600 text-[9.5px] font-extrabold shrink-0">
                        {ind.shortName}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-[6px] text-[9px] font-bold shrink-0 ${
                          active
                            ? 'bg-white/15 text-sky-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {ind.placement === 'overlay' ? 'Üst' : 'Alt'}
                      </span>
                    </div>
                    <div className="text-[11px] font-extrabold leading-tight mt-1">
                      {ind.name}
                    </div>
                    <p
                      className={`text-[10px] mt-0.5 leading-snug ${
                        active ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      {ind.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    aria-label={
                      active ? `${ind.name} kaldır` : `${ind.name} ekle`
                    }
                    onClick={() => onToggleIndicator(ind.id, ind.defaultParams)}
                    className={`shrink-0 px-2 py-1 rounded-[10px] text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                      active
                        ? 'bg-emerald-500 text-slate-950'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {active ? (
                      <>
                        <Check className="w-3 h-3" aria-hidden="true" />
                        <span>Aktif</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3 h-3" aria-hidden="true" />
                        <span>Ekle</span>
                      </>
                    )}
                  </button>
                </div>

                {active && paramEntries.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-white/15">
                    {paramEntries.map(([key, val]) => (
                      <label
                        key={key}
                        className="flex items-center gap-1 text-[9.5px] font-bold text-slate-200"
                      >
                        <span>{key}:</span>
                        <input
                          type="number"
                          step="any"
                          value={val}
                          onChange={(e) => {
                            const num = Number(e.target.value);
                            if (Number.isFinite(num)) {
                              onUpdateParam(ind.id, key, num);
                            }
                          }}
                          className="w-12 px-1.5 py-0.5 rounded-[6px] bg-white/15 border border-white/25 text-white text-[10px] font-bold"
                        />
                      </label>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
