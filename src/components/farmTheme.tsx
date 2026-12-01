import React from 'react';
import { DeliProductId, HousingType, ProductId, ThemeMode } from '../types/game';

export const FARM_LAND_VALLEY_IMAGE = '/src/assets/images/farm_land_valley_1796054528568.webp';

export const THEME_PALETTE: Record<
  ThemeMode,
  {
    label: string;
    pageBgClass: string;
    horizonHillBack: string;
    horizonHillFront: string;
    chartIncome: string;
    chartExpense: string;
    chartNet: string;
    chartGrid: string;
    chartAxisText: string;
  }
> = {
  day: {
    label: 'Gündüz',
    pageBgClass: 'bg-gradient-to-b from-[#DCEFE0] via-[#F4F2E7] to-[#EAE3CF] text-[#1B2A1E]',
    horizonHillBack: '#C9DFBF',
    horizonHillFront: '#DCE8CE',
    chartIncome: '#1F7A4C',
    chartExpense: '#D97706',
    chartNet: '#2563EB',
    chartGrid: '#E3EAD9',
    chartAxisText: '#5A6B5C',
  },
  night: {
    label: 'Gece',
    pageBgClass: 'bg-gradient-to-b from-[#090F22] via-[#101833] to-[#171834] text-[#EEF2FF]',
    horizonHillBack: '#152042',
    horizonHillFront: '#1B274C',
    chartIncome: '#34D399',
    chartExpense: '#FBBF24',
    chartNet: '#A78BFA',
    chartGrid: '#2B3863',
    chartAxisText: '#A8B5D9',
  },
};

const HERO_SKY_STARS = [
  { left: '8%', top: '12%', size: 2, twinkleDelay: '0.2s', fadeDelayMs: 180 },
  { left: '16%', top: '7%', size: 2.5, twinkleDelay: '1.1s', fadeDelayMs: 300 },
  { left: '25%', top: '14%', size: 1.5, twinkleDelay: '0.6s', fadeDelayMs: 440 },
  { left: '34%', top: '9%', size: 2.5, twinkleDelay: '1.9s', fadeDelayMs: 240 },
  { left: '43%', top: '17%', size: 1.5, twinkleDelay: '2.5s', fadeDelayMs: 560 },
  { left: '52%', top: '8%', size: 2.5, twinkleDelay: '0.9s', fadeDelayMs: 360 },
  { left: '61%', top: '15%', size: 2, twinkleDelay: '1.5s', fadeDelayMs: 620 },
  { left: '69%', top: '7%', size: 2, twinkleDelay: '2.2s', fadeDelayMs: 280 },
  { left: '76%', top: '16%', size: 1.5, twinkleDelay: '0.4s', fadeDelayMs: 500 },
  { left: '91%', top: '11%', size: 2, twinkleDelay: '1.7s', fadeDelayMs: 400 },
  { left: '95%', top: '19%', size: 1.5, twinkleDelay: '2.7s', fadeDelayMs: 680 },
];

