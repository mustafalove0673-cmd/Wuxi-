import React from 'react';
import { Home, LineChart, Mic, MicOff } from 'lucide-react';
import { SystemId } from '../utils/themeState';

interface SystemControlsProps {
  activeSystem: SystemId;
  onSelectSystem: (systemId: SystemId) => void;
  viewMode: 'chart' | 'focus';
  onSelectViewMode: (mode: 'chart' | 'focus') => void;
  isListening: boolean;
  userPaused: boolean;
  voiceNote: string;
  onToggleVoice: () => void;
}

export const SystemControls: React.FC<SystemControlsProps> = ({
  activeSystem,
  onSelectSystem,
  viewMode,
  onSelectViewMode,
  isListening,
  userPaused,
  voiceNote,
  onToggleVoice,
}) => {
  const isHomeActive = viewMode === 'focus';
  const isGrafikActive = viewMode === 'chart' && activeSystem === '1';
  const isSys2Active = activeSystem === '2';

  return (
    <div className="origin-bottom-left scale-[0.65] sm:scale-[0.6] flex flex-col items-start gap-2">
      {voiceNote && (
        <span
          role="status"
          aria-live="polite"
          data-testid="voice-status"
          className="font-wide-custom px-3 py-1 rounded-[12px] text-xs font-bold tracking-tight text-white bg-slate-900/75 border border-white/25 whitespace-nowrap"
        >
          {voiceNote}
        </span>
      )}

      <div
        role="group"
        aria-label="Sayfa ve Sistem Seçimi"
        className="inline-flex items-center gap-1.5 p-1.5 rounded-[22px] border border-white/85"
        style={{
          background:
            'linear-gradient(135deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.74) 100%)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          boxShadow:
            '0 12px 32px -8px rgba(15, 36, 56, 0.22), inset 0 1px 1px rgba(255, 255, 255, 0.95)',
        }}
      >
        <button
          type="button"
          aria-pressed={isHomeActive}
          onClick={() => onSelectViewMode('focus')}
          className={`font-wide-custom relative px-4 py-2.5 min-h-[42px] rounded-[16px] text-sm font-bold tracking-tight inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
            isHomeActive
              ? 'bg-slate-900 text-white shadow-[0_6px_16px_rgba(15,23,42,0.28)]'
              : 'text-slate-800 hover:text-slate-950 hover:bg-white/60'
          }`}
        >
          <Home className="w-4 h-4" aria-hidden="true" />
          <span>Ana Sayfa</span>
        </button>

        <button
          type="button"
          aria-pressed={isGrafikActive}
          onClick={() => {
            onSelectSystem('1');
            onSelectViewMode('chart');
          }}
          className={`font-wide-custom relative px-5 py-2.5 min-h-[42px] rounded-[16px] text-sm font-bold tracking-tight inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
            isGrafikActive
              ? 'bg-slate-900 text-white shadow-[0_6px_16px_rgba(15,23,42,0.28)]'
              : 'text-slate-800 hover:text-slate-950 hover:bg-white/60'
          }`}
        >
          <LineChart className="w-4 h-4" aria-hidden="true" />
          <span>Grafik</span>
        </button>

        <button
          type="button"
          aria-pressed={isSys2Active}
          onClick={() => onSelectSystem('2')}
          className={`font-wide-custom relative px-4 py-2.5 min-h-[42px] rounded-[16px] text-sm font-bold tracking-tight inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
            isSys2Active
              ? 'bg-slate-900 text-white shadow-[0_6px_16px_rgba(15,23,42,0.28)]'
              : 'text-slate-800 hover:text-slate-950 hover:bg-white/60'
          }`}
        >
          <span>Sistem 2 · Daha gelecek</span>
        </button>

        <button
          type="button"
          aria-pressed={!userPaused && isListening}
          aria-label="7/24 sesli komut dinlemeyi aç veya duraklat"
          onClick={onToggleVoice}
          className={`font-wide-custom relative px-4 py-2.5 min-h-[42px] rounded-[16px] text-sm font-bold tracking-tight inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
            !userPaused && isListening
              ? 'bg-slate-900 text-white shadow-[0_6px_16px_rgba(15,23,42,0.28)]'
              : 'text-slate-800 hover:text-slate-950 hover:bg-white/60'
          }`}
        >
          {!userPaused && isListening ? (
            <Mic className="w-4 h-4" aria-hidden="true" />
          ) : (
            <MicOff className="w-4 h-4" aria-hidden="true" />
          )}
          <span>7/24 Sesli</span>
        </button>
      </div>
    </div>
  );
};
