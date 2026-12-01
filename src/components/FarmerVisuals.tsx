import React from 'react';
import { Award, Crown, Flower2, Signpost, Sparkles, Sprout, Star, Wind } from 'lucide-react';
import { GAME_BRAND } from '../economy/config';
import { FarmerCosmeticItem, ThemeMode } from '../types/game';

export const CosmeticIcon: React.FC<{
  iconKey: FarmerCosmeticItem['iconKey'];
  className?: string;
}> = ({ iconKey, className = 'w-4 h-4' }) => {
  switch (iconKey) {
    case 'award':
      return <Award className={className} aria-hidden="true" />;
    case 'crown':
      return <Crown className={className} aria-hidden="true" />;
    case 'sign':
      return <Signpost className={className} aria-hidden="true" />;
    case 'flower':
      return <Flower2 className={className} aria-hidden="true" />;
    case 'windmill':
      return <Wind className={className} aria-hidden="true" />;
    case 'lantern':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'star':
      return <Star className={className} aria-hidden="true" />;
    case 'sprout':
    default:
      return <Sprout className={className} aria-hidden="true" />;
  }
};

export const FarmSignPlaque: React.FC<{
  signId: string;
  titleName?: string;
  themeMode: ThemeMode;
}> = ({ signId, titleName, themeMode }) => {
  const isGolden = signId === 'sign_golden';
  const isValley = signId === 'sign_valley';
  const isWood = signId === 'sign_wood';

  const frameClass = isValley
    ? 'bg-[#1F5E3D]/92 border-[#FDE047]/80 text-[#FFFDF5]'
    : isGolden
      ? 'bg-[#5A3D12]/92 border-[#FBBF24] text-[#FEF3C7]'
      : isWood
        ? 'bg-[#4E3219]/92 border-[#D4A373] text-[#FFF8EB]'
        : themeMode === 'night'
          ? 'bg-[#172142]/88 border-[#64748B]/70 text-[#EEF2FF]'
          : 'bg-[#2C442F]/85 border-[#D7E0CB]/80 text-[#FFFDF8]';

  return (
    <div
      aria-hidden="true"
      data-scene-sign={signId}
      className={`pointer-events-none inline-flex items-center gap-1.5 sm:gap-2.5 px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg sm:rounded-xl border backdrop-blur-xs shadow-md transition-colors duration-700 max-w-full ${frameClass}`}
    >
      <Signpost className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 opacity-90" />
      <div className="flex flex-col gap-0.5 sm:gap-1 min-w-0">
        <p className="text-[10px] sm:text-[13px] font-display font-bold leading-none tracking-tight whitespace-nowrap truncate">
          {GAME_BRAND.name}
        </p>
        {titleName && (
          <p className="text-[9px] sm:text-[11px] font-medium leading-none opacity-90 whitespace-nowrap truncate">
            {titleName}
          </p>
        )}
      </div>
    </div>
  );
};

