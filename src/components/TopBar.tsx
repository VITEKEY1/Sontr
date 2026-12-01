import React, { useEffect, useRef, useState } from 'react';
import { Moon, Sparkles, Sun, Volume2, VolumeX } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useGame } from '../context/GameContext';
import { GAME_BRAND } from '../economy/config';
import { TabId } from '../types/game';
import { ArtifactCollectionModal } from './ArtifactCollectionModal';
import { CosmeticIcon } from './FarmerVisuals';
import {
  ArtifactCollectionEmblem,
  CoinMedallion,
  FarmCrestEmblem,
  GameNavEmblem,
} from './farmTheme';

interface TopBarProps {
  onOpenReset?: () => void;
}

interface DesktopNavItem {
  id: TabId;
  matchTabs: TabId[];
  label: string;
}

const DESKTOP_NAV: DesktopNavItem[] = [
  { id: TabId.HOME, matchTabs: [TabId.HOME], label: 'Çiftlik' },
  { id: TabId.MARKET, matchTabs: [TabId.MARKET], label: 'Pazar' },
  { id: TabId.HOUSING, matchTabs: [TabId.HOUSING], label: 'Kümes & Ahır' },
  {
    id: TabId.WAREHOUSE,
    matchTabs: [TabId.FEED, TabId.WAREHOUSE, TabId.UPGRADES],
    label: 'Ambarlar',
  },
  { id: TabId.DELI, matchTabs: [TabId.DELI], label: 'Şarküteri' },
  {
    id: TabId.QUESTS,
    matchTabs: [TabId.QUESTS, TabId.ECONOMY, TabId.ACHIEVEMENTS, TabId.ALBUM],
    label: 'Görev & Albüm',
  },
  { id: TabId.PROFILE, matchTabs: [TabId.PROFILE], label: 'Profil' },
];

function useAnimatedGold(target: number): number {
  const [display, setDisplay] = useState<number>(target);
  const currentRef = useRef<number>(target);
  currentRef.current = display;

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
      setDisplay(target);
      return;
    }
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || currentRef.current === target) {
      setDisplay(target);
      return;
    }

    const startVal = currentRef.current;
    const diff = target - startVal;
    const duration = Math.min(480, Math.max(180, Math.abs(diff) > 100 ? 400 : 240));
    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(startVal + diff * eased));
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        setDisplay(target);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [target]);

  return display;
}

