export type SystemId = '1' | '2';

export interface SystemConfig {
  id: SystemId;
  label: string;
  skyGradient: string;
  horizonGlow: string;
  cloudFillPrimary: string;
  cloudFillSecondary: string;
  treeFarColor: string;
  treeMidColor: string;
  treeNearColor: string;
  videoFilter: string;
  videoScrim: string;
  balanceGradient: string;
  clockTextColor: string;
}

export interface FormattedClock {
  hours: string;
  minutes: string;
  seconds: string;
  formatted: string;
  shortFormatted: string;
}

export const SUNNY_MISTY_VIDEO_SOURCES = [
  'https://assets.mixkit.co/videos/28339/28339-720.mp4',
  'https://assets.mixkit.co/videos/4113/4113-720.mp4',
] as const;

export const SYSTEM_CONFIGS: Record<SystemId, SystemConfig> = {
  '1': {
    id: '1',
    label: 'Sistem 1',
    skyGradient: 'linear-gradient(175deg, #6FA7D6 0%, #99C4E8 42%, #CBE1F2 76%, #E5F0F7 100%)',
    horizonGlow: 'radial-gradient(circle at 72% 28%, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0) 54%)',
    cloudFillPrimary: 'rgba(255, 255, 255, 0.92)',
    cloudFillSecondary: 'rgba(244, 249, 255, 0.72)',
    treeFarColor: '#5B7D72',
    treeMidColor: '#37584D',
    treeNearColor: '#1E382F',
    videoFilter: 'brightness(1.06) saturate(1.05) contrast(0.96)',
    videoScrim: 'linear-gradient(180deg, rgba(224,238,250,0.16) 0%, rgba(16,32,48,0.18) 100%)',
    balanceGradient: 'linear-gradient(110deg, #FFFFFF 0%, #F1F7FD 42%, #FFFFFF 68%, #E6EFF8 100%)',
    clockTextColor: '#F8FAFC',
  },
  '2': {
    id: '2',
    label: 'Sistem 2',
    skyGradient: 'linear-gradient(175deg, #1E324A 0%, #37577A 44%, #6D8EA8 78%, #A8BEC9 100%)',
    horizonGlow: 'radial-gradient(circle at 68% 32%, rgba(226, 238, 252, 0.36) 0%, rgba(226, 238, 252, 0) 58%)',
    cloudFillPrimary: 'rgba(235, 243, 252, 0.72)',
    cloudFillSecondary: 'rgba(196, 214, 232, 0.45)',
    treeFarColor: '#2B404E',
    treeMidColor: '#1A2B36',
    treeNearColor: '#0E1922',
    videoFilter: 'brightness(0.66) saturate(0.88) hue-rotate(190deg) contrast(1.06)',
    videoScrim: 'linear-gradient(180deg, rgba(16,32,52,0.42) 0%, rgba(10,18,30,0.48) 100%)',
    balanceGradient: 'linear-gradient(110deg, #FFFFFF 0%, #DCEAF8 46%, #FFFFFF 70%, #C8DDF2 100%)',
    clockTextColor: '#FFFFFF',
  },
};

export function getSystemConfig(systemId: SystemId): SystemConfig {
  return SYSTEM_CONFIGS[systemId];
}

export function formatClockTime(date: Date): FormattedClock {
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');

  return {
    hours,
    minutes,
    seconds,
    formatted: `${hours}:${minutes}:${seconds}`,
    shortFormatted: `${hours}:${minutes}`,
  };
}

export function formatUsdBalance(amount: number): string {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeAmount);
}

export function stepLiveBalance(currentBalance: number, seedTick: number): number {
  const safeBalance = Number.isFinite(currentBalance) ? currentBalance : 14820.5;
  const deltaWave = Math.sin(seedTick * 1.37) * 4.25 + 0.65;
  const next = Math.max(100, safeBalance + deltaWave);
  return Math.round(next * 100) / 100;
}

/**
 * Parses Turkish (and numeric) voice command transcripts to detect switches
 * between Sistem 1 and Sistem 2 (e.g. "Sistem 1'e geç", "sistem 2 aç", "birinci sistem").
 */
