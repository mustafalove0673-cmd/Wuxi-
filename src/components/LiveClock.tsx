import React, { useEffect, useState } from 'react';
import { formatClockTime, SystemConfig } from '../utils/themeState';

interface LiveClockProps {
  config: SystemConfig;
}

export const LiveClock: React.FC<LiveClockProps> = ({ config }) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const interval = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const clock = formatClockTime(now);

  return (
    <time
      dateTime={clock.formatted}
      aria-label={`Saat ${clock.formatted}`}
      data-testid="live-clock"
      className="ml-auto origin-bottom-right scale-[0.65] sm:scale-[0.6] font-wide-custom tabular-nums text-lg sm:text-xl font-bold tracking-tight px-4 py-2.5 rounded-[18px] border border-white/45 select-none whitespace-nowrap shrink-0"
      style={{
        color: config.clockTextColor,
        background: 'rgba(13, 27, 42, 0.56)',
        backdropFilter: 'blur(10px)',
        WebkitBackdropFilter: 'blur(10px)',
        boxShadow:
          '0 10px 26px rgba(10, 20, 32, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.36)',
      }}
    >
      {clock.hours}:{clock.minutes}
      <span className="opacity-80 text-[0.84em]">:{clock.seconds}</span>
    </time>
  );
};