export const FarmDecorationProp: React.FC<{
  decorationId: string | null;
  themeMode: ThemeMode;
}> = ({ decorationId, themeMode }) => {
  if (!decorationId) {
    return null;
  }

  if (decorationId === 'decor_flowers') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none flex items-center gap-1 px-2.5 py-1 rounded-xl bg-black/25 backdrop-blur-xs"
      >
        <svg viewBox="0 0 64 24" className="w-14 h-5 overflow-visible">
          <g className="animate-farm-flower-sway">
            <circle cx="10" cy="14" r="4" fill="#F472B6" />
            <circle cx="10" cy="14" r="1.5" fill="#FEF08A" />
          </g>
          <g className="animate-farm-flower-sway" style={{ animationDelay: '0.6s' }}>
            <circle cx="24" cy="12" r="4.5" fill="#FBBF24" />
            <circle cx="24" cy="12" r="1.7" fill="#78350F" />
          </g>
          <g className="animate-farm-flower-sway" style={{ animationDelay: '1.2s' }}>
            <circle cx="38" cy="14" r="4" fill="#A78BFA" />
            <circle cx="38" cy="14" r="1.5" fill="#FEF08A" />
          </g>
          <g className="animate-farm-flower-sway" style={{ animationDelay: '1.8s' }}>
            <circle cx="52" cy="12" r="4" fill="#FB7185" />
            <circle cx="52" cy="12" r="1.5" fill="#FEF08A" />
          </g>
          <path d="M4 20 Q32 16 60 20" stroke="#4ADE80" strokeWidth="2.5" fill="none" />
        </svg>
      </div>
    );
  }

  if (decorationId === 'decor_windmill') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/25 backdrop-blur-xs"
      >
        <svg viewBox="0 0 28 32" className="w-6 h-7 overflow-visible">
          <path d="M11 30 L13 13 L15 13 L17 30 Z" fill="#D4A373" stroke="#7F4F24" strokeWidth="1" />
          <g transform="translate(14,12)">
            <g className="animate-farm-windmill-spin">
              <path d="M0 0 L-2 -9 L2 -9 Z" fill="#FEF3C7" />
              <path d="M0 0 L9 -2 L9 2 Z" fill="#FDE68A" />
              <path d="M0 0 L2 9 L-2 9 Z" fill="#FEF3C7" />
              <path d="M0 0 L-9 2 L-9 -2 Z" fill="#FDE68A" />
              <circle cx="0" cy="0" r="2" fill="#92400E" />
            </g>
          </g>
        </svg>
      </div>
    );
  }

  if (decorationId === 'decor_lantern') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-black/30 backdrop-blur-xs"
      >
        <svg viewBox="0 0 24 28" className="w-5 h-6 overflow-visible">
          <rect x="7" y="21" width="10" height="4" rx="1" fill="#64748B" />
          <rect x="8" y="9" width="8" height="12" rx="2" fill={themeMode === 'night' ? '#FDE68A' : '#FEF3C7'} stroke="#475569" strokeWidth="1.5" />
          <path d="M6 9 L12 4 L18 9 Z" fill="#334155" />
          <circle
            cx="12"
            cy="15"
            r="8"
            fill="#FBBF24"
            data-night-fx="true"
            opacity={themeMode === 'night' ? 0.36 : 0}
            className="transition-opacity duration-700 delay-300"
          />
        </svg>
      </div>
    );
  }

  return null;
};