export const TopBar: React.FC<TopBarProps> = () => {
  const {
    state,
    activeTab,
    setActiveTab,
    toggleSound,
    themeMode,
    toggleTheme,
    claimableQuestCount,
    claimableMilestoneCount,
    farmerProgress,
    equippedTitle,
    equippedBadge,
    xpPopup,
    metrics,
    adAvailability,
    rewardedAdStatus,
    nextAdArtifact,
    adArtifacts,
  } = useGame();

  const [collectionOpen, setCollectionOpen] = useState(false);

  const totalClaimableQuestsAndMilestones = claimableQuestCount + claimableMilestoneCount;
  const animatedGold = useAnimatedGold(state.gold);
  const unlockedArtifactsCount = adArtifacts.filter((item) => item.unlocked).length;
  const hasReadyArtifactAd =
    adAvailability.ready && rewardedAdStatus.canWatch && nextAdArtifact !== null;
  const collectionTooltip = nextAdArtifact
    ? `Çiftlik Evleri Koleksiyonu (${unlockedArtifactsCount}/${adArtifacts.length}) — Sıradaki: ${nextAdArtifact.artifact.name}`
    : `Çiftlik Evleri Koleksiyonu (${unlockedArtifactsCount}/${adArtifacts.length})`;

  const isProgressTab =
    activeTab === TabId.QUESTS ||
    activeTab === TabId.ECONOMY ||
    activeTab === TabId.ACHIEVEMENTS ||
    activeTab === TabId.ALBUM ||
    activeTab === TabId.PROFILE;

  return (
    <>
      <header className="sticky top-0 z-30 game-wood-bar border-b-2 pt-safe">
        <div className="max-w-6xl mx-auto h-14 px-2.5 sm:px-5 flex items-center justify-between gap-1.5 sm:gap-3">
          {/* Zone 1: Brand Emblem + Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab(TabId.HOME)}
            className="font-display text-base sm:text-lg font-bold tracking-tight text-[#1B2A1E] whitespace-nowrap shrink-0 min-h-[44px] flex items-center gap-1.5 sm:gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F7A4C] rounded-md active:scale-[0.98] transition-transform"
          >
            <FarmCrestEmblem className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 drop-shadow-xs" />
            <span className="hidden min-[440px]:inline">{GAME_BRAND.name}</span>
            <span className="hidden min-[380px]:inline min-[440px]:hidden">Neşeli</span>
          </button>

        {/* Zone 2: Clean Grouped Desktop Navigation */}
        <nav
          className="hidden md:flex items-center gap-1.5 lg:gap-2 overflow-x-auto no-scrollbar"
          aria-label="Ana menü"
        >
          {DESKTOP_NAV.map((item) => {
            const isActive = item.matchTabs.includes(activeTab);
            let badgeText: string | null = null;
            let badgeIsAlert = false;
            if (item.id === TabId.QUESTS && totalClaimableQuestsAndMilestones > 0) {
              badgeText = String(totalClaimableQuestsAndMilestones);
            } else if (item.id === TabId.HOUSING && metrics.readyOffspringCount > 0) {
              badgeText = String(metrics.readyOffspringCount);
            } else if (
              item.id === TabId.WAREHOUSE &&
              metrics.totalAnimals > 0 &&
              (metrics.pauseReason === 'no_feed' || metrics.pauseReason === 'warehouse_full')
            ) {
              badgeText = '!';
              badgeIsAlert = true;
            }
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative px-2.5 py-1.5 rounded-xl text-xs lg:text-[13px] font-semibold whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F7A4C] inline-flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-[#1F7A4C] text-white shadow-[0_2px_0_0_#134E30]'
                    : 'text-[#4F6151] hover:text-[#1B2A1E] hover:bg-[#EAE0C7]/70'
                }`}
              >
                <span>{item.label}</span>
                {badgeText && (
                  <span
                    className={`min-w-[16px] h-[16px] px-1 rounded-full text-white text-[9px] font-mono font-bold inline-flex items-center justify-center leading-none ${
                      badgeIsAlert ? 'bg-[#DC2626]' : 'bg-[#D97706]'
                    }`}
                  >
                    {badgeText}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Tactile Oyun Altını HUD + Collection Entry + Utility Controls */}
        <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
          <div
            className="game-coin-badge flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1 rounded-xl"
            aria-label={`Oyun Altını Bakiyesi: ${state.gold}`}
          >
            <CoinMedallion className="w-4 h-4 sm:w-[18px] sm:h-[18px] shrink-0" />
            <span className="font-mono text-xs sm:text-sm font-bold text-[#6F4300] tabular-nums whitespace-nowrap">
              {animatedGold.toLocaleString('tr-TR')}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setCollectionOpen(true)}
            aria-label={collectionTooltip}
            title={collectionTooltip}
            data-testid="topbar-collection-btn"
            className={`relative min-w-[38px] sm:min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-[#1F7A4C] ${
              collectionOpen
                ? 'bg-[#FEF3C7] border-[#DFAF3E] text-[#8A5600] ring-1 ring-[#DFAF3E]/40'
                : 'border-[#EED083] bg-[#FEF3C7]/70 hover:bg-[#FEF3C7] text-[#7A4D00]'
            }`}
          >
            <ArtifactCollectionEmblem className="w-5 h-5" />
            {hasReadyArtifactAd && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#D97706] ring-1 ring-white"
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab(TabId.QUESTS)}
            aria-label="Görevler, Albüm, Ekonomi, Başarımlar ve Profil"
            title="Görevler, Albüm, Ekonomi, Başarımlar ve Profil"
            className={`md:hidden relative min-w-[36px] sm:min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-[#1F7A4C] ${
              isProgressTab
                ? 'bg-[#E2F3E9] text-[#1F7A4C] ring-1 ring-[#1F7A4C]/35'
                : 'text-[#526354] hover:bg-[#EAEFE4]'
            }`}
          >
            <GameNavEmblem icon="quests" className="w-5 h-5" />
            {totalClaimableQuestsAndMilestones > 0 && (
              <span className="absolute top-1 right-1 min-w-[15px] h-[15px] px-0.5 rounded-full bg-[#D97706] text-white text-[9px] font-mono font-bold flex items-center justify-center leading-none ring-1 ring-white">
                {totalClaimableQuestsAndMilestones}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={themeMode === 'night' ? 'Gündüz moduna geç' : 'Gece moduna geç'}
            title={themeMode === 'night' ? 'Gündüz moduna geç' : 'Gece moduna geç'}
            className="min-w-[36px] sm:min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#526354] hover:text-[#1B2A1E] hover:bg-[#EAEFE4] transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-[#1F7A4C]"
          >
            {themeMode === 'night' ? (
              <Sun className="w-4 h-4 text-[#FCD34D]" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={toggleSound}
            aria-label={state.soundEnabled ? 'Sesi kapat' : 'Sesi aç'}
            title={state.soundEnabled ? 'Sesi kapat' : 'Sesi aç'}
            className="min-w-[36px] sm:min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#526354] hover:text-[#1B2A1E] hover:bg-[#EAEFE4] transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-[#1F7A4C]"
          >
            {state.soundEnabled ? (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            ) : (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Slim Farmer Level & XP Progress Strip */}
      <div className="border-t border-[#E4EBDA] bg-[#F5F8F0]">
        <div className="max-w-6xl mx-auto px-3 sm:px-5 h-6 flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab(TabId.PROFILE)}
            aria-label={`Çiftçi Profili — Seviye ${farmerProgress.level} (${farmerProgress.currentLevelXp} / ${farmerProgress.xpForNextLevel} XP)`}
            className="flex-1 min-w-0 flex items-center gap-2 sm:gap-3 text-left group focus-visible:outline-2 focus-visible:outline-[#1F7A4C] rounded-sm"
          >
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1F7A4C] whitespace-nowrap shrink-0 tabular-nums">
              {equippedBadge ? (
                <CosmeticIcon iconKey={equippedBadge.iconKey} className="w-3.5 h-3.5 text-[#C47F08] shrink-0" />
              ) : (
                <Sparkles className="w-3 h-3 text-[#C47F08] shrink-0" aria-hidden="true" />
              )}
              <span>
                Sv.{farmerProgress.level} — {farmerProgress.currentLevelXp.toLocaleString('tr-TR')} /{' '}
                {farmerProgress.xpForNextLevel.toLocaleString('tr-TR')} XP
              </span>
            </span>

            {equippedTitle && (
              <span className="hidden sm:inline text-[11px] font-medium text-[#5A6B5C] truncate">
                · {equippedTitle.name}
              </span>
            )}

            <div className="flex-1 min-w-[48px] max-w-xs h-1.5 rounded-full bg-[#E5ECD9] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1F7A4C] to-[#34D399] transition-[width] duration-300"
                style={{ width: `${farmerProgress.percent}%` }}
              />
            </div>
          </button>

          <div className="relative shrink-0 min-w-[54px] flex justify-end">
            <AnimatePresence>
              {xpPopup && (
                <motion.span
                  key={xpPopup.id}
                  initial={{ opacity: 0, y: 6, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.94 }}
                  transition={{ duration: 0.22 }}
                  className="font-mono text-[11px] font-bold text-[#1F7A4C] bg-[#E1F2E7] border border-[#9FD3B1] px-1.5 py-0.5 rounded-md tabular-nums whitespace-nowrap"
                >
                  +{xpPopup.amount} XP
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
      </header>

      <ArtifactCollectionModal
        open={collectionOpen}
        onClose={() => setCollectionOpen(false)}
      />
    </>
  );
};
