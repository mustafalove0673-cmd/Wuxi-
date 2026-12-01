import React, { useState } from 'react';
import { SUNNY_MISTY_VIDEO_SOURCES, SystemConfig } from '../utils/themeState';

interface NatureBackdropProps {
  config: SystemConfig;
  parallaxX: number;
  parallaxY: number;
  enhancedEffects: boolean;
}

export const NatureBackdrop: React.FC<NatureBackdropProps> = ({
  config,
  parallaxX,
  parallaxY,
  enhancedEffects,
}) => {
  const [videoReady, setVideoReady] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 overflow-hidden select-none pointer-events-none transition-all duration-700"
      style={{ background: config.skyGradient }}
    >
      {/* Fallback / Underlay animated misty sky, clouds & trees */}
      <div
        className="absolute inset-0 transition-opacity duration-700"
        style={{
          background: config.horizonGlow,
          opacity: videoReady && !videoFailed ? 0.25 : 1,
        }}
      />

      {(!videoReady || videoFailed) && (
        <>
          <div className="absolute -inset-x-[16%] top-[4%] h-[36%]">
            <svg
              viewBox="0 0 2000 360"
              preserveAspectRatio="xMidYMid meet"
              className="w-full h-full overflow-visible animate-cloud-slow"
            >
              <defs>
                <linearGradient id="cloud-grad-fallback" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={config.cloudFillPrimary} stopOpacity="0.96" />
                  <stop offset="100%" stopColor={config.cloudFillSecondary} stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M140,215 C140,178 174,152 214,158 C234,116 284,96 330,118 C362,92 418,104 438,144 C478,146 508,176 506,210 C504,230 486,242 464,242 L176,242 C154,242 140,230 140,215 Z"
                fill="url(#cloud-grad-fallback)"
              />
              <path
                d="M1380,210 C1380,170 1418,144 1462,150 C1485,112 1536,100 1578,122 C1612,100 1664,112 1682,152 C1722,154 1752,184 1750,220 C1748,238 1732,250 1710,250 L1416,250 C1394,250 1380,234 1380,210 Z"
                fill="url(#cloud-grad-fallback)"
              />
            </svg>
          </div>
          <div className="absolute inset-x-0 bottom-0 h-[36%]">
            <svg viewBox="0 0 1600 380" preserveAspectRatio="none" className="w-full h-full">
              <path
                d="M0,380 L0,245 Q260,215 520,240 T1080,230 T1600,240 L1600,380 Z"
                fill={config.treeMidColor}
              />
              {[60, 170, 310, 480, 670, 860, 1050, 1240, 1410, 1540].map((x) => (
                <polygon
                  key={x}
                  points={`${x},120 ${x - 36},260 ${x + 36},260`}
                  fill={config.treeNearColor}
                />
              ))}
            </svg>
          </div>
        </>
      )}

      {/* Real sunlit, misty, clear-air nature video background */}
      {!videoFailed && (
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          data-testid="nature-bg-video"
          onCanPlay={() => setVideoReady(true)}
          onError={() => setVideoFailed(true)}
          className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ${
            videoReady ? 'opacity-100' : 'opacity-0'
          }`}
          style={{
            filter: config.videoFilter,
            transform: enhancedEffects
              ? `scale(1.04) translate3d(${parallaxX * 0.6}px, ${parallaxY * 0.4}px, 0)`
              : 'scale(1.02)',
          }}
        >
          {SUNNY_MISTY_VIDEO_SOURCES.map((src) => (
            <source key={src} src={src} type="video/mp4" />
          ))}
        </video>
      )}

      {/* Atmospheric contrast scrim tailored to Sistem 1 / Sistem 2 */}
      <div
        className="absolute inset-0 transition-all duration-700"
        style={{ background: config.videoScrim }}
      />
    </div>
  );
};
