import React, { useEffect, useRef, useState } from 'react';
import { useGame } from '../context/GameContext';
import { THEME_PALETTE } from './farmTheme';

type CreatureKind = 'bird' | 'butterfly' | 'firefly';

interface AmbientCreature {
  id: number;
  kind: CreatureKind;
  leftToRight: boolean;
  startYPercent: number;
  endYPercent: number;
  arcAmplitudePx: number;
  waveFrequency: number;
  durationMs: number;
  scale: number;
  flapDurationSec: number;
  tint: string;
}

const BIRD_TINTS = ['#5E7563', '#6C8371', '#4E6553'];
const BUTTERFLY_TINTS = ['#D99B26', '#E5B24C', '#78A87A', '#C98A5B'];
const FIREFLY_TINTS = ['#FDE68A', '#FCD34D', '#DDD6FE'];

const NIGHT_STARS = [
  { cx: 70, cy: 58, r: 1.1, delay: '0.4s', fadeDelayMs: 140 },
  { cx: 110, cy: 42, r: 1.5, delay: '0s', fadeDelayMs: 220 },
  { cx: 178, cy: 78, r: 1.0, delay: '1.5s', fadeDelayMs: 360 },
  { cx: 235, cy: 68, r: 1.2, delay: '1.1s', fadeDelayMs: 480 },
  { cx: 305, cy: 48, r: 1.1, delay: '2.5s', fadeDelayMs: 300 },
  { cx: 360, cy: 34, r: 1.6, delay: '2.2s', fadeDelayMs: 180 },
  { cx: 438, cy: 56, r: 1.0, delay: '0.8s', fadeDelayMs: 560 },
  { cx: 510, cy: 76, r: 1.3, delay: '0.6s', fadeDelayMs: 410 },
  { cx: 595, cy: 44, r: 1.1, delay: '1.9s', fadeDelayMs: 260 },
  { cx: 675, cy: 38, r: 1.5, delay: '1.7s', fadeDelayMs: 520 },
  { cx: 755, cy: 70, r: 1.0, delay: '0.3s', fadeDelayMs: 340 },
  { cx: 840, cy: 62, r: 1.2, delay: '2.8s', fadeDelayMs: 600 },
  { cx: 915, cy: 36, r: 1.3, delay: '1.4s', fadeDelayMs: 280 },
  { cx: 990, cy: 46, r: 1.7, delay: '0.9s', fadeDelayMs: 440 },
  { cx: 1065, cy: 68, r: 1.1, delay: '2.3s', fadeDelayMs: 640 },
  { cx: 1140, cy: 84, r: 1.3, delay: '2.0s', fadeDelayMs: 380 },
  { cx: 1320, cy: 52, r: 1.5, delay: '1.3s', fadeDelayMs: 240 },
  { cx: 1385, cy: 74, r: 1.1, delay: '0.5s', fadeDelayMs: 500 },
];

function randBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function createCreature(id: number, kind: CreatureKind): AmbientCreature {
  const leftToRight = Math.random() > 0.5;
  if (kind === 'bird') {
    return {
      id,
      kind,
      leftToRight,
      startYPercent: randBetween(7, 22),
      endYPercent: randBetween(6, 24),
      arcAmplitudePx: randBetween(-26, 26),
      waveFrequency: randBetween(1, 2),
      durationMs: Math.round(randBetween(10500, 16500)),
      scale: randBetween(0.78, 1.12),
      flapDurationSec: Number(randBetween(0.75, 1.05).toFixed(2)),
      tint: BIRD_TINTS[Math.floor(Math.random() * BIRD_TINTS.length)],
    };
  }

  if (kind === 'firefly') {
    return {
      id,
      kind,
      leftToRight,
      startYPercent: randBetween(22, 76),
      endYPercent: randBetween(18, 74),
      arcAmplitudePx: randBetween(16, 36) * (Math.random() > 0.5 ? 1 : -1),
      waveFrequency: randBetween(1.8, 3.0),
      durationMs: Math.round(randBetween(13000, 19500)),
      scale: randBetween(0.75, 1.1),
      flapDurationSec: Number(randBetween(1.4, 2.2).toFixed(2)),
      tint: FIREFLY_TINTS[Math.floor(Math.random() * FIREFLY_TINTS.length)],
    };
  }

  return {
    id,
    kind,
    leftToRight,
    startYPercent: randBetween(20, 74),
    endYPercent: randBetween(16, 76),
    arcAmplitudePx: randBetween(18, 42) * (Math.random() > 0.5 ? 1 : -1),
    waveFrequency: randBetween(2.2, 3.6),
    durationMs: Math.round(randBetween(11500, 18000)),
    scale: randBetween(0.82, 1.15),
    flapDurationSec: Number(randBetween(0.36, 0.52).toFixed(2)),
    tint: BUTTERFLY_TINTS[Math.floor(Math.random() * BUTTERFLY_TINTS.length)],
  };
}