export const WarmWindowLights: React.FC<{
  active: boolean;
  variant?: 'hero' | 'estate' | 'vineyard' | 'palace' | 'building';
  lights?: ReadonlyArray<{
    top: string;
    left: string;
    widthClass?: string;
    delay?: string;
  }>;
}> = ({ active, variant = 'building', lights }) => {
  const isHero =
    Boolean(lights) ||
    variant === 'hero' ||
    variant === 'estate' ||
    variant === 'vineyard' ||
    variant === 'palace';

  const resolvedLights = lights ?? [];

  return (
    <div
      aria-hidden="true"
      data-night-fx="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-700 ease-in-out ${
        active ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Evening twilight atmosphere over daylight illustration */}
      <div
        data-night-fx="true"
        className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
          isHero
            ? 'bg-gradient-to-b from-[#0A112A]/62 via-[#121D42]/30 to-[#0B1024]/38'
            : 'bg-gradient-to-b from-[#0E1633]/48 via-[#121C3F]/18 to-[#0B1024]/32'
        }`}
      />

      {isHero ? (
        <>
          {/* Soft crescent moon in hero upper-right sky */}
          <div
            data-night-fx="true"
            style={{
              opacity: active ? 1 : 0,
              transform: active ? 'translateY(0)' : 'translateY(-4px)',
              transitionProperty: 'opacity, transform',
              transitionDuration: '900ms',
              transitionTimingFunction: 'ease-out',
              transitionDelay: active ? '160ms' : '0ms',
            }}
            className="absolute top-[7%] right-[13%] w-8 h-8 rounded-full flex items-center justify-center"
          >
            <span className="absolute inset-0 rounded-full bg-[#A78BFA]/20 blur-md" />
            <svg viewBox="0 0 28 28" className="relative w-5 h-5 drop-shadow-[0_0_8px_rgba(254,243,199,0.55)]">
              <path
                d="M16 4 A9.5 9.5 0 1 0 23.5 19.5 A7.8 7.8 0 1 1 16 4 Z"
                fill="#FEF3C7"
              />
            </svg>
          </div>

          {/* Hero sky stars */}
          {HERO_SKY_STARS.map((star, idx) => (
            <span
              key={idx}
              data-night-fx="true"
              style={{
                left: star.left,
                top: star.top,
                opacity: active ? 1 : 0,
                transitionProperty: 'opacity',
                transitionDuration: '1000ms',
                transitionTimingFunction: 'ease-out',
                transitionDelay: active ? `${star.fadeDelayMs}ms` : '0ms',
              }}
              className="absolute"
            >
              <span
                className="block rounded-full bg-[#E8EEFF] animate-farm-star"
                style={{
                  width: `${star.size}px`,
                  height: `${star.size}px`,
                  animationDelay: star.twinkleDelay,
                  boxShadow: '0 0 6px 1px rgba(224, 231, 255, 0.75)',
                }}
              />
            </span>
          ))}

          {active && (
            <span
              data-night-fx="true"
              className="pointer-events-none absolute top-[12%] left-[22%] w-16 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-[#E0E7FF] to-white animate-farm-shooting-star"
            />
          )}

          {resolvedLights.map((win, idx) => (
            <span
              key={idx}
              data-night-fx="true"
              style={{
                top: win.top,
                left: win.left,
                opacity: active ? 1 : 0,
                transform: active ? 'scale(1)' : 'scale(0.75)',
                transitionProperty: 'opacity, transform',
                transitionDuration: '650ms',
                transitionTimingFunction: 'ease-out',
                transitionDelay: active ? (win.delay ?? '260ms') : '0ms',
              }}
              className={`absolute ${win.widthClass ?? 'w-2.5 h-3 rounded-[2px]'} bg-[#FDE68A]/85 shadow-[0_0_16px_6px_rgba(251,191,36,0.52)] animate-farm-warm-glow`}
            />
          ))}
        </>
      ) : (
        <>
          <span
            data-night-fx="true"
            style={{
              opacity: active ? 1 : 0,
              transform: active ? 'scale(1)' : 'scale(0.75)',
              transitionProperty: 'opacity, transform',
              transitionDuration: '650ms',
              transitionTimingFunction: 'ease-out',
              transitionDelay: active ? '220ms' : '0ms',
            }}
            className="absolute top-[36%] left-[28%] w-2.5 h-3 rounded-[2px] bg-[#FDE68A]/90 shadow-[0_0_14px_5px_rgba(251,191,36,0.58)] animate-farm-warm-glow"
          />
          <span
            data-night-fx="true"
            style={{
              opacity: active ? 1 : 0,
              transform: active ? 'scale(1)' : 'scale(0.75)',
              transitionProperty: 'opacity, transform',
              transitionDuration: '650ms',
              transitionTimingFunction: 'ease-out',
              transitionDelay: active ? '340ms' : '0ms',
            }}
            className="absolute top-[42%] right-[24%] w-2 h-2.5 rounded-[2px] bg-[#FCD34D]/85 shadow-[0_0_12px_4px_rgba(245,158,11,0.52)] animate-farm-warm-glow"
          />
          <span
            data-night-fx="true"
            style={{
              opacity: active ? 1 : 0,
              transform: active ? 'scale(1)' : 'scale(0.75)',
              transitionProperty: 'opacity, transform',
              transitionDuration: '650ms',
              transitionTimingFunction: 'ease-out',
              transitionDelay: active ? '420ms' : '0ms',
            }}
            className="absolute top-[22%] right-[12%] w-1.5 h-1.5 rounded-full bg-[#FEF3C7] shadow-[0_0_14px_5px_rgba(253,224,71,0.48)] animate-farm-warm-glow"
          />
        </>
      )}
    </div>
  );
};

