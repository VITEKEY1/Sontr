import React from 'react';
import { ThemeMode } from '../types/game';

/**
 * Yel Değirmenli Çiftlik Evi (205 Reklam Ödülü)
 * 1600×900 birleşik sahne koordinat sistemine tam oturan el çizimi tadında 2D çiftlik panoraması.
 * Üst yarıda değirmenci evi ve dönen yel değirmeni, alt %40'ta (%60–%100) hayvanlar için açık yeşil çayır avlusu.
 */
export const WindmillEstatePanorama: React.FC<{
  themeMode: ThemeMode;
  className?: string;
}> = ({ themeMode, className = 'w-full h-full' }) => {
  const isNight = themeMode === 'night';

  return (
    <svg
      viewBox="0 0 1600 900"
      preserveAspectRatio="none"
      className={className}
      role="img"
      aria-label="Neşeli Çiftlik · Yel Değirmenli Çiftlik Evi panoraması"
    >
      <defs>
        <linearGradient id="wm-sky-day" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#9BD5EC" />
          <stop offset="55%" stopColor="#CFEBF5" />
          <stop offset="100%" stopColor="#F5F3D8" />
        </linearGradient>
        <linearGradient id="wm-sky-night" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#141E3E" />
          <stop offset="60%" stopColor="#21315C" />
          <stop offset="100%" stopColor="#2A3963" />
        </linearGradient>
        <linearGradient id="wm-meadow-day" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#9ED16A" />
          <stop offset="45%" stopColor="#8BC759" />
          <stop offset="100%" stopColor="#6FB243" />
        </linearGradient>
        <linearGradient id="wm-meadow-night" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#3B5D38" />
          <stop offset="50%" stopColor="#304D2F" />
          <stop offset="100%" stopColor="#243B24" />
        </linearGradient>
        <linearGradient id="wm-roof-terracotta" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#C9593B" />
          <stop offset="100%" stopColor="#9A3B23" />
        </linearGradient>
        <linearGradient id="wm-stone-tower" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#E4D8C1" />
          <stop offset="55%" stopColor="#F3EAD8" />
          <stop offset="100%" stopColor="#C9BA9E" />
        </linearGradient>
      </defs>

      {/* Sky */}
      <rect
        x="0"
        y="0"
        width="1600"
        height="560"
        fill={isNight ? 'url(#wm-sky-night)' : 'url(#wm-sky-day)'}
      />

      {/* Soft painted horizon mountains & golden wheat hills */}
      <path
        d="M0 390 Q240 280 510 340 Q820 270 1120 335 Q1380 285 1600 355 L1600 540 L0 540 Z"
        fill={isNight ? '#2B3E5E' : '#B7D49A'}
        stroke="#3A2514"
        strokeWidth="2"
        strokeOpacity="0.35"
      />
      <path
        d="M0 445 Q280 355 560 405 Q920 365 1230 410 Q1430 375 1600 420 L1600 560 L0 560 Z"
        fill={isNight ? '#354D45' : '#CBE18A'}
        stroke="#3A2514"
        strokeWidth="2"
        strokeOpacity="0.4"
      />

      {/* Distant cypress & oak trees */}
      {[
        { x: 115, y: 405, r: 44, h: 68 },
        { x: 185, y: 418, r: 36, h: 52 },
        { x: 265, y: 428, r: 42, h: 58 },
        { x: 1320, y: 415, r: 46, h: 66 },
        { x: 1410, y: 400, r: 52, h: 74 },
        { x: 1495, y: 425, r: 38, h: 54 },
      ].map((t, idx) => (
        <g key={idx}>
          <rect x={t.x - 5} y={t.y} width="10" height={t.h * 0.48} fill="#6E4728" stroke="#3A2514" strokeWidth="2" />
          <ellipse
            cx={t.x}
            cy={t.y - t.h * 0.22}
            rx={t.r}
            ry={t.h * 0.52}
            fill={isNight ? '#2D5137' : idx % 2 === 0 ? '#5EA14A' : '#73B857'}
            stroke="#3A2514"
            strokeWidth="2.4"
          />
        </g>
      ))}

      {/* Main Sunlit Open Courtyard Meadow (Bottom 42%: y=520..900) */}
      <path
        d="M0 525 Q420 500 840 518 Q1260 498 1600 522 L1600 900 L0 900 Z"
        fill={isNight ? 'url(#wm-meadow-night)' : 'url(#wm-meadow-day)'}
        stroke="#3A2514"
        strokeWidth="2.4"
      />

      {/* Gentle gravel lane leading down to house & windmill */}
      <path
        d="M540 538 Q670 555 835 552 Q980 548 1080 528 Q1140 550 970 582 Q760 605 595 572 Z"
        fill={isNight ? '#6E634D' : '#DEC89B'}
        stroke="#3A2514"
        strokeWidth="2"
        opacity="0.85"
      />

      {/* Low wooden pasture rail fence along upper meadow edges */}
      <g stroke="#3A2514" strokeWidth="2.2" fill="#A66B3B">
        {/* Left fence */}
        <rect x="65" y="472" width="12" height="58" rx="2" />
        <rect x="165" y="474" width="12" height="56" rx="2" />
        <rect x="265" y="476" width="12" height="54" rx="2" />
        <rect x="48" y="486" width="245" height="9" rx="2" fill="#BE804B" />
        <rect x="48" y="505" width="245" height="9" rx="2" fill="#BE804B" />
        {/* Right fence */}
        <rect x="1285" y="476" width="12" height="54" rx="2" />
        <rect x="1385" y="474" width="12" height="56" rx="2" />
        <rect x="1485" y="472" width="12" height="58" rx="2" />
        <rect x="1270" y="486" width="250" height="9" rx="2" fill="#BE804B" />
        <rect x="1270" y="505" width="250" height="9" rx="2" fill="#BE804B" />
      </g>

      {/* Miller's Timber & Stone Farmhouse (Left-Center: x=375..735, y=200..532) */}
      <g>
        {/* Brick Chimney */}
        <rect
          x="518"
          y="208"
          width="34"
          height="78"
          rx="2"
          fill="#B65038"
          stroke="#3A2514"
          strokeWidth="2.6"
        />
        <rect x="513" y="202" width="44" height="12" rx="2" fill="#8C3B27" stroke="#3A2514" strokeWidth="2.4" />

        {/* Stone Ground Wall */}
        <rect
          x="402"
          y="392"
          width="304"
          height="136"
          rx="3"
          fill="#DFD4BE"
          stroke="#3A2514"
          strokeWidth="2.8"
        />
        {/* Upper Cream Timber Wall */}
        <rect
          x="402"
          y="302"
          width="304"
          height="94"
          fill="#F9F0DB"
          stroke="#3A2514"
          strokeWidth="2.8"
        />
        {/* Exposed Timber Framing */}
        <path
          d="M402 396 H706 M445 302 V396 M610 302 V396"
          stroke="#7A4C2A"
          strokeWidth="6"
          strokeLinecap="round"
        />

        {/* Pitched Terracotta Roof */}
        <path
          d="M372 314 L554 205 L736 314 Z"
          fill="url(#wm-roof-terracotta)"
          stroke="#3A2514"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Roof ridge beam & gable window */}
        <polygon
          points="500,308 554,234 608,308"
          fill="#F7ECD2"
          stroke="#3A2514"
          strokeWidth="2.6"
        />
        <rect x="539" y="262" width="30" height="32" rx="3" fill={isNight ? '#FDE68A' : '#8CC5DF'} stroke="#3A2514" strokeWidth="2.4" />

        {/* Cottage Windows */}
        <rect x="448" y="346" width="44" height="42" rx="3" fill={isNight ? '#FDE68A' : '#90C9E2'} stroke="#3A2514" strokeWidth="2.6" />
        <path d="M470 346 V388 M448 367 H492" stroke="#3A2514" strokeWidth="2" />
        <rect x="556" y="346" width="44" height="42" rx="3" fill={isNight ? '#FDE68A' : '#90C9E2'} stroke="#3A2514" strokeWidth="2.6" />
        <path d="M578 346 V388 M556 367 H600" stroke="#3A2514" strokeWidth="2" />

        {/* Arched Wooden Door & Porch Awning */}
        <path
          d="M652 528 V440 Q676 418 700 440 V528 Z"
          fill="#7D4C29"
          stroke="#3A2514"
          strokeWidth="2.8"
        />
        <rect x="664" y="446" width="24" height="22" rx="2" fill={isNight ? '#FCD34D' : '#BEE3F0'} stroke="#3A2514" strokeWidth="2" />
        <path d="M622 418 L732 418 L720 398 L634 398 Z" fill="#B54931" stroke="#3A2514" strokeWidth="2.6" strokeLinejoin="round" />

        {/* Stacked Flour Sacks & Wooden Barrel beside Door */}
        <ellipse cx="445" cy="518" rx="22" ry="13" fill="#E8D8B5" stroke="#3A2514" strokeWidth="2.2" />
        <ellipse cx="476" cy="521" rx="20" ry="12" fill="#DFC99B" stroke="#3A2514" strokeWidth="2.2" />
        <ellipse cx="460" cy="503" rx="18" ry="11" fill="#F2E4C4" stroke="#3A2514" strokeWidth="2.2" />
        <rect x="716" y="486" width="28" height="42" rx="6" fill="#9D6438" stroke="#3A2514" strokeWidth="2.2" />
        <path d="M716 498 H744 M716 516 H744" stroke="#4F463B" strokeWidth="3" />
      </g>

      {/* Grand Tapered Stone & Timber Windmill (Right-Center: x=930..1185, y=135..530) */}
      <g>
        {/* Windmill Stone Plinth */}
        <path
          d="M952 528 L972 418 L1148 418 L1168 528 Z"
          fill="#BDB19B"
          stroke="#3A2514"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Upper Tapered Windmill Tower */}
        <path
          d="M972 418 L998 228 L1122 228 L1148 418 Z"
          fill="url(#wm-stone-tower)"
          stroke="#3A2514"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Timber Balcony Ring */}
        <rect
          x="976"
          y="392"
          width="168"
          height="14"
          rx="3"
          fill="#965D33"
          stroke="#3A2514"
          strokeWidth="2.5"
        />
        {/* Conical Windmill Cap */}
        <path
          d="M986 232 L1060 135 L1134 232 Z"
          fill="url(#wm-roof-terracotta)"
          stroke="#3A2514"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle cx="1060" cy="130" r="7" fill="#D99B3B" stroke="#3A2514" strokeWidth="2.2" />

        {/* Windmill Window & Arched Mill Door */}
        <rect
          x="1044"
          y="330"
          width="32"
          height="36"
          rx="14"
          fill={isNight ? '#FDE68A' : '#8CC5DF'}
          stroke="#3A2514"
          strokeWidth="2.4"
        />
        <path
          d="M1032 528 V458 Q1060 434 1088 458 V528 Z"
          fill="#7D4C29"
          stroke="#3A2514"
          strokeWidth="2.6"
        />

        {/* Rotating 4-Sail Windmill Hub centered at (1060, 255) */}
        <g transform="translate(1060, 255)">
          <g className="animate-farm-windmill-spin">
            {/* Top Sail */}
            <line x1="0" y1="0" x2="0" y2="-165" stroke="#5E3A1E" strokeWidth="7" strokeLinecap="round" />
            <rect
              x="5"
              y="-158"
              width="34"
              height="118"
              rx="3"
              fill="#FFFDF2"
              stroke="#3A2514"
              strokeWidth="2.4"
            />
            <path d="M5 -130 H39 M5 -102 H39 M5 -74 H39 M22 -158 V-40" stroke="#B69566" strokeWidth="1.6" />

            {/* Right Sail */}
            <line x1="0" y1="0" x2="165" y2="0" stroke="#5E3A1E" strokeWidth="7" strokeLinecap="round" />
            <rect
              x="40"
              y="5"
              width="118"
              height="34"
              rx="3"
              fill="#FAF1D6"
              stroke="#3A2514"
              strokeWidth="2.4"
            />
            <path d="M68 5 V39 M98 5 V39 M128 5 V39 M40 22 H158" stroke="#B69566" strokeWidth="1.6" />

            {/* Bottom Sail */}
            <line x1="0" y1="0" x2="0" y2="165" stroke="#5E3A1E" strokeWidth="7" strokeLinecap="round" />
            <rect
              x="-39"
              y="40"
              width="34"
              height="118"
              rx="3"
              fill="#FFFDF2"
              stroke="#3A2514"
              strokeWidth="2.4"
            />
            <path d="M-39 68 H-5 M-39 98 H-5 M-39 128 H-5 M-22 40 V158" stroke="#B69566" strokeWidth="1.6" />

            {/* Left Sail */}
            <line x1="0" y1="0" x2="-165" y2="0" stroke="#5E3A1E" strokeWidth="7" strokeLinecap="round" />
            <rect
              x="-158"
              y="-39"
              width="118"
              height="34"
              rx="3"
              fill="#FAF1D6"
              stroke="#3A2514"
              strokeWidth="2.4"
            />
            <path d="M-128 -39 V-5 M-98 -39 V-5 M-68 -39 V-5 M-158 -22 H-40" stroke="#B69566" strokeWidth="1.6" />

            {/* Center Hub Cap */}
            <circle cx="0" cy="0" r="14" fill="#9A5B2A" stroke="#3A2514" strokeWidth="2.8" />
            <circle cx="0" cy="0" r="5" fill="#E5B95C" />
          </g>
        </g>
      </g>

      {/* Foreground Wildflower & Grass Tufts along bottom meadow corners */}
      <g stroke="#3A2514" strokeWidth="1.8" strokeLinecap="round">
        <path d="M65 855 Q72 825 68 805 M76 858 Q88 828 96 814 M58 858 Q45 832 40 818" fill="none" stroke="#3B7A31" strokeWidth="3" />
        <circle cx="68" cy="804" r="5" fill="#FDE047" />
        <circle cx="96" cy="813" r="5" fill="#FB7185" />
        <path d="M1515 860 Q1508 830 1512 810 M1526 862 Q1538 835 1546 820" fill="none" stroke="#3B7A31" strokeWidth="3" />
        <circle cx="1512" cy="809" r="5" fill="#FFFFFF" />
        <circle cx="1546" cy="819" r="5" fill="#FBBF24" />
      </g>
    </svg>
  );
};
