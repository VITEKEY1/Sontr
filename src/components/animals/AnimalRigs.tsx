import React from 'react';
import { AnimalId } from '../../types/game';

interface AnimalRigProps {
  animalId: AnimalId;
  className?: string;
  animateParts?: boolean;
  isNight?: boolean;
}

const INK = '#3A2514';

/**
 * 16 adet birbirinden net ayırt edilebilen, çok katmanlı, şeffaf arka planlı,
 * parça bazlı animasyonlu (nefes alma, göz kırpma, kafa sallama/gagalama,
 * kanat çırpma, kulak/kuyruk hareketi) çiftlik karakteri.
 */
export const AnimalRig: React.FC<AnimalRigProps> = ({
  animalId,
  className = 'w-full h-full',
  animateParts = true,
  isNight = false,
}) => {
  const breathe = animateParts ? 'rig-breathe' : '';
  const headBob = animateParts ? 'rig-head-bob' : '';
  const peck = animateParts ? 'rig-peck' : '';
  const blink = animateParts ? 'rig-blink' : '';
  const wingFlutter = animateParts ? 'rig-wing-flutter' : '';
  const tailWag = animateParts ? 'rig-tail-wag' : '';
  const earTwitch = animateParts ? 'rig-ear-twitch' : '';
  const beeHover = animateParts ? 'rig-bee-hover' : '';
  const beeWing = animateParts ? 'rig-bee-wing' : '';

  const shadowFill = isNight ? 'rgba(7, 11, 28, 0.45)' : 'rgba(29, 54, 24, 0.24)';

  switch (animalId) {
    /* ==================== 5 TAVUK IRKI ==================== */
    case AnimalId.MANISA_CHICKEN:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="rig-manisa-body" cx="42%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FCE19C" />
              <stop offset="60%" stopColor="#E6A94A" />
              <stop offset="100%" stopColor="#C17828" />
            </radialGradient>
            <linearGradient id="rig-manisa-wing" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F5C773" />
              <stop offset="100%" stopColor="#B56A20" />
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="102" rx="30" ry="7" fill={shadowFill} />
          {/* Legs & feet */}
          <path d="M51 86 L49 98 M49 98 L42 100 M49 98 L54 101" stroke="#D97706" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M68 86 L69 98 M69 98 L63 101 M69 98 L75 100" stroke="#D97706" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          {/* Breathing body */}
          <g className={breathe}>
            {/* Tail feathers */}
            <g className={tailWag}>
              <path d="M26 62 Q14 44 25 38 Q30 48 34 56 Z" fill="#A65E1A" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
              <path d="M23 68 Q11 57 18 47 Q27 54 31 63 Z" fill="#C97F2E" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            </g>
            {/* Plump hen torso */}
            <path
              d="M27 68 C26 48 44 43 66 47 C84 50 92 64 87 78 C81 91 56 93 38 87 C29 84 27 76 27 68 Z"
              fill="url(#rig-manisa-body)"
              stroke={INK}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            {/* Warm belly highlight */}
            <path d="M40 77 Q62 88 80 75" fill="none" stroke="#FFF4D2" strokeWidth="3" strokeLinecap="round" opacity="0.55" />
            {/* Wing */}
            <g className={wingFlutter}>
              <path
                d="M42 58 C54 53 68 58 67 70 C65 79 49 81 39 74 C35 70 36 61 42 58 Z"
                fill="url(#rig-manisa-wing)"
                stroke={INK}
                strokeWidth="2.4"
              />
              <path d="M46 66 Q56 66 61 70" fill="none" stroke="#FCE5AC" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
            </g>
          </g>
          {/* Head & pecking animation */}
          <g className={peck}>
            {/* Comb */}
            <path d="M68 25 C69 17 75 17 76 23 C79 16 86 18 85 25 C89 21 93 25 89 31 L71 32 Z" fill="#DC2626" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            {/* Head */}
            <circle cx="78" cy="40" r="15" fill="url(#rig-manisa-body)" stroke={INK} strokeWidth="2.6" />
            {/* Wattle */}
            <path d="M84 48 C88 54 84 60 79 57 C76 55 78 50 81 48 Z" fill="#DC2626" stroke={INK} strokeWidth="2" />
            {/* Beak */}
            <path d="M91 38 L104 41 L91 46 Z" fill="#F59E0B" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            {/* Rosy cheek */}
            <ellipse cx="77" cy="44" rx="4" ry="2.5" fill="#FB7185" opacity="0.45" />
            {/* Blinking eye */}
            <g className={blink}>
              <circle cx="82" cy="37" r="3.4" fill="#1F160E" />
              <circle cx="83.1" cy="35.8" r="1.2" fill="#FFFFFF" />
            </g>
          </g>
        </svg>
      );

    case AnimalId.ZIBRIT_CHICKEN:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <pattern id="rig-zibrit-lace" width="12" height="12" patternUnits="userSpaceOnUse">
              <rect width="12" height="12" fill="#F8FAFC" />
              <circle cx="6" cy="6" r="4.6" fill="#FFFFFF" stroke="#2D231A" strokeWidth="1.9" />
            </pattern>
          </defs>
          <ellipse cx="60" cy="102" rx="28" ry="6.5" fill={shadowFill} />
          <path d="M52 85 L50 98 M50 98 L44 100 M50 98 L55 101" stroke="#64748B" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M68 85 L69 98 M69 98 L64 101 M69 98 L75 100" stroke="#64748B" strokeWidth="3" strokeLinecap="round" fill="none" />
          <g className={breathe}>
            {/* Proud fanned laced tail */}
            <g className={tailWag}>
              <path d="M27 64 Q12 36 27 28 Q35 42 38 56 Z" fill="url(#rig-zibrit-lace)" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
              <path d="M22 69 Q8 49 19 41 Q29 51 33 63 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
            </g>
            {/* Sleek bantam torso */}
            <path
              d="M29 66 C30 47 47 43 67 47 C83 50 90 62 85 75 C79 88 56 91 39 85 C31 82 29 74 29 66 Z"
              fill="url(#rig-zibrit-lace)"
              stroke={INK}
              strokeWidth="2.6"
            />
            <g className={wingFlutter}>
              <path
                d="M44 58 C56 54 69 59 68 70 C65 79 49 81 40 73 C37 69 38 61 44 58 Z"
                fill="url(#rig-zibrit-lace)"
                stroke={INK}
                strokeWidth="2.5"
              />
            </g>
          </g>
          <g className={headBob}>
            {/* Rose comb */}
            <path d="M67 26 C69 20 82 20 87 26 C85 30 71 31 67 26 Z" fill="#DC2626" stroke={INK} strokeWidth="2.2" />
            <circle cx="77" cy="39" r="14" fill="url(#rig-zibrit-lace)" stroke={INK} strokeWidth="2.6" />
            <path d="M82 47 C85 52 81 56 77 54 C75 52 76 48 79 47 Z" fill="#DC2626" stroke={INK} strokeWidth="1.9" />
            <path d="M89 37 L101 40 L89 44 Z" fill="#F59E0B" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
            <g className={blink}>
              <circle cx="81" cy="36" r="3.3" fill="#18120C" />
              <circle cx="82" cy="35" r="1.1" fill="#FFFFFF" />
            </g>
          </g>
        </svg>
      );

    case AnimalId.DENIZLI_CHICKEN:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="rig-denizli-neck" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1E3A2F" />
              <stop offset="55%" stopColor="#1F2937" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
            <linearGradient id="rig-denizli-body" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#334155" />
              <stop offset="100%" stopColor="#111827" />
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="104" rx="32" ry="7" fill={shadowFill} />
          {/* Tall proud rooster legs */}
          <path d="M52 81 L49 99 M49 99 L42 101 M49 99 L55 102" stroke="#94A3B8" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M68 81 L70 99 M70 99 L63 102 M70 99 L76 101" stroke="#94A3B8" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <g className={breathe}>
            {/* Sweeping arched rooster tail plumes */}
            <g className={tailWag}>
              <path d="M36 58 Q10 24 14 54 Q20 40 31 60 Z" fill="#0F766E" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
              <path d="M33 63 Q8 39 10 67 Q18 52 29 66 Z" fill="#1E293B" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
              <path d="M38 56 Q22 18 33 25 Q39 39 42 54 Z" fill="#D97706" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            </g>
            {/* Upright chest & torso */}
            <path
              d="M34 62 C36 45 55 39 74 45 C87 50 90 67 80 79 C70 88 47 88 37 78 C33 74 33 67 34 62 Z"
              fill="url(#rig-denizli-body)"
              stroke={INK}
              strokeWidth="2.6"
            />
            {/* Golden saddle & wing sheen */}
            <g className={wingFlutter}>
              <path
                d="M43 56 C55 50 70 55 69 68 C67 77 51 79 41 71 C38 67 39 59 43 56 Z"
                fill="#B45309"
                stroke={INK}
                strokeWidth="2.4"
              />
              <path d="M47 64 Q57 62 63 67" stroke="#FCD34D" strokeWidth="2" strokeLinecap="round" fill="none" />
            </g>
          </g>
          {/* Tall neck & crowing head */}
          <g className={headBob}>
            <path d="M62 49 C64 36 69 27 79 27 C86 27 89 35 88 44 C87 51 77 54 67 52 Z" fill="url(#rig-denizli-neck)" stroke={INK} strokeWidth="2.5" />
            {/* Dramatic tall red comb */}
            <path d="M68 23 C68 12 75 13 76 20 C79 11 86 13 85 21 C89 15 94 19 89 27 L70 28 Z" fill="#DC2626" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M84 42 C89 49 85 56 79 53 C77 51 79 45 81 42 Z" fill="#DC2626" stroke={INK} strokeWidth="2" />
            <path d="M89 32 L103 35 L89 40 Z" fill="#F59E0B" stroke={INK} strokeWidth="2.1" strokeLinejoin="round" />
            <g className={blink}>
              <circle cx="81" cy="31" r="3.2" fill="#FDE047" />
              <circle cx="81.6" cy="31" r="1.8" fill="#18120C" />
              <circle cx="82.2" cy="30.2" r="0.7" fill="#FFFFFF" />
            </g>
          </g>
        </svg>
      );

    case AnimalId.ANDALUSIAN_CHICKEN:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="rig-anda-body" cx="45%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#94A3B8" />
              <stop offset="60%" stopColor="#5B6E8A" />
              <stop offset="100%" stopColor="#334155" />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="102" rx="29" ry="7" fill={shadowFill} />
          <path d="M51 86 L49 98 M49 98 L43 100 M49 98 L54 101" stroke="#475569" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M68 86 L69 98 M69 98 L63 101 M69 98 L75 100" stroke="#475569" strokeWidth="3" strokeLinecap="round" fill="none" />
          <g className={breathe}>
            <g className={tailWag}>
              <path d="M27 63 Q14 42 26 36 Q32 47 35 56 Z" fill="#1E293B" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
              <path d="M23 68 Q11 56 18 47 Q27 54 31 63 Z" fill="#475569" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            </g>
            <path
              d="M28 67 C28 48 45 43 67 47 C84 50 91 63 86 77 C80 90 56 92 38 86 C30 83 28 75 28 67 Z"
              fill="url(#rig-anda-body)"
              stroke={INK}
              strokeWidth="2.6"
            />
            <g className={wingFlutter}>
              <path
                d="M42 58 C55 53 69 58 68 70 C66 79 49 81 39 74 C36 69 37 61 42 58 Z"
                fill="#475569"
                stroke={INK}
                strokeWidth="2.4"
              />
              <path d="M46 65 Q56 64 62 69" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.65" />
            </g>
          </g>
          <g className={peck}>
            <path d="M67 25 C69 17 75 17 76 23 C79 16 86 18 85 25 C89 21 93 25 89 31 L71 32 Z" fill="#DC2626" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            <circle cx="77" cy="39" r="14.5" fill="url(#rig-anda-body)" stroke={INK} strokeWidth="2.6" />
            {/* Iconic Andalusian white ear patch */}
            <ellipse cx="73" cy="42" rx="4.2" ry="3" fill="#F8FAFC" stroke={INK} strokeWidth="1.4" />
            <path d="M83 47 C87 53 83 59 78 56 C76 54 78 49 80 47 Z" fill="#DC2626" stroke={INK} strokeWidth="2" />
            <path d="M90 38 L103 41 L90 45 Z" fill="#E2A93B" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            <g className={blink}>
              <circle cx="81" cy="36" r="3.3" fill="#18120C" />
              <circle cx="82" cy="35" r="1.1" fill="#FFFFFF" />
            </g>
          </g>
        </svg>
      );

    case AnimalId.SILKIE_CHICKEN:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="rig-silkie-puff" cx="45%" cy="35%" r="68%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="65%" stopColor="#F5EFE6" />
              <stop offset="100%" stopColor="#DDD2C2" />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="102" rx="30" ry="7" fill={shadowFill} />
          {/* Fluffy feathered feet */}
          <path d="M48 86 L46 98 M68 86 L70 98" stroke="#475569" strokeWidth="3.2" strokeLinecap="round" />
          <ellipse cx="47" cy="96" rx="7" ry="4" fill="#FFFDF9" stroke={INK} strokeWidth="2" />
          <ellipse cx="69" cy="96" rx="7" ry="4" fill="#FFFDF9" stroke={INK} strokeWidth="2" />
          <g className={breathe}>
            {/* Pom-pom fluffy tail */}
            <g className={tailWag}>
              <circle cx="28" cy="60" r="11" fill="url(#rig-silkie-puff)" stroke={INK} strokeWidth="2.4" />
              <circle cx="23" cy="54" r="8" fill="#FFFFFF" stroke={INK} strokeWidth="2.2" />
            </g>
            {/* Cloud-like silky body */}
            <path
              d="M30 67 C25 56 32 45 45 45 C52 40 66 41 74 47 C88 49 92 64 85 77 C79 89 56 92 39 87 C29 84 26 75 30 67 Z"
              fill="url(#rig-silkie-puff)"
              stroke={INK}
              strokeWidth="2.5"
            />
            <g className={wingFlutter}>
              <path
                d="M42 59 C52 54 67 57 67 69 C66 78 50 81 40 74 C35 70 36 62 42 59 Z"
                fill="#FFFFFF"
                stroke={INK}
                strokeWidth="2.2"
              />
            </g>
          </g>
          <g className={headBob}>
            <circle cx="76" cy="42" r="14" fill="url(#rig-silkie-puff)" stroke={INK} strokeWidth="2.5" />
            {/* Iconic Silkie fluffy pom-pom crest! */}
            <path
              d="M62 32 C61 23 70 20 75 23 C81 18 90 22 88 31 C86 35 66 36 62 32 Z"
              fill="#FFFFFF"
              stroke={INK}
              strokeWidth="2.4"
            />
            {/* Silkie turquoise ear lobe + dark beak */}
            <circle cx="71" cy="45" r="2.8" fill="#38BDF8" stroke={INK} strokeWidth="1.2" />
            <path d="M89 41 L99 44 L89 47 Z" fill="#475569" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
            <ellipse cx="77" cy="46" rx="3.4" ry="2" fill="#FDA4AF" opacity="0.55" />
            <g className={blink}>
              <circle cx="81" cy="39" r="3.2" fill="#18120C" />
              <circle cx="82" cy="38" r="1.1" fill="#FFFFFF" />
            </g>
          </g>
        </svg>
      );

    /* ==================== 2 KOYUN & 2 KEÇİ IRKI ==================== */
    case AnimalId.ROMANOV_SHEEP:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="rig-roma-wool" cx="45%" cy="35%" r="68%">
              <stop offset="0%" stopColor="#94A3B8" />
              <stop offset="65%" stopColor="#64748B" />
              <stop offset="100%" stopColor="#475569" />
            </radialGradient>
          </defs>
          <ellipse cx="60" cy="103" rx="34" ry="7" fill={shadowFill} />
          <rect x="37" y="80" width="7" height="20" rx="3" fill="#1E293B" stroke={INK} strokeWidth="2.2" />
          <rect x="49" y="81" width="7" height="19" rx="3" fill="#334155" stroke={INK} strokeWidth="2.2" />
          <rect x="65" y="81" width="7" height="19" rx="3" fill="#334155" stroke={INK} strokeWidth="2.2" />
          <rect x="76" y="80" width="7" height="20" rx="3" fill="#1E293B" stroke={INK} strokeWidth="2.2" />
          <g className={breathe}>
            <g className={tailWag}>
              <ellipse cx="25" cy="64" rx="6" ry="4.5" fill="#475569" stroke={INK} strokeWidth="2.2" />
            </g>
            {/* Dark silver-gray Romanov fleece */}
            <path
              d="M27 65 C25 53 33 44 43 44 C49 38 62 37 70 43 C81 42 89 51 87 63 C90 74 82 84 71 84 C63 87 49 87 42 83 C31 84 25 75 27 65 Z"
              fill="url(#rig-roma-wool)"
              stroke={INK}
              strokeWidth="2.6"
            />
            <path d="M40 53 Q47 48 54 53 M58 51 Q65 46 72 52" fill="none" stroke="#CBD5E1" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
          </g>
          <g className={headBob}>
            {/* Ears */}
            <g className={earTwitch}>
              <ellipse cx="74" cy="40" rx="8" ry="3.8" transform="rotate(-22 74 40)" fill="#1E293B" stroke={INK} strokeWidth="2.2" />
              <ellipse cx="97" cy="41" rx="8" ry="3.8" transform="rotate(22 97 41)" fill="#1E293B" stroke={INK} strokeWidth="2.2" />
            </g>
            {/* Slender black Romanov face */}
            <ellipse cx="86" cy="50" rx="13" ry="15" fill="#1E293B" stroke={INK} strokeWidth="2.6" />
            {/* Characteristic white forehead blaze */}
            <path d="M86 38 L83 51 L89 51 Z" fill="#E2E8F0" opacity="0.9" />
            <ellipse cx="86" cy="59" rx="5" ry="3" fill="#334155" />
            <g className={blink}>
              <circle cx="80" cy="46" r="2.8" fill="#FDE047" />
              <circle cx="80.3" cy="46" r="1.5" fill="#111827" />
              <circle cx="92" cy="46" r="2.8" fill="#FDE047" />
              <circle cx="92.3" cy="46" r="1.5" fill="#111827" />
            </g>
          </g>
        </svg>
      );

    case AnimalId.MERINO_SHEEP:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="rig-merino-wool" cx="45%" cy="35%" r="68%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="65%" stopColor="#FEF6E4" />
              <stop offset="100%" stopColor="#EADBC0" />
            </radialGradient>
          </defs>
          <ellipse cx="58" cy="103" rx="35" ry="7" fill={shadowFill} />
          <rect x="35" y="81" width="7.5" height="19" rx="3" fill="#E2C7A4" stroke={INK} strokeWidth="2.2" />
          <rect x="47" y="82" width="7.5" height="18" rx="3" fill="#D4B38D" stroke={INK} strokeWidth="2.2" />
          <rect x="64" y="82" width="7.5" height="18" rx="3" fill="#D4B38D" stroke={INK} strokeWidth="2.2" />
          <rect x="75" y="81" width="7.5" height="19" rx="3" fill="#E2C7A4" stroke={INK} strokeWidth="2.2" />
          <g className={breathe}>
            <g className={tailWag}>
              <circle cx="24" cy="64" r="7" fill="#FFFDF7" stroke={INK} strokeWidth="2.3" />
            </g>
            {/* Extra fluffy cream Merino cloud */}
            <path
              d="M25 65 C22 52 31 42 42 42 C48 34 64 34 71 42 C84 41 92 52 89 65 C91 77 81 87 69 85 C61 89 48 89 41 85 C29 86 22 76 25 65 Z"
              fill="url(#rig-merino-wool)"
              stroke={INK}
              strokeWidth="2.6"
            />
            <path d="M36 53 Q44 46 53 52 M56 49 Q65 44 74 51 M43 69 Q53 63 63 69" fill="none" stroke="#E5D2B2" strokeWidth="2.2" strokeLinecap="round" />
          </g>
          <g className={headBob}>
            <g className={earTwitch}>
              <ellipse cx="72" cy="45" rx="8" ry="4" transform="rotate(-24 72 45)" fill="#F3DCC1" stroke={INK} strokeWidth="2.2" />
              <ellipse cx="99" cy="46" rx="8" ry="4" transform="rotate(24 99 46)" fill="#F3DCC1" stroke={INK} strokeWidth="2.2" />
            </g>
            {/* Warm rosy-cream Merino face */}
            <ellipse cx="86" cy="52" rx="12.5" ry="14" fill="#F8E3C9" stroke={INK} strokeWidth="2.6" />
            {/* Wool forelock puff on head */}
            <path d="M74 42 C77 33 94 33 97 42 C92 46 80 46 74 42 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.2" />
            {/* Pink muzzle & smile */}
            <ellipse cx="86" cy="59" rx="4.5" ry="2.8" fill="#FDA4AF" opacity="0.7" />
            <path d="M83 61 Q86 64 89 61" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
            <g className={blink}>
              <circle cx="80" cy="49" r="2.7" fill="#18120C" />
              <circle cx="80.8" cy="48.2" r="1" fill="#FFFFFF" />
              <circle cx="92" cy="49" r="2.7" fill="#18120C" />
              <circle cx="92.8" cy="48.2" r="1" fill="#FFFFFF" />
            </g>
          </g>
        </svg>
      );

    case AnimalId.SAANEN_GOAT:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="rig-saanen-body" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#EDE6D6" />
            </linearGradient>
          </defs>
          <ellipse cx="58" cy="103" rx="33" ry="6.5" fill={shadowFill} />
          <path d="M37 78 L36 99 M48 79 L48 99 M67 79 L68 99 M77 78 L79 99" stroke="#EAE2D0" strokeWidth="6" strokeLinecap="round" />
          <path d="M37 78 L36 99 M48 79 L48 99 M67 79 L68 99 M77 78 L79 99" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
          <g className={breathe}>
            <g className={tailWag}>
              <path d="M27 57 L20 47 L28 52 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            </g>
            {/* Udder */}
            <path d="M48 77 Q56 87 64 77" fill="#FBCFE8" stroke={INK} strokeWidth="2" />
            {/* Sleek dairy goat torso */}
            <path
              d="M27 60 C27 48 45 46 66 47 C79 47 84 56 82 68 C79 79 60 80 42 78 C31 77 27 70 27 60 Z"
              fill="url(#rig-saanen-body)"
              stroke={INK}
              strokeWidth="2.6"
            />
            {/* Red leather collar + brass bell */}
            <path d="M72 47 Q80 54 78 64" fill="none" stroke="#B91C1C" strokeWidth="4" strokeLinecap="round" />
            <circle cx="80" cy="65" r="4" fill="#FBBF24" stroke={INK} strokeWidth="1.8" />
          </g>
          <g className={headBob}>
            {/* Curved ivory horns */}
            <path d="M81 29 Q76 15 68 18" fill="none" stroke="#E5C896" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M81 29 Q76 15 68 18" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
            <path d="M89 29 Q87 15 79 16" fill="none" stroke="#E5C896" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M89 29 Q87 15 79 16" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
            <g className={earTwitch}>
              <ellipse cx="75" cy="34" rx="7" ry="3.2" transform="rotate(-18 75 34)" fill="#F8F3E8" stroke={INK} strokeWidth="2" />
            </g>
            {/* Goat neck & head */}
            <path d="M73 53 C73 39 78 29 88 29 C96 29 104 37 104 44 C104 49 95 53 86 53 Z" fill="url(#rig-saanen-body)" stroke={INK} strokeWidth="2.6" />
            {/* Cheerful Saanen goatee beard */}
            <path d="M96 51 L93 61 L99 54 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
            <circle cx="101" cy="44" r="2.2" fill="#FDA4AF" />
            <g className={blink}>
              <circle cx="88" cy="38" r="2.9" fill="#18120C" />
              <circle cx="89" cy="37" r="1" fill="#FFFFFF" />
            </g>
          </g>
        </svg>
      );

    case AnimalId.ANGORA_GOAT:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="rig-angora-fleece" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="65%" stopColor="#FAF3E3" />
              <stop offset="100%" stopColor="#E6D8BD" />
            </linearGradient>
          </defs>
          <ellipse cx="58" cy="103" rx="35" ry="7" fill={shadowFill} />
          <path d="M36 82 L35 98 M49 82 L49 98 M66 82 L67 98 M77 82 L78 98" stroke="#5A4632" strokeWidth="5" strokeLinecap="round" />
          <g className={breathe}>
            {/* Flowing silky Angora mohair skirt */}
            <path
              d="M24 62 C23 48 36 43 56 44 C76 44 88 51 86 67 C85 78 78 86 70 84 C65 89 56 89 51 84 C44 88 33 87 28 80 C23 76 23 68 24 62 Z"
              fill="url(#rig-angora-fleece)"
              stroke={INK}
              strokeWidth="2.6"
            />
            <path d="M34 62 Q38 75 43 63 M49 62 Q54 76 59 63 M65 62 Q70 75 75 63" fill="none" stroke="#DECBB0" strokeWidth="2.2" strokeLinecap="round" />
          </g>
          <g className={headBob}>
            {/* Sweeping spiral amber Angora horns */}
            <path d="M80 30 Q68 14 58 23 Q54 27 60 30" fill="none" stroke="#D9A05B" strokeWidth="5" strokeLinecap="round" />
            <path d="M80 30 Q68 14 58 23 Q54 27 60 30" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
            <path d="M90 30 Q84 14 75 18" fill="none" stroke="#D9A05B" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M90 30 Q84 14 75 18" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
            <g className={earTwitch}>
              <ellipse cx="75" cy="40" rx="4" ry="8" transform="rotate(20 75 40)" fill="#FAF3E3" stroke={INK} strokeWidth="2" />
            </g>
            <path d="M74 52 C74 37 81 29 90 30 C98 31 104 39 102 46 C100 52 91 54 83 54 Z" fill="url(#rig-angora-fleece)" stroke={INK} strokeWidth="2.6" />
            <path d="M93 52 L90 62 L97 54 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
            <g className={blink}>
              <circle cx="89" cy="39" r="2.8" fill="#18120C" />
              <circle cx="89.8" cy="38.2" r="1" fill="#FFFFFF" />
            </g>
          </g>
        </svg>
      );

    /* ==================== 3 BAL ARISI IRKI ==================== */
    case AnimalId.ITALIAN_BEE:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="rig-ita-gold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="55%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="100" rx="22" ry="5" fill={shadowFill} />
          <g className={beeHover}>
            {/* Back translucent wing */}
            <g className={beeWing}>
              <ellipse cx="48" cy="36" rx="18" ry="10" transform="rotate(-24 48 36)" fill="#E0F2FE" fillOpacity="0.82" stroke={INK} strokeWidth="2.2" />
            </g>
            {/* Honeybee plump golden abdomen with 3 warm brown stripes */}
            <ellipse cx="47" cy="63" rx="23" ry="17" fill="url(#rig-ita-gold)" stroke={INK} strokeWidth="2.6" />
            <path d="M35 48 Q39 63 35 78" fill="none" stroke="#5B3314" strokeWidth="5.2" strokeLinecap="round" />
            <path d="M47 46 Q51 63 47 80" fill="none" stroke="#5B3314" strokeWidth="5.2" strokeLinecap="round" />
            <path d="M58 49 Q61 63 58 77" fill="none" stroke="#5B3314" strokeWidth="4.8" strokeLinecap="round" />
            {/* Fuzzy thorax & pollen basket leg */}
            <circle cx="67" cy="60" r="14" fill="#FBBF24" stroke={INK} strokeWidth="2.6" />
            <circle cx="56" cy="79" r="4" fill="#FDE047" stroke={INK} strokeWidth="1.8" />
            {/* Front wing */}
            <g className={beeWing} style={{ animationDelay: '0.06s' }}>
              <ellipse cx="59" cy="38" rx="19" ry="11" transform="rotate(-12 59 38)" fill="#F0F9FF" fillOpacity="0.88" stroke={INK} strokeWidth="2.2" />
            </g>
            {/* Friendly head & antennae */}
            <circle cx="82" cy="57" r="12" fill="#452712" stroke={INK} strokeWidth="2.5" />
            <path d="M84 46 Q89 35 95 36" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
            <path d="M88 47 Q95 38 100 41" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
            <circle cx="95" cy="36" r="2.2" fill="#FBBF24" />
            <circle cx="100" cy="41" r="2.2" fill="#FBBF24" />
            <ellipse cx="83" cy="62" rx="3.2" ry="2" fill="#FB7185" opacity="0.65" />
            <g className={blink}>
              <circle cx="85" cy="55" r="3.2" fill="#FFFFFF" />
              <circle cx="85.8" cy="55" r="1.9" fill="#18120C" />
            </g>
          </g>
        </svg>
      );

    case AnimalId.CARNIOLAN_BEE:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="rig-carn-body" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#64748B" />
              <stop offset="60%" stopColor="#334155" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="100" rx="22" ry="5" fill={shadowFill} />
          <g className={beeHover}>
            <g className={beeWing}>
              <ellipse cx="48" cy="36" rx="18" ry="10" transform="rotate(-24 48 36)" fill="#E0F2FE" fillOpacity="0.8" stroke={INK} strokeWidth="2.2" />
            </g>
            <ellipse cx="47" cy="63" rx="23" ry="16" fill="url(#rig-carn-body)" stroke={INK} strokeWidth="2.6" />
            {/* Distinct silver-gray Carniolan bands */}
            <path d="M35 49 Q39 63 35 77" fill="none" stroke="#E2E8F0" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M47 47 Q51 63 47 79" fill="none" stroke="#CBD5E1" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M58 49 Q61 63 58 77" fill="none" stroke="#E2E8F0" strokeWidth="4.2" strokeLinecap="round" />
            <circle cx="67" cy="60" r="13.5" fill="#475569" stroke={INK} strokeWidth="2.6" />
            <g className={beeWing} style={{ animationDelay: '0.06s' }}>
              <ellipse cx="59" cy="38" rx="19" ry="11" transform="rotate(-12 59 38)" fill="#F8FAFC" fillOpacity="0.88" stroke={INK} strokeWidth="2.2" />
            </g>
            <circle cx="82" cy="57" r="11.5" fill="#1E293B" stroke={INK} strokeWidth="2.5" />
            <path d="M84 46 Q89 35 95 36" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
            <path d="M88 47 Q95 38 100 41" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
            <circle cx="95" cy="36" r="2.2" fill="#CBD5E1" />
            <circle cx="100" cy="41" r="2.2" fill="#CBD5E1" />
            <g className={blink}>
              <circle cx="85" cy="55" r="3.1" fill="#FFFFFF" />
              <circle cx="85.8" cy="55" r="1.8" fill="#0F172A" />
            </g>
          </g>
        </svg>
      );

    case AnimalId.CAUCASIAN_BEE:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="rig-cauc-body" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#52525B" />
              <stop offset="100%" stopColor="#18181B" />
            </linearGradient>
          </defs>
          <ellipse cx="60" cy="100" rx="22" ry="5" fill={shadowFill} />
          <g className={beeHover}>
            <g className={beeWing}>
              <ellipse cx="48" cy="36" rx="18" ry="10" transform="rotate(-24 48 36)" fill="#FEF3C7" fillOpacity="0.78" stroke={INK} strokeWidth="2.2" />
            </g>
            <ellipse cx="47" cy="63" rx="23" ry="16" fill="url(#rig-cauc-body)" stroke={INK} strokeWidth="2.6" />
            {/* Warm bronze-amber stripes on dark mountain Caucasian bee */}
            <path d="M35 49 Q39 63 35 77" fill="none" stroke="#D97706" strokeWidth="4.2" strokeLinecap="round" />
            <path d="M47 47 Q51 63 47 79" fill="none" stroke="#B45309" strokeWidth="4.2" strokeLinecap="round" />
            <path d="M58 49 Q61 63 58 77" fill="none" stroke="#D97706" strokeWidth="4" strokeLinecap="round" />
            <circle cx="67" cy="60" r="13.5" fill="#78350F" stroke={INK} strokeWidth="2.6" />
            <g className={beeWing} style={{ animationDelay: '0.06s' }}>
              <ellipse cx="59" cy="38" rx="19" ry="11" transform="rotate(-12 59 38)" fill="#FFFBEB" fillOpacity="0.88" stroke={INK} strokeWidth="2.2" />
            </g>
            <circle cx="82" cy="57" r="11.5" fill="#27272A" stroke={INK} strokeWidth="2.5" />
            <path d="M84 46 Q89 35 95 36" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
            <path d="M88 47 Q95 38 100 41" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" />
            <circle cx="95" cy="36" r="2.2" fill="#F59E0B" />
            <circle cx="100" cy="41" r="2.2" fill="#F59E0B" />
            <g className={blink}>
              <circle cx="85" cy="55" r="3.1" fill="#FFFFFF" />
              <circle cx="85.8" cy="55" r="1.8" fill="#18120C" />
            </g>
          </g>
        </svg>
      );

    /* ==================== 3 İNEK & 1 TOSUN IRKI ==================== */
    case AnimalId.JERSEY_COW:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="rig-jersey-coat" cx="45%" cy="35%" r="68%">
              <stop offset="0%" stopColor="#E6B88A" />
              <stop offset="60%" stopColor="#C68B59" />
              <stop offset="100%" stopColor="#9A6034" />
            </radialGradient>
          </defs>
          <ellipse cx="58" cy="103" rx="38" ry="7.5" fill={shadowFill} />
          {/* Legs */}
          <rect x="31" y="76" width="8" height="23" rx="3" fill="#B57A4A" stroke={INK} strokeWidth="2.3" />
          <rect x="43" y="77" width="8" height="22" rx="3" fill="#9A6034" stroke={INK} strokeWidth="2.3" />
          <rect x="65" y="77" width="8" height="22" rx="3" fill="#9A6034" stroke={INK} strokeWidth="2.3" />
          <rect x="76" y="76" width="8" height="23" rx="3" fill="#B57A4A" stroke={INK} strokeWidth="2.3" />
          <g className={breathe}>
            <g className={tailWag}>
              <path d="M22 52 Q14 66 19 79" fill="none" stroke="#8C5228" strokeWidth="3" strokeLinecap="round" />
              <ellipse cx="19" cy="81" rx="3.5" ry="5" fill="#4A2B13" stroke={INK} strokeWidth="1.6" />
            </g>
            {/* Udder */}
            <path d="M46 77 Q56 89 67 77" fill="#FBCFE8" stroke={INK} strokeWidth="2.2" />
            {/* Fawn Jersey body */}
            <path
              d="M22 57 C21 44 37 40 62 42 C80 43 87 52 86 67 C85 78 65 81 42 79 C27 78 22 69 22 57 Z"
              fill="url(#rig-jersey-coat)"
              stroke={INK}
              strokeWidth="2.6"
            />
            <path d="M71 45 Q80 54 78 67" fill="none" stroke="#991B1B" strokeWidth="4.2" strokeLinecap="round" />
            <circle cx="80" cy="69" r="4.2" fill="#FBBF24" stroke={INK} strokeWidth="1.8" />
          </g>
          <g className={headBob}>
            <g className={earTwitch}>
              <ellipse cx="72" cy="37" rx="8" ry="4" transform="rotate(-18 72 37)" fill="#C68B59" stroke={INK} strokeWidth="2.2" />
              <ellipse cx="101" cy="38" rx="8" ry="4" transform="rotate(18 101 38)" fill="#C68B59" stroke={INK} strokeWidth="2.2" />
            </g>
            <path d="M77 29 Q74 20 80 21" fill="none" stroke="#FEF3C7" strokeWidth="4" strokeLinecap="round" />
            <path d="M96 29 Q99 20 93 21" fill="none" stroke="#FEF3C7" strokeWidth="4" strokeLinecap="round" />
            {/* Sweet Jersey head */}
            <rect x="74" y="29" width="25" height="29" rx="11" fill="url(#rig-jersey-coat)" stroke={INK} strokeWidth="2.6" />
            {/* Creamy pale muzzle band */}
            <ellipse cx="86.5" cy="51" rx="11.5" ry="7.5" fill="#F7E4CE" stroke={INK} strokeWidth="2.2" />
            <circle cx="82" cy="50" r="1.6" fill="#4A2B13" />
            <circle cx="91" cy="50" r="1.6" fill="#4A2B13" />
            <path d="M83 54 Q86.5 57 90 54" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
            <g className={blink}>
              <circle cx="80.5" cy="39" r="3" fill="#18120C" />
              <circle cx="81.3" cy="38" r="1.1" fill="#FFFFFF" />
              <circle cx="92.5" cy="39" r="3" fill="#18120C" />
              <circle cx="93.3" cy="38" r="1.1" fill="#FFFFFF" />
            </g>
          </g>
        </svg>
      );

    case AnimalId.ANATOLIAN_COW:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="rig-anadolu-coat" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6D4C3D" />
              <stop offset="55%" stopColor="#4A3228" />
              <stop offset="100%" stopColor="#2B1D17" />
            </linearGradient>
          </defs>
          <ellipse cx="58" cy="103" rx="38" ry="7.5" fill={shadowFill} />
          <rect x="31" y="76" width="8" height="23" rx="3" fill="#4A3228" stroke={INK} strokeWidth="2.3" />
          <rect x="43" y="77" width="8" height="22" rx="3" fill="#3B261E" stroke={INK} strokeWidth="2.3" />
          <rect x="65" y="77" width="8" height="22" rx="3" fill="#3B261E" stroke={INK} strokeWidth="2.3" />
          <rect x="76" y="76" width="8" height="23" rx="3" fill="#4A3228" stroke={INK} strokeWidth="2.3" />
          <g className={breathe}>
            <g className={tailWag}>
              <path d="M22 53 Q15 67 20 80" fill="none" stroke="#3B261E" strokeWidth="3" strokeLinecap="round" />
              <ellipse cx="20" cy="82" rx="3.5" ry="5" fill="#1C1411" stroke={INK} strokeWidth="1.6" />
            </g>
            <path d="M46 77 Q56 88 66 77" fill="#FBCFE8" stroke={INK} strokeWidth="2.2" />
            <path
              d="M22 57 C21 44 37 40 62 42 C80 43 87 52 86 67 C85 78 65 81 42 79 C27 78 22 69 22 57 Z"
              fill="url(#rig-anadolu-coat)"
              stroke={INK}
              strokeWidth="2.6"
            />
            {/* Warm tawny Anatolian dorsal stripe */}
            <path d="M30 44 Q54 41 74 44" fill="none" stroke="#C08457" strokeWidth="4" strokeLinecap="round" opacity="0.7" />
          </g>
          <g className={headBob}>
            <g className={earTwitch}>
              <ellipse cx="72" cy="37" rx="8" ry="4" transform="rotate(-18 72 37)" fill="#4A3228" stroke={INK} strokeWidth="2.2" />
              <ellipse cx="101" cy="38" rx="8" ry="4" transform="rotate(18 101 38)" fill="#4A3228" stroke={INK} strokeWidth="2.2" />
            </g>
            {/* Lyre-shaped Anatolian horns */}
            <path d="M77 29 Q71 17 79 15" fill="none" stroke="#F5E6C8" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M77 29 Q71 17 79 15" fill="none" stroke={INK} strokeWidth="1.9" strokeLinecap="round" />
            <path d="M96 29 Q102 17 94 15" fill="none" stroke="#F5E6C8" strokeWidth="4.5" strokeLinecap="round" />
            <path d="M96 29 Q102 17 94 15" fill="none" stroke={INK} strokeWidth="1.9" strokeLinecap="round" />
            <rect x="74" y="29" width="25" height="29" rx="11" fill="url(#rig-anadolu-coat)" stroke={INK} strokeWidth="2.6" />
            <ellipse cx="86.5" cy="51" rx="11" ry="7.2" fill="#A67C68" stroke={INK} strokeWidth="2.2" />
            <circle cx="82" cy="50" r="1.6" fill="#1C1411" />
            <circle cx="91" cy="50" r="1.6" fill="#1C1411" />
            <g className={blink}>
              <circle cx="80.5" cy="39" r="3" fill="#18120C" />
              <circle cx="81.3" cy="38" r="1.1" fill="#FFFFFF" />
              <circle cx="92.5" cy="39" r="3" fill="#18120C" />
              <circle cx="93.3" cy="38" r="1.1" fill="#FFFFFF" />
            </g>
          </g>
        </svg>
      );

    case AnimalId.HOLSTEIN_COW:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <ellipse cx="58" cy="103" rx="39" ry="7.5" fill={shadowFill} />
          <rect x="30" y="76" width="8.5" height="23" rx="3" fill="#FFFFFF" stroke={INK} strokeWidth="2.3" />
          <rect x="42" y="77" width="8.5" height="22" rx="3" fill="#1E293B" stroke={INK} strokeWidth="2.3" />
          <rect x="65" y="77" width="8.5" height="22" rx="3" fill="#FFFFFF" stroke={INK} strokeWidth="2.3" />
          <rect x="77" y="76" width="8.5" height="23" rx="3" fill="#1E293B" stroke={INK} strokeWidth="2.3" />
          <g className={breathe}>
            <g className={tailWag}>
              <path d="M22 52 Q14 66 19 79" fill="none" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
              <ellipse cx="19" cy="81" rx="3.5" ry="5" fill="#1E293B" stroke={INK} strokeWidth="1.6" />
            </g>
            <path d="M46 77 Q56 90 68 77" fill="#FBCFE8" stroke={INK} strokeWidth="2.2" />
            {/* White Holstein body with black dairy patches */}
            <path
              d="M21 57 C20 44 37 40 62 42 C80 43 87 52 86 67 C85 78 65 81 42 79 C26 78 21 69 21 57 Z"
              fill="#FFFFFF"
              stroke={INK}
              strokeWidth="2.6"
            />
            <path d="M35 43 C42 42 52 47 49 57 C46 65 34 64 31 55 C29 50 31 44 35 43 Z" fill="#1E293B" />
            <path d="M58 55 C66 53 74 60 72 69 C69 75 58 75 56 67 C54 62 55 56 58 55 Z" fill="#1E293B" />
            <path d="M71 45 Q80 54 78 67" fill="none" stroke="#16A34A" strokeWidth="4" strokeLinecap="round" />
            <circle cx="80" cy="69" r="4.2" fill="#FBBF24" stroke={INK} strokeWidth="1.8" />
          </g>
          <g className={headBob}>
            <g className={earTwitch}>
              <ellipse cx="72" cy="37" rx="8" ry="4" transform="rotate(-18 72 37)" fill="#1E293B" stroke={INK} strokeWidth="2.2" />
              <ellipse cx="101" cy="38" rx="8" ry="4" transform="rotate(18 101 38)" fill="#FFFFFF" stroke={INK} strokeWidth="2.2" />
            </g>
            <path d="M77 29 Q74 20 80 21" fill="none" stroke="#F5E6C8" strokeWidth="4" strokeLinecap="round" />
            <path d="M96 29 Q99 20 93 21" fill="none" stroke="#F5E6C8" strokeWidth="4" strokeLinecap="round" />
            <rect x="74" y="29" width="25" height="29" rx="11" fill="#FFFFFF" stroke={INK} strokeWidth="2.6" />
            {/* Iconic asymmetrical eye patch */}
            <path d="M75 31 C82 29 86 35 84 42 C82 46 75 45 75 39 Z" fill="#1E293B" />
            {/* Rosy pink Holstein muzzle */}
            <ellipse cx="86.5" cy="51" rx="11.5" ry="7.5" fill="#FECDD3" stroke={INK} strokeWidth="2.2" />
            <circle cx="82" cy="50" r="1.6" fill="#881337" />
            <circle cx="91" cy="50" r="1.6" fill="#881337" />
            <path d="M83 54 Q86.5 57 90 54" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
            <g className={blink}>
              <circle cx="80.5" cy="38.5" r="2.9" fill="#FFFFFF" />
              <circle cx="80.8" cy="38.5" r="1.7" fill="#18120C" />
              <circle cx="92.5" cy="38.5" r="2.9" fill="#18120C" />
              <circle cx="93.3" cy="37.6" r="1" fill="#FFFFFF" />
            </g>
          </g>
        </svg>
      );

    case AnimalId.TOSUN_STEER:
    default:
      return (
        <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
          <defs>
            <linearGradient id="rig-tosun-coat" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#99422B" />
              <stop offset="60%" stopColor="#7C2D12" />
              <stop offset="100%" stopColor="#451A03" />
            </linearGradient>
          </defs>
          <ellipse cx="58" cy="104" rx="40" ry="8" fill={shadowFill} />
          <rect x="28" y="75" width="10" height="25" rx="3.5" fill="#6D2812" stroke={INK} strokeWidth="2.4" />
          <rect x="42" y="77" width="10" height="23" rx="3.5" fill="#541F0D" stroke={INK} strokeWidth="2.4" />
          <rect x="65" y="77" width="10" height="23" rx="3.5" fill="#541F0D" stroke={INK} strokeWidth="2.4" />
          <rect x="78" y="75" width="10" height="25" rx="3.5" fill="#6D2812" stroke={INK} strokeWidth="2.4" />
          <g className={breathe}>
            <g className={tailWag}>
              <path d="M21 51 Q13 65 18 79" fill="none" stroke="#541F0D" strokeWidth="3.5" strokeLinecap="round" />
              <ellipse cx="18" cy="81" rx="3.8" ry="5.5" fill="#291206" stroke={INK} strokeWidth="1.6" />
            </g>
            {/* Broad-shouldered muscular Tosun bull torso */}
            <path
              d="M21 56 C20 41 37 36 62 36 C82 36 90 47 89 64 C88 78 68 82 43 80 C26 79 21 69 21 56 Z"
              fill="url(#rig-tosun-coat)"
              stroke={INK}
              strokeWidth="2.8"
            />
            {/* Muscular shoulder crest highlight */}
            <path d="M62 41 Q78 41 83 54" fill="none" stroke="#C26A4E" strokeWidth="3.5" strokeLinecap="round" opacity="0.55" />
          </g>
          <g className={headBob}>
            <g className={earTwitch}>
              <ellipse cx="70" cy="39" rx="8" ry="4" transform="rotate(-15 70 39)" fill="#7C2D12" stroke={INK} strokeWidth="2.2" />
              <ellipse cx="104" cy="39" rx="8" ry="4" transform="rotate(15 104 39)" fill="#7C2D12" stroke={INK} strokeWidth="2.2" />
            </g>
            {/* Bold wide bull horns */}
            <path d="M76 30 Q62 19 66 10" fill="none" stroke="#FEF3C7" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M76 30 Q62 19 66 10" fill="none" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
            <path d="M98 30 Q112 19 108 10" fill="none" stroke="#FEF3C7" strokeWidth="5.5" strokeLinecap="round" />
            <path d="M98 30 Q112 19 108 10" fill="none" stroke={INK} strokeWidth="2.1" strokeLinecap="round" />
            {/* Broad bull head */}
            <rect x="72" y="28" width="29" height="31" rx="11" fill="url(#rig-tosun-coat)" stroke={INK} strokeWidth="2.8" />
            {/* Fluffy forehead curls */}
            <path d="M79 31 Q86.5 27 94 31" fill="none" stroke="#451A03" strokeWidth="4" strokeLinecap="round" />
            <ellipse cx="86.5" cy="52" rx="12" ry="7.8" fill="#D4A383" stroke={INK} strokeWidth="2.2" />
            <circle cx="82" cy="51" r="1.8" fill="#291206" />
            <circle cx="91" cy="51" r="1.8" fill="#291206" />
            {/* Brass nose ring */}
            <circle cx="86.5" cy="58" r="4.5" fill="none" stroke="#FBBF24" strokeWidth="2.4" />
            <g className={blink}>
              <circle cx="79.5" cy="39" r="2.9" fill="#18120C" />
              <circle cx="80.3" cy="38.2" r="1" fill="#FFFFFF" />
              <circle cx="93.5" cy="39" r="2.9" fill="#18120C" />
              <circle cx="94.3" cy="38.2" r="1" fill="#FFFFFF" />
            </g>
          </g>
        </svg>
      );
  }
};