export interface HousingThemeConfig {
  imageUrl: string;
  imageAlt: string;
  accentColor: string;
  barColor: string;
  headerBg: string;
  tintBg: string;
  borderColor: string;
  label: string;
}

export const HOUSING_THEME: Record<HousingType, HousingThemeConfig> = {
  [HousingType.COOP]: {
    imageUrl: '/src/assets/images/building_coop_v2_1796110181354.jpg',
    imageAlt: 'Kiremit çatılı ahşap köy kümesi',
    accentColor: '#B45309',
    barColor: '#D97706',
    headerBg: 'bg-[#FFF7E8]',
    tintBg: 'bg-[#FFFDF8]',
    borderColor: 'border-[#E7D4B5]',
    label: 'Kanatlı Avlusu',
  },
  [HousingType.FOLD]: {
    imageUrl: '/src/assets/images/farm_fold_building_1796054526834.webp',
    imageAlt: 'Taş ve ahşap kır ağılı',
    accentColor: '#1F7A4C',
    barColor: '#2E8B57',
    headerBg: 'bg-[#EEF6EF]',
    tintBg: 'bg-[#FAFDF9]',
    borderColor: 'border-[#C9DEC9]',
    label: 'Yeşil Mera Ağılı',
  },
  [HousingType.APIARY]: {
    imageUrl: '/src/assets/images/farm_apiary_building_1796054527378.webp',
    imageAlt: 'Kır çiçekleri arasında ahşap arı kovanları',
    accentColor: '#A16207',
    barColor: '#EAB308',
    headerBg: 'bg-[#FEF9E3]',
    tintBg: 'bg-[#FFFEF7]',
    borderColor: 'border-[#EADBA3]',
    label: 'Çiçekli Kovanlık',
  },
  [HousingType.BARN]: {
    imageUrl: '/src/assets/images/building_barn_v2_1796110181860.jpg',
    imageAlt: 'Taş temelli büyük ahşap çiftlik ahırı',
    accentColor: '#9A3412',
    barColor: '#C2410C',
    headerBg: 'bg-[#FDF0EA]',
    tintBg: 'bg-[#FFFBF9]',
    borderColor: 'border-[#E6C8BC]',
    label: 'Büyükbaş Ahırı',
  },
};

export const CoinMedallion: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    <defs>
      <radialGradient id="game-coin-grad" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#FFF7B2" />
        <stop offset="50%" stopColor="#FBBF24" />
        <stop offset="100%" stopColor="#B45309" />
      </radialGradient>
    </defs>
    <circle cx="14" cy="14" r="12" fill="url(#game-coin-grad)" stroke="#78350F" strokeWidth="1.8" />
    <circle cx="14" cy="14" r="8.5" fill="none" stroke="#FEF08A" strokeWidth="1.2" opacity="0.85" />
    <path d="M14 8.5 L15.7 12.2 L19.6 12.7 L16.7 15.4 L17.5 19.3 L14 17.3 L10.5 19.3 L11.3 15.4 L8.4 12.7 L12.3 12.2 Z" fill="#FFFBEB" stroke="#92400E" strokeWidth="1" strokeLinejoin="round" />
  </svg>
);

export const FarmCrestEmblem: React.FC<{ className?: string }> = ({ className = 'w-8 h-8' }) => (
  <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
    <defs>
      <linearGradient id="crest-sky" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#2D9A5E" />
        <stop offset="100%" stopColor="#165B38" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="36" height="36" rx="11" fill="url(#crest-sky)" stroke="#3A2514" strokeWidth="2" />
    <path d="M5 27 Q20 20 35 27 L35 34 Q35 36 33 36 L7 36 Q5 36 5 34 Z" fill="#7AC75B" />
    <circle cx="30" cy="11" r="3.6" fill="#FDE047" stroke="#B45309" strokeWidth="1.1" />
    {/* Cozy terracotta barn crest */}
    <rect x="12" y="19" width="16" height="11" rx="1.5" fill="#FFF7E6" stroke="#3A2514" strokeWidth="1.5" />
    <path d="M9.5 20 L20 10.5 L30.5 20 Z" fill="#C2412D" stroke="#3A2514" strokeWidth="1.6" strokeLinejoin="round" />
    <rect x="17" y="22.5" width="6" height="7.5" rx="1" fill="#8B572A" stroke="#3A2514" strokeWidth="1.2" />
    <circle cx="20" cy="16" r="1.6" fill="#FDE68A" />
  </svg>
);

