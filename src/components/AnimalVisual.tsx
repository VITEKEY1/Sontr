import React, { useEffect, useRef, useState } from 'react';
import { Heart, Sparkles } from 'lucide-react';
import { ANIMAL_CATALOG } from '../economy/config';
import { AnimalId } from '../types/game';
import { AnimalRig } from './animals/AnimalRigs';

interface AnimalVisualProps {
  animalId: AnimalId;
  className?: string;
  idleAnimate?: boolean;
  interactive?: boolean;
  isProducing?: boolean;
  variant?: 'card' | 'scene';
  facing?: 'left' | 'right';
  isNight?: boolean;
  onReact?: () => void;
}

/**
 * Renders unified multi-part animated SVG animal characters with transparent backgrounds
 * for scene integration ('scene') or soft meadow framing ('card'), plus tap/care reaction.
 */
export const AnimalVisual: React.FC<AnimalVisualProps> = ({
  animalId,
  className = '',
  idleAnimate = false,
  interactive = false,
  isProducing = false,
  variant = 'card',
  facing = 'right',
  isNight = false,
  onReact,
}) => {
  const animal = ANIMAL_CATALOG[animalId];
  const [reactPulse, setReactPulse] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const triggerReaction = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!interactive) return;
    e.stopPropagation();
    setReactPulse((p) => p + 1);
    onReact?.();
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setReactPulse(0);
    }, 780);
  };

  const isScene = variant === 'scene';
  const hopClass = reactPulse > 0 ? 'animate-farm-animal-hop' : '';

  const content = (
    <>
      {/* Subtle sunlit meadow stage only for UI card portraits, completely transparent in scene */}
      {!isScene && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 game-pasture-stage opacity-95"
        />
      )}

      <div
        className={`relative w-full h-full flex items-center justify-center ${
          isScene ? '' : 'p-1'
        } ${hopClass}`}
        style={facing === 'left' ? { transform: 'scaleX(-1)' } : undefined}
      >
        <AnimalRig
          animalId={animalId}
          animateParts={idleAnimate || reactPulse > 0}
          isNight={isNight}
          className="w-full h-full drop-shadow-[0_3px_4px_rgba(32,20,8,0.18)]"
        />
      </div>

      {isProducing && !isScene && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#22C55E] ring-2 ring-white/90 animate-farm-ready-pulse"
        />
      )}

      {isProducing && isScene && reactPulse === 0 && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-1 right-0 text-[#FDE047] drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] animate-farm-gentle-float"
        >
          <Sparkles className="w-3 h-3" />
        </span>
      )}

      {reactPulse > 0 && (
        <span
          key={reactPulse}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-1 flex justify-center animate-farm-pop-heart z-20"
        >
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#FFFDF7]/95 shadow-md border border-[#F3B8C8]">
            <Heart className="w-3.5 h-3.5 text-[#E11D48] fill-[#E11D48]" />
          </span>
        </span>
      )}
    </>
  );

  if (interactive) {
    return (
      <button
        type="button"
        onClick={triggerReaction}
        aria-label={`${animal.name} ile ilgilen`}
        title={`${animal.name} — dokun ve sev`}
        className={`relative ${isScene ? 'overflow-visible' : 'overflow-hidden'} cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-[#1F7A4C] active:scale-95 transition-transform duration-150 group ${
          reactPulse > 0 && !isScene ? 'ring-2 ring-[#F43F5E]/60' : ''
        } ${className}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div className={`relative ${isScene ? 'overflow-visible' : 'overflow-hidden'} ${className}`}>
      {content}
    </div>
  );
};
