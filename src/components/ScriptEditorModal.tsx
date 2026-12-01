import React, { useState } from 'react';
import { Code2, Play, Trash2, X } from 'lucide-react';
import {
  SCRIPT_PRESETS,
  ScriptExecutionResult,
} from '../scripting/pineTranspiler';

interface ScriptEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  scriptCode: string;
  scriptMode: 'pine' | 'js';
  onChangeCode: (code: string) => void;
  onChangeMode: (mode: 'pine' | 'js') => void;
  onRunScript: (code: string, mode: 'pine' | 'js') => void;
  onClearScript: () => void;
  scriptResult: ScriptExecutionResult | null;
}

export const ScriptEditorModal: React.FC<ScriptEditorModalProps> = ({
  isOpen,
  onClose,
  scriptCode,
  scriptMode,
  onChangeCode,
  onChangeMode,
  onRunScript,
  onClearScript,
  scriptResult,
}) => {
  const [selectedPreset, setSelectedPreset] = useState(SCRIPT_PRESETS[0].id);

  if (!isOpen) return null;

  const handleSelectPreset = (id: string) => {
    setSelectedPreset(id);
    const found = SCRIPT_PRESETS.find((p) => p.id === id);
    if (found) {
      onChangeMode(found.mode);
      onChangeCode(found.code);
      onRunScript(found.code, found.mode);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pine Script ve JS Strateji Editörü"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/35"
    >
      <div
        className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-[26px] border border-white/85 overflow-hidden text-slate-900"
        style={{
          background:
            'linear-gradient(155deg, rgba(255,255,255,0.96) 0%, rgba(244,249,255,0.92) 100%)',
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
          boxShadow: '0 28px 70px rgba(10, 26, 44, 0.36)',
        }}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200/80">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-slate-900" aria-hidden="true" />
            <h2 className="text-sm font-extrabold tracking-tight">
              Pine Script v5 &amp; Wickline JS Motoru
            </h2>
          </div>
          <button
            type="button"
            aria-label="Editörü kapat"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-slate-200/70 text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Presets & Mode Row */}
        <div className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70">
          <div className="flex flex-wrap items-center gap-1.5">
            {SCRIPT_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPreset(p.id)}
                className={`px-2.5 py-1 rounded-[10px] text-[10px] font-bold transition-colors cursor-pointer ${
                  selectedPreset === p.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center gap-1 p-0.5 rounded-[10px] bg-slate-200/70">
            <button
              type="button"
              onClick={() => onChangeMode('pine')}
              className={`px-2.5 py-1 rounded-[8px] text-[10px] font-bold cursor-pointer ${
                scriptMode === 'pine' ? 'bg-slate-900 text-white' : 'text-slate-700'
              }`}
            >
              Pine v5
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('js')}
              className={`px-2.5 py-1 rounded-[8px] text-[10px] font-bold cursor-pointer ${
                scriptMode === 'js' ? 'bg-slate-900 text-white' : 'text-slate-700'
              }`}
            >
              JS Motoru
            </button>
          </div>
        </div>

        {/* Code Editor */}
        <div className="p-3 flex-1 min-h-[210px] flex flex-col gap-2 overflow-y-auto">
          <textarea
            aria-label="Pine Script veya JS kodu"
            value={scriptCode}
            onChange={(e) => onChangeCode(e.target.value)}
            spellCheck={false}
            rows={10}
            className="w-full flex-1 p-3 rounded-[16px] bg-slate-950 text-sky-100 text-xs font-mono leading-relaxed border border-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-400"
          />

          {scriptResult?.error && (
            <div
              role="alert"
              className="px-3 py-2 rounded-[12px] bg-rose-100 border border-rose-300 text-rose-900 text-xs font-bold"
            >
              Hata: {scriptResult.error}
            </div>
          )}

          {scriptResult && !scriptResult.error && scriptResult.backtest && (
            <div
              data-testid="backtest-summary"
              className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-2.5 rounded-[16px] bg-slate-900 text-white"
            >
              <div>
                <div className="text-[9px] text-slate-400 uppercase">İşlem</div>
                <div className="text-xs font-extrabold">
                  {scriptResult.backtest.totalTrades}
                </div>
              </div>
              <div>
                <div className="text-[9px] text-slate-400 uppercase">Başarı</div>
                <div className="text-xs font-extrabold text-sky-300">
                  %{scriptResult.backtest.winRatePct}
                </div>
              </div>
              <div>
                <div className="text-[9px] text-slate-400 uppercase">Net Getiri</div>
                <div
                  className={`text-xs font-extrabold ${
                    scriptResult.backtest.netProfitPct >= 0
                      ? 'text-emerald-400'
                      : 'text-rose-400'
                  }`}
                >
                  {scriptResult.backtest.netProfitPct >= 0 ? '+' : ''}
                  {scriptResult.backtest.netProfitPct}%
                </div>
              </div>
              <div>
                <div className="text-[9px] text-slate-400 uppercase">Max Düşüş</div>
                <div className="text-xs font-extrabold text-amber-300">
                  -%{scriptResult.backtest.maxDrawdownPct}
                </div>
              </div>
              <div>
                <div className="text-[9px] text-slate-400 uppercase">Profit Factor</div>
                <div className="text-xs font-extrabold text-emerald-300">
                  {scriptResult.backtest.profitFactor}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Actions Footer */}
        <div className="px-4 py-2.5 border-t border-slate-200/80 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClearScript}
            className="px-3 py-1.5 rounded-[12px] bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Grafikten Temizle</span>
          </button>

          <button
            type="button"
            onClick={() => onRunScript(scriptCode, scriptMode)}
            className="px-4 py-1.5 rounded-[12px] bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Grafiğe Uygula &amp; Backtest</span>
          </button>
        </div>
      </div>
    </div>
  );
};