export type GameIconKey =
  | 'home'
  | 'market'
  | 'housing'
  | 'warehouse'
  | 'deli'
  | 'quests'
  | 'feed'
  | 'upgrades'
  | 'profile'
  | 'animals'
  | 'land';

export const GameNavEmblem: React.FC<{ icon: GameIconKey; className?: string }> = ({
  icon,
  className = 'w-5 h-5',
}) => {
  switch (icon) {
    case 'home':
      return (
        <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
          <path d="M4 14 L14 5 L24 14 L22 14 L22 23 L6 23 L6 14 Z" fill="#FFF5DF" stroke="#3A2514" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M3 14 L14 4 L25 14" fill="none" stroke="#C2412D" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="11.5" y="15.5" width="5" height="7.5" rx="1" fill="#8B572A" stroke="#3A2514" strokeWidth="1.3" />
          <circle cx="14" cy="10.5" r="1.5" fill="#FBBF24" />
        </svg>
      );
    case 'market':
      return (
        <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
          <path d="M5 12 H23 L21.5 23.5 H6.5 Z" fill="#FDE68A" stroke="#3A2514" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M9 12 C9 7.5 19 7.5 19 12" fill="none" stroke="#B45309" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="11.5" cy="17.5" r="2" fill="#DC2626" />
          <circle cx="16.5" cy="17.5" r="2" fill="#22C55E" />
        </svg>
      );
    case 'housing':
      return (
        <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
          <path d="M5 13 L14 5.5 L23 13 V23 H5 Z" fill="#E6C79C" stroke="#3A2514" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M3.5 13.5 L14 5 L24.5 13.5" fill="none" stroke="#B45309" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M10.5 23 V16 Q14 13.5 17.5 16 V23 Z" fill="#6F4322" stroke="#3A2514" strokeWidth="1.4" />
        </svg>
      );
    case 'warehouse':
      return (
        <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
          <rect x="5" y="9" width="18" height="14" rx="2.5" fill="#D4A373" stroke="#3A2514" strokeWidth="1.8" />
          <path d="M5 14 H23" stroke="#3A2514" strokeWidth="1.5" />
          <path d="M9 9 V23 M19 9 V23" stroke="#8B572A" strokeWidth="1.5" />
          <rect x="11.5" y="11" width="5" height="6" rx="1" fill="#FDE68A" stroke="#3A2514" strokeWidth="1.2" />
        </svg>
      );
    case 'deli':
      return (
        <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
          <rect x="5" y="12" width="18" height="11" rx="1.5" fill="#FFF7E2" stroke="#3A2514" strokeWidth="1.8" />
          <path d="M3.5 12 L6 6 H22 L24.5 12 Z" fill="#DC2626" stroke="#3A2514" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M9 6 L8.5 12 M14 6 V12 M19 6 L19.5 12" stroke="#FFFDF7" strokeWidth="2.2" />
          <circle cx="14" cy="18" r="2.8" fill="#FBBF24" stroke="#92400E" strokeWidth="1.2" />
        </svg>
      );
    case 'feed':
      return (
        <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
          <path d="M8 9 C7 15 6 23 14 23 C22 23 21 15 20 9 Z" fill="#E9C48A" stroke="#3A2514" strokeWidth="1.8" />
          <path d="M9 9 Q14 12 19 9" fill="none" stroke="#92400E" strokeWidth="2" />
          <circle cx="14" cy="16" r="3" fill="#F59E0B" />
        </svg>
      );
    case 'animals':
      return (
        <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
          <circle cx="14" cy="15" r="7.5" fill="#FDE68A" stroke="#3A2514" strokeWidth="1.8" />
          <path d="M11 8 C11 5 14 5 14.5 7.5 C16 5 18 6 17 8.5" fill="#DC2626" stroke="#3A2514" strokeWidth="1.3" />
          <path d="M21 14 L25 15 L21 17 Z" fill="#F59E0B" stroke="#3A2514" strokeWidth="1.3" />
          <circle cx="16.5" cy="13.5" r="1.4" fill="#18120C" />
        </svg>
      );
    case 'land':
      return (
        <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
          <path d="M3 20 Q10 12 16 17 Q21 14 25 18 V24 H3 Z" fill="#6BBF59" stroke="#3A2514" strokeWidth="1.6" />
          <circle cx="20" cy="8" r="3.5" fill="#FDE047" stroke="#B45309" strokeWidth="1.2" />
        </svg>
      );
    case 'quests':
    default:
      return (
        <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
          <rect x="6" y="5" width="16" height="19" rx="3" fill="#FFF7DF" stroke="#3A2514" strokeWidth="1.8" />
          <rect x="10" y="3.5" width="8" height="3.5" rx="1.5" fill="#B45309" stroke="#3A2514" strokeWidth="1.2" />
          <path d="M10 12 H18 M10 16 H17 M10 20 H15" stroke="#8B572A" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
  }
};

export const ArtifactCollectionEmblem: React.FC<{ className?: string }> = ({
  className = 'w-5 h-5',
}) => (
  <svg viewBox="0 0 28 28" className={className} aria-hidden="true">
    {/* Warm timber & gold heirloom treasure chest */}
    <path
      d="M4.5 12 C4.5 7.5 8 5.5 14 5.5 C20 5.5 23.5 7.5 23.5 12 Z"
      fill="#F59E0B"
      stroke="#3A2514"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <rect
      x="4.5"
      y="12"
      width="19"
      height="11"
      rx="2.5"
      fill="#B45309"
      stroke="#3A2514"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    {/* Gold metal bands */}
    <path d="M8.5 6.2 V22.8 M19.5 6.2 V22.8" stroke="#FDE68A" strokeWidth="2" />
    <path d="M4.5 12 H23.5" stroke="#3A2514" strokeWidth="1.7" />
    {/* Emerald gem clasp */}
    <rect
      x="11.5"
      y="10"
      width="5"
      height="5.5"
      rx="1.5"
      fill="#FDE68A"
      stroke="#3A2514"
      strokeWidth="1.4"
    />
    <circle cx="14" cy="12.7" r="1.4" fill="#1F7A4C" />
    {/* Subtle sparkle accent */}
    <path
      d="M22.5 4.2 L23.2 5.8 L24.8 6.5 L23.2 7.2 L22.5 8.8 L21.8 7.2 L20.2 6.5 L21.8 5.8 Z"
      fill="#FDE047"
    />
  </svg>
);

export const ProductEmblem: React.FC<{ productId: ProductId; className?: string }> = ({
  productId,
  className = 'w-12 h-12',
}) => {
  switch (productId) {
    case ProductId.EGG:
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="prod-egg-bg" cx="50%" cy="40%" r="65%">
              <stop offset="0%" stopColor="#FFFDF4" />
              <stop offset="100%" stopColor="#F5DFB0" />
            </radialGradient>
          </defs>
          <rect x="2" y="2" width="52" height="52" rx="14" fill="url(#prod-egg-bg)" stroke="#CEAA69" strokeWidth="2" />
          {/* Golden straw nest */}
          <path d="M10 38 Q28 45 46 38 Q42 44 28 45 Q14 44 10 38 Z" fill="#E3B34C" stroke="#784915" strokeWidth="1.5" />
          {/* Speckled brown & cream eggs */}
          <ellipse cx="22" cy="29" rx="9" ry="12" fill="#FFFDF8" stroke="#5A3921" strokeWidth="2" transform="rotate(-12 22 29)" />
          <ellipse cx="34" cy="28" rx="9" ry="12" fill="#F2B880" stroke="#5A3921" strokeWidth="2" transform="rotate(11 34 28)" />
          <circle cx="32" cy="23" r="1.1" fill="#8B572A" opacity="0.6" />
          <circle cx="37" cy="30" r="1.2" fill="#8B572A" opacity="0.6" />
          <ellipse cx="19" cy="23" rx="2" ry="3.5" fill="#FFFFFF" opacity="0.7" transform="rotate(-15 19 23)" />
        </svg>
      );
    case ProductId.SHEEP_MILK:
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="2" y="2" width="52" height="52" rx="14" fill="#EAF6EC" stroke="#9AC9A6" strokeWidth="2" />
          {/* Rustic metal/ceramic milk churn */}
          <path d="M18 20 L38 20 L40 27 L40 43 Q40 45 38 45 L18 45 Q16 45 16 43 L16 27 Z" fill="#F8FAFC" stroke="#3A4E3F" strokeWidth="2.1" strokeLinejoin="round" />
          <rect x="21" y="14" width="14" height="5" rx="2" fill="#94A3B8" stroke="#3A4E3F" strokeWidth="1.8" />
          <path d="M17 30 Q28 33 39 30 L39 43 L17 43 Z" fill="#DCFCE7" opacity="0.7" />
          <circle cx="28" cy="34" r="5" fill="#86EFAC" stroke="#1F7A4C" strokeWidth="1.5" />
        </svg>
      );
    case ProductId.GOAT_MILK:
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="2" y="2" width="52" height="52" rx="14" fill="#E8F4FA" stroke="#92C3DC" strokeWidth="2" />
          <path d="M22 14 L34 14 L34 20 L38 26 L38 43 Q38 45 36 45 L20 45 Q18 45 18 43 L18 26 L22 20 Z" fill="#FFFFFF" stroke="#2F5973" strokeWidth="2.1" strokeLinejoin="round" />
          <rect x="20.5" y="11" width="15" height="4" rx="1.5" fill="#3B82A6" stroke="#2F5973" strokeWidth="1.5" />
          <rect x="21" y="29" width="14" height="9" rx="2" fill="#BAE6FD" stroke="#2F5973" strokeWidth="1.2" />
          <path d="M25 33.5 H31" stroke="#0369A1" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case ProductId.HONEY:
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="2" y="2" width="52" height="52" rx="14" fill="#FEF4CC" stroke="#E0B64B" strokeWidth="2" />
          <rect x="16" y="19" width="24" height="25" rx="7" fill="#F59E0B" stroke="#78350F" strokeWidth="2.1" />
          <rect x="19" y="12" width="18" height="6" rx="2.5" fill="#92400E" stroke="#451A03" strokeWidth="1.6" />
          <path d="M20 21 L23 26 L27 23 L31 27 L35 21" fill="#FEF08A" />
          <polygon points="28,28 32,30.5 32,35.5 28,38 24,35.5 24,30.5" fill="#FDE68A" stroke="#B45309" strokeWidth="1.2" />
        </svg>
      );
    case ProductId.COW_MILK:
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="2" y="2" width="52" height="52" rx="14" fill="#EEF3F7" stroke="#B5C4D4" strokeWidth="2" />
          <path d="M22 13 L34 13 L34 19 L38 25 L38 43 Q38 45 36 45 L20 45 Q18 45 18 43 L18 25 L22 19 Z" fill="#FFFFFF" stroke="#334155" strokeWidth="2.1" strokeLinejoin="round" />
          <rect x="21" y="10" width="14" height="4" rx="1.5" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.4" />
          <rect x="21" y="28" width="14" height="10" rx="2" fill="#E2E8F0" stroke="#475569" strokeWidth="1.2" />
          <circle cx="28" cy="33" r="2.5" fill="#334155" />
        </svg>
      );
    case ProductId.BEEF:
    default:
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="2" y="2" width="52" height="52" rx="14" fill="#FCE8E3" stroke="#DDA394" strokeWidth="2" />
          <path d="M13 33 Q12 18 28 16 Q44 16 44 29 Q44 41 27 41 Q15 41 13 33 Z" fill="#B91C1C" stroke="#5C1414" strokeWidth="2.1" />
          <circle cx="22" cy="27" r="4" fill="#FFF5F2" stroke="#991B1B" strokeWidth="1.2" />
          <path d="M29 22 Q34 27 31 35" stroke="#FCA5A5" strokeWidth="2.6" strokeLinecap="round" fill="none" />
          <path d="M35 24 Q38 28 36 33" stroke="#FECACA" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </svg>
      );
  }
};