export function parseVoiceCommand(rawTranscript: string): SystemId | null {
  if (!rawTranscript || typeof rawTranscript !== 'string') {
    return null;
  }

  const normalized = rawTranscript
    .toLocaleLowerCase('tr-TR')
    .replace(/['’`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) {
    return null;
  }

  const matchesSystemTwo =
    /(?:^|\s)sistem\s*(2|iki|ikinci)\s*(ye|ya|e|a|yi|i)?(?=$|\s)/.test(normalized) ||
    /(?:^|\s)(2|iki|ikinci)\s*(ye|ya|e|a)?\s*(gec|geç|ac|aç|sisteme?)(?=$|\s)/.test(normalized) ||
    /(?:^|\s)ikinci\s+sisteme?(?=$|\s)/.test(normalized);

  const matchesSystemOne =
    /(?:^|\s)sistem\s*(1|bir|birinci)\s*(e|a|ye|ya|i)?(?=$|\s)/.test(normalized) ||
    /(?:^|\s)(1|bir|birinci)\s*(e|a|ye|ya)?\s*(gec|geç|ac|aç|sisteme?)(?=$|\s)/.test(normalized) ||
    /(?:^|\s)birinci\s+sisteme?(?=$|\s)/.test(normalized);

  if (matchesSystemTwo && !matchesSystemOne) {
    return '2';
  }
  if (matchesSystemOne && !matchesSystemTwo) {
    return '1';
  }

  // If both appear in a continuous stream, pick whichever appeared last
  if (matchesSystemOne && matchesSystemTwo) {
    const idx1 = Math.max(
      normalized.lastIndexOf('sistem 1'),
      normalized.lastIndexOf('sistem bir'),
      normalized.lastIndexOf('birinci')
    );
    const idx2 = Math.max(
      normalized.lastIndexOf('sistem 2'),
      normalized.lastIndexOf('sistem iki'),
      normalized.lastIndexOf('ikinci')
    );
    return idx2 >= idx1 ? '2' : '1';
  }

  return null;
}

export function parseViewVoiceCommand(
  rawTranscript: string
): 'chart' | 'focus' | null {
  if (!rawTranscript || typeof rawTranscript !== 'string') {
    return null;
  }

  const normalized = rawTranscript
    .toLocaleLowerCase('tr-TR')
    .replace(/['’`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) {
    return null;
  }

  if (/(?:^|\s)ana\s*sayfa(?:ya|da|yı|yi|m)?(?=$|\s)/.test(normalized)) {
    return 'focus';
  }

  if (/(?:^|\s)grafi(?:ğe|ge|k|ği|gi)(?=$|\s)/.test(normalized)) {
    return 'chart';
  }

  return null;
}

export function shouldAutoRestartRecognition(
  errorCode: string | null,
  userPaused: boolean
): { shouldRestart: boolean; delayMs: number; statusMessage: string | null } {
  if (userPaused) {
    return { shouldRestart: false, delayMs: 0, statusMessage: '' };
  }

  if (errorCode === 'not-allowed' || errorCode === 'service-not-allowed') {
    return {
      shouldRestart: false,
      delayMs: 0,
      statusMessage: 'Mikrofon izni bekleniyor',
    };
  }

  if (errorCode === 'network' || errorCode === 'audio-capture') {
    return {
      shouldRestart: true,
      delayMs: 1500,
      statusMessage: '7/24 Dinleniyor...',
    };
  }

  return {
    shouldRestart: true,
    delayMs: 250,
    statusMessage: null,
  };
}

export function resolveMobileSwipeSystem(
  deltaX: number,
  currentSystem: SystemId,
  thresholdPx = 48
): SystemId | null {
  if (!Number.isFinite(deltaX) || Math.abs(deltaX) < thresholdPx) {
    return null;
  }
  if (deltaX < 0 && currentSystem !== '2') {
    return '2';
  }
  if (deltaX > 0 && currentSystem !== '1') {
    return '1';
  }
  return null;
}

export function clampParallaxOffset(
  normalizedCoord: number,
  maxOffsetPx: number
): number {
  if (!Number.isFinite(normalizedCoord) || !Number.isFinite(maxOffsetPx)) {
    return 0;
  }
  const clamped = Math.max(-1, Math.min(1, normalizedCoord));
  const boundedMax = Math.max(0, maxOffsetPx);
  return Math.round(clamped * boundedMax * 100) / 100;
}