const CreatureSprite: React.FC<{
  creature: AmbientCreature;
  onComplete: (id: number) => void;
}> = ({ creature, onComplete }) => {
  const elRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = elRef.current;
    if (!el || typeof el.animate !== 'function') {
      const fallback = window.setTimeout(() => onComplete(creature.id), creature.durationMs);
      return () => window.clearTimeout(fallback);
    }

    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;

    const startX = creature.leftToRight ? -56 : vw + 56;
    const endX = creature.leftToRight ? vw + 56 : -56;
    const startY = (creature.startYPercent / 100) * vh;
    const endY = (creature.endYPercent / 100) * vh;

    const steps = 6;
    const keyframes: Keyframe[] = [];
    const flipX = creature.leftToRight ? 1 : -1;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = startX + (endX - startX) * t;
      const linearY = startY + (endY - startY) * t;
      const wave =
        Math.sin(t * Math.PI * creature.waveFrequency) *
        creature.arcAmplitudePx *
        Math.sin(t * Math.PI);
      const y = linearY + wave;

      const tiltDeg =
        creature.kind === 'bird'
          ? Math.cos(t * Math.PI * creature.waveFrequency) * 6 * flipX
          : creature.kind === 'butterfly'
            ? Math.cos(t * Math.PI * creature.waveFrequency) * 10 * flipX
            : 0;

      const maxOpacity = creature.kind === 'firefly' ? 0.68 : 0.72;
      const opacity = t < 0.08 ? (t / 0.08) * maxOpacity : t > 0.9 ? ((1 - t) / 0.1) * maxOpacity : maxOpacity;

      keyframes.push({
        transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scaleX(${flipX}) scale(${creature.scale.toFixed(2)}) rotate(${tiltDeg.toFixed(1)}deg)`,
        opacity: Number(Math.max(0, opacity).toFixed(2)),
        offset: t,
      });
    }

    const anim = el.animate(keyframes, {
      duration: creature.durationMs,
      easing: 'linear',
      fill: 'forwards',
    });

    anim.onfinish = () => onComplete(creature.id);
    return () => {
      anim.cancel();
    };
  }, [creature, onComplete]);

  return (
    <div
      ref={elRef}
      className="absolute top-0 left-0 will-change-transform opacity-0"
      aria-hidden="true"
    >
      {creature.kind === 'bird' ? (
        <svg viewBox="0 0 36 20" className="w-7 h-4 overflow-visible">
          <g
            className="animate-farm-bird-flap"
            style={{ animationDuration: `${creature.flapDurationSec}s` }}
          >
            <path
              d="M3 13 Q10 4 18 11 Q26 4 33 13 Q26 9 18 13 Q10 9 3 13 Z"
              fill={creature.tint}
              opacity="0.78"
            />
          </g>
        </svg>
      ) : creature.kind === 'firefly' ? (
        <span
          className="block w-2 h-2 rounded-full"
          style={{
            backgroundColor: creature.tint,
            boxShadow: `0 0 10px 3px ${creature.tint}`,
          }}
        />
      ) : (
        <svg viewBox="0 0 28 24" className="w-5 h-5 overflow-visible">
          <g
            className="animate-farm-butterfly-flap"
            style={{ animationDuration: `${creature.flapDurationSec}s` }}
          >
            <path
              d="M14 12 C9 4, 2 5, 4 12 C5 16, 10 16, 14 13 Z"
              fill={creature.tint}
              opacity="0.75"
            />
            <path
              d="M14 12 C19 4, 26 5, 24 12 C23 16, 18 16, 14 13 Z"
              fill={creature.tint}
              opacity="0.75"
            />
            <path
              d="M14 13 C10 15, 7 20, 10 21 C12 21, 13 17, 14 14 Z"
              fill={creature.tint}
              opacity="0.6"
            />
            <path
              d="M14 13 C18 15, 21 20, 18 21 C16 21, 15 17, 14 14 Z"
              fill={creature.tint}
              opacity="0.6"
            />
          </g>
          <ellipse cx="14" cy="13" rx="1" ry="4" fill="#4B3E2A" opacity="0.55" />
        </svg>
      )}
    </div>
  );
};

export const PastoralBackdrop: React.FC = () => {
  const { themeMode } = useGame();
  const palette = THEME_PALETTE[themeMode];
  const isNight = themeMode === 'night';

  const [creatures, setCreatures] = useState<AmbientCreature[]>([]);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const nextIdRef = useRef(1);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    setCreatures([]);
    if (reducedMotion) {
      return;
    }

    let primaryTimer: number | null = null;
    let secondaryTimer: number | null = null;
    let disposed = false;

    const scheduleSpawn = (kind: CreatureKind, initialDelayMs?: number) => {
      if (disposed) return;
      const delay = initialDelayMs ?? Math.round(randBetween(4200, 9200));
      const timerId = window.setTimeout(() => {
        if (disposed) return;
        if (document.visibilityState === 'visible') {
          setCreatures((prev) => {
            const activeOfKind = prev.filter((c) => c.kind === kind).length;
            const limit = kind === 'firefly' ? 3 : 2;
            if (activeOfKind >= limit) {
              return prev;
            }
            const id = nextIdRef.current++;
            return [...prev, createCreature(id, kind)];
          });
        }
        scheduleSpawn(kind);
      }, delay);

      if (kind === 'bird' || kind === 'firefly') {
        primaryTimer = timerId;
      } else {
        secondaryTimer = timerId;
      }
    };

    if (isNight) {
      scheduleSpawn('firefly', Math.round(randBetween(800, 2200)));
    } else {
      scheduleSpawn('bird', Math.round(randBetween(900, 2200)));
      scheduleSpawn('butterfly', Math.round(randBetween(1800, 3400)));
    }

    return () => {
      disposed = true;
      if (primaryTimer) window.clearTimeout(primaryTimer);
      if (secondaryTimer) window.clearTimeout(secondaryTimer);
    };
  }, [reducedMotion, isNight]);

  const handleCreatureComplete = React.useCallback((id: number) => {
    setCreatures((prev) => prev.filter((c) => c.id !== id));
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {/* Horizon sky + layered rolling hills & cypress silhouettes */}
      <div className="absolute inset-x-0 top-0 h-80 opacity-85">
        <svg
          viewBox="0 0 1440 320"
          preserveAspectRatio="none"
          className="w-full h-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <radialGradient id="nightMoonGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#0B1124" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Soft golden sun glow in daytime */}
          <circle
            cx="180"
            cy="56"
            r="84"
            fill="#FDE68A"
            opacity={isNight ? 0 : 0.25}
            style={{ transition: 'opacity 800ms ease-in-out' }}
          />

          {/* Moon & nebula glow fade in smoothly */}
          <g
            data-night-fx="true"
            style={{
              opacity: isNight ? 1 : 0,
              transition: `opacity 900ms ease-out ${isNight ? '120ms' : '0ms'}`,
            }}
          >
            <circle cx="1220" cy="64" r="95" fill="url(#nightMoonGlow)" />
            <path
              d="M1226 38 A22 22 0 1 0 1244 74 A18 18 0 1 1 1226 38 Z"
              fill="#FEF3C7"
              opacity="0.92"
            />
          </g>

          {/* Soft stars */}
          {NIGHT_STARS.map((star, idx) => (
            <g
              key={idx}
              data-night-fx="true"
              style={{
                opacity: isNight ? 1 : 0,
                transitionProperty: 'opacity',
                transitionDuration: '1000ms',
                transitionTimingFunction: 'ease-out',
                transitionDelay: isNight ? `${star.fadeDelayMs}ms` : '0ms',
              }}
            >
              <circle
                cx={star.cx}
                cy={star.cy}
                r={star.r}
                fill="#E0E7FF"
                className={reducedMotion ? undefined : 'animate-farm-star'}
                style={reducedMotion ? { opacity: 0.7 } : { animationDelay: star.delay }}
              />
            </g>
          ))}

          {/* Distant rolling hills + soft cypress silhouettes */}
          <path
            d="M0,185 C220,138 460,218 720,174 C980,130 1210,186 1440,152 L1440,320 L0,320 Z"
            fill={palette.horizonHillBack}
            opacity={isNight ? '0.68' : '0.52'}
            style={{ transition: 'fill 750ms ease-in-out, opacity 750ms ease-in-out' }}
          />
          <path
            d="M130,172 Q134,142 138,172 M146,174 Q150,148 154,174 M1280,162 Q1285,134 1290,162 M1302,165 Q1306,142 1310,165"
            fill={palette.horizonHillBack}
            opacity={isNight ? '0.7' : '0.45'}
          />
          <path
            d="M0,248 C320,210 640,268 960,234 C1180,210 1330,242 1440,226 L1440,320 L0,320 Z"
            fill={palette.horizonHillFront}
            opacity={isNight ? '0.82' : '0.72'}
            style={{ transition: 'fill 750ms ease-in-out, opacity 750ms ease-in-out' }}
          />

          {reducedMotion && (
            <g
              data-night-fx="true"
              style={{
                opacity: isNight ? 0 : 1,
                transition: 'opacity 500ms ease-out',
              }}
            >
              <path
                d="M210 92 Q216 84 222 90 Q228 84 234 92 Q228 89 222 92 Q216 89 210 92 Z"
                fill="#5E7563"
                opacity="0.55"
              />
              <path
                d="M1180 116 Q1185 110 1190 115 Q1195 110 1200 116 Q1195 113 1190 116 Q1185 113 1180 116 Z"
                fill="#6C8371"
                opacity="0.5"
              />
            </g>
          )}
        </svg>
      </div>

      {/* Subtle bottom meadow band for grounded depth behind scrolling cards */}
      <div
        className="absolute inset-x-0 bottom-0 h-24 opacity-40"
        style={{
          background: isNight
            ? 'linear-gradient(to top, rgba(13, 21, 48, 0.7), transparent)'
            : 'linear-gradient(to top, rgba(182, 206, 158, 0.45), transparent)',
        }}
      />

      {/* Ambient decorative creatures strictly behind z-10 content */}
      {!reducedMotion &&
        creatures.map((creature) => (
          <CreatureSprite
            key={creature.id}
            creature={creature}
            onComplete={handleCreatureComplete}
          />
        ))}
    </div>
  );
};