export const SceneDecorationSvg: React.FC<{
  decorationId: 'decor_flowers' | 'decor_windmill' | 'decor_lantern' | string;
  themeMode: ThemeMode;
  className?: string;
}> = ({ decorationId, themeMode, className = 'w-14 h-14' }) => {
  if (decorationId === 'decor_flowers') {
    return (
      <svg
        viewBox="0 0 84 48"
        className={`${className} overflow-visible drop-shadow-[0_4px_6px_rgba(12,24,14,0.35)]`}
        aria-hidden="true"
      >
        <ellipse cx="42" cy="43" rx="34" ry="5" fill="rgba(12,24,14,0.32)" />
        {/* Wooden fence rail & posts */}
        <rect x="10" y="25" width="5" height="17" rx="1.5" fill="#A16207" stroke="#713F12" strokeWidth="1" />
        <rect x="69" y="25" width="5" height="17" rx="1.5" fill="#A16207" stroke="#713F12" strokeWidth="1" />
        <rect x="8" y="29" width="68" height="4" rx="1.5" fill="#CA8A04" stroke="#713F12" strokeWidth="1" />
        {/* Grass tuft */}
        <path d="M12 42 Q26 34 42 40 Q58 34 72 42 Z" fill="#22C55E" opacity="0.88" />
        <g className="animate-farm-flower-sway">
          <path d="M21 40 L21 26" stroke="#16A34A" strokeWidth="2" />
          <circle cx="21" cy="24" r="5" fill="#F472B6" />
          <circle cx="21" cy="24" r="2" fill="#FEF08A" />
        </g>
        <g className="animate-farm-flower-sway" style={{ animationDelay: '0.5s' }}>
          <path d="M36 41 L36 22" stroke="#16A34A" strokeWidth="2.2" />
          <circle cx="36" cy="20" r="5.5" fill="#FBBF24" />
          <circle cx="36" cy="20" r="2.2" fill="#78350F" />
        </g>
        <g className="animate-farm-flower-sway" style={{ animationDelay: '1.1s' }}>
          <path d="M51 40 L51 25" stroke="#16A34A" strokeWidth="2" />
          <circle cx="51" cy="23" r="4.8" fill="#A78BFA" />
          <circle cx="51" cy="23" r="1.9" fill="#FEF08A" />
        </g>
        <g className="animate-farm-flower-sway" style={{ animationDelay: '1.7s' }}>
          <path d="M64 41 L64 26" stroke="#16A34A" strokeWidth="2" />
          <circle cx="64" cy="24" r="4.8" fill="#FB7185" />
          <circle cx="64" cy="24" r="1.8" fill="#FEF08A" />
        </g>
      </svg>
    );
  }

  if (decorationId === 'decor_windmill') {
    return (
      <svg
        viewBox="0 0 56 64"
        className={`${className} overflow-visible drop-shadow-[0_5px_8px_rgba(12,24,14,0.4)]`}
        aria-hidden="true"
      >
        <ellipse cx="28" cy="59" rx="18" ry="4.5" fill="rgba(12,24,14,0.34)" />
        <path d="M22 58 L25 22 L31 22 L34 58 Z" fill="#D4A373" stroke="#7F4F24" strokeWidth="1.5" />
        <rect x="20" y="54" width="16" height="5" rx="2" fill="#92400E" />
        <g transform="translate(28,21)">
          <g className="animate-farm-windmill-spin">
            <path d="M0 0 L-4 -17 L4 -17 Z" fill="#FEF3C7" stroke="#92400E" strokeWidth="1" />
            <path d="M0 0 L17 -4 L17 4 Z" fill="#FDE68A" stroke="#92400E" strokeWidth="1" />
            <path d="M0 0 L4 17 L-4 17 Z" fill="#FEF3C7" stroke="#92400E" strokeWidth="1" />
            <path d="M0 0 L-17 4 L-17 -4 Z" fill="#FDE68A" stroke="#92400E" strokeWidth="1" />
            <circle cx="0" cy="0" r="3.2" fill="#92400E" />
          </g>
        </g>
      </svg>
    );
  }

  if (decorationId === 'decor_lantern') {
    return (
      <svg
        viewBox="0 0 48 56"
        className={`${className} overflow-visible drop-shadow-[0_5px_8px_rgba(12,24,14,0.4)]`}
        aria-hidden="true"
      >
        <ellipse cx="24" cy="51" rx="15" ry="4" fill="rgba(12,24,14,0.34)" />
        <circle
          cx="24"
          cy="25"
          r="18"
          fill="#FBBF24"
          data-night-fx="true"
          opacity={themeMode === 'night' ? 0.38 : 0}
          className="transition-opacity duration-700"
        />
        <rect x="13" y="44" width="22" height="7" rx="2" fill="#64748B" stroke="#334155" strokeWidth="1.2" />
        <rect x="19" y="34" width="10" height="11" rx="1.5" fill="#94A3B8" stroke="#475569" strokeWidth="1.2" />
        <rect
          x="15"
          y="17"
          width="18"
          height="17"
          rx="3"
          fill={themeMode === 'night' ? '#FEF08A' : '#FEF3C7'}
          stroke="#475569"
          strokeWidth="1.5"
        />
        <line x1="20" y1="17" x2="20" y2="34" stroke="#475569" strokeWidth="1.2" />
        <line x1="28" y1="17" x2="28" y2="34" stroke="#475569" strokeWidth="1.2" />
        <path d="M11 18 L24 7 L37 18 Z" fill="#334155" stroke="#1E293B" strokeWidth="1.2" />
        <circle cx="24" cy="6" r="2.2" fill="#64748B" />
      </svg>
    );
  }

  return null;
};