export const DeliEmblem: React.FC<{ recipeId: DeliProductId; className?: string }> = ({
  recipeId,
  className = 'w-12 h-12',
}) => {
  switch (recipeId) {
    case DeliProductId.EGG_CARTON:
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="2" y="2" width="52" height="52" rx="14" fill="#FFF2D1" stroke="#DCB86C" strokeWidth="2" />
          <rect x="10" y="26" width="36" height="17" rx="4.5" fill="#D4A373" stroke="#5A3921" strokeWidth="2" />
          <circle cx="19" cy="25" r="5" fill="#FFFDF7" stroke="#9A6B38" strokeWidth="1.7" />
          <circle cx="28" cy="25" r="5" fill="#F7CFA0" stroke="#9A6B38" strokeWidth="1.7" />
          <circle cx="37" cy="25" r="5" fill="#FFFDF7" stroke="#9A6B38" strokeWidth="1.7" />
          <path d="M15 34 H41" stroke="#8B572A" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case DeliProductId.TULUM_CHEESE:
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="2" y="2" width="52" height="52" rx="14" fill="#FEF5D4" stroke="#DEC26F" strokeWidth="2" />
          <path d="M13 37 L16 20 L40 16 L43 33 Q43 40 28 41 Q13 41 13 37 Z" fill="#FDE047" stroke="#854D0E" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="23" cy="29" r="2.8" fill="#CA8A04" opacity="0.65" />
          <circle cx="33" cy="25" r="2.2" fill="#CA8A04" opacity="0.65" />
          <circle cx="32" cy="34" r="2.5" fill="#CA8A04" opacity="0.65" />
        </svg>
      );
    case DeliProductId.GOAT_CHEESE:
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="2" y="2" width="52" height="52" rx="14" fill="#EBF5FA" stroke="#A8CADE" strokeWidth="2" />
          <ellipse cx="28" cy="24" rx="16" ry="7.5" fill="#FFFFFF" stroke="#475569" strokeWidth="2" />
          <path d="M12 24 L12 35 Q28 42 44 35 L44 24" fill="#F8FAFC" stroke="#475569" strokeWidth="2" />
          <path d="M18 24 L28 31 L37 24" stroke="#94A3B8" strokeWidth="1.8" fill="none" />
        </svg>
      );
    case DeliProductId.CHURN_BUTTER:
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="2" y="2" width="52" height="52" rx="14" fill="#FFF4CC" stroke="#DFB953" strokeWidth="2" />
          <rect x="11" y="33" width="34" height="7" rx="3.5" fill="#A16207" stroke="#5A3921" strokeWidth="1.8" />
          <rect x="15" y="20" width="26" height="14" rx="3.5" fill="#FACC15" stroke="#854D0E" strokeWidth="2" />
          <path d="M19 24 L35 24" stroke="#FEF9C3" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case DeliProductId.JAR_HONEY:
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="2" y="2" width="52" height="52" rx="14" fill="#FEEFC2" stroke="#E0AE42" strokeWidth="2" />
          <rect x="15" y="18" width="26" height="26" rx="6" fill="#F59E0B" stroke="#78350F" strokeWidth="2" />
          <path d="M15 15 L41 15 L38 20 L18 20 Z" fill="#DC2626" stroke="#7F1D1D" strokeWidth="1.6" />
          <rect x="20" y="27" width="16" height="10" rx="2.5" fill="#FFFBEB" stroke="#B45309" strokeWidth="1.2" />
        </svg>
      );
    case DeliProductId.HOMEMADE_SUCUK:
    default:
      return (
        <svg viewBox="0 0 56 56" className={className} aria-hidden="true">
          <rect x="2" y="2" width="52" height="52" rx="14" fill="#FAE5DF" stroke="#D99B8C" strokeWidth="2" />
          <path d="M15 23 Q15 42 28 42 Q41 42 41 23" stroke="#7F1D1D" strokeWidth="9.5" strokeLinecap="round" fill="none" />
          <path d="M15 23 Q15 42 28 42 Q41 42 41 23" stroke="#DC2626" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          <path d="M15 20 L15 14 M41 20 L41 14" stroke="#92400E" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
  }
};
