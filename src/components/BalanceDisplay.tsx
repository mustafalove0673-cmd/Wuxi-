import React from 'react';
import { SystemConfig, formatUsdBalance } from '../utils/themeState';

interface BalanceDisplayProps {
  balance: number;
  config: SystemConfig;
  enhancedEffects: boolean;
}

export const BalanceDisplay: React.FC<BalanceDisplayProps> = ({
  balance,
  config,
  enhancedEffects,
}) => {
  const formatted = formatUsdBalance(balance);

  return (
    <section
      aria-label="Canlı Bakiye"
      className="relative flex flex-col items-center justify-center select-none my-auto py-2"
    >
      {/* 40% reduced subtle label above the unscaled huge live balance */}
      <span
        className="scale-[0.6] origin-bottom font-wide-custom text-sm sm:text-base font-bold tracking-[0.18em] uppercase text-white/85 mb-1"
        style={{
          textShadow: '0 2px 10px rgba(10, 22, 36, 0.35)',
        }}
      >
        Bakiye
      </span>

      {/* Unscaled huge horizontal wide-font live USD balance */}
      <h1
        data-testid="live-balance"
        className={`animate-balance-enter font-wide-custom tabular-nums font-extrabold tracking-tight leading-none text-center whitespace-nowrap ${
          enhancedEffects ? 'animate-baki-shimmer' : ''
        }`}
        style={{
          fontSize: 'clamp(3.25rem, 9.5vw, 8.25rem)',
          letterSpacing: '-0.04em',
          transform: 'scaleX(1.04)',
          backgroundImage: config.balanceGradient,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
          WebkitTextStroke: '1px rgba(255, 255, 255, 0.85)',
          filter:
            'drop-shadow(0 14px 32px rgba(10, 26, 44, 0.38)) drop-shadow(0 2px 8px rgba(10, 26, 44, 0.25))',
        }}
      >
        {formatted}
      </h1>
    </section>
  );
};
