import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Sparkles, Trophy, X } from 'lucide-react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AchievementIcon, AchievementsView } from './components/AchievementsView';
import { BottomNav } from './components/BottomNav';
import { DeliView } from './components/DeliView';
import { EconomyStatsView } from './components/EconomyStatsView';
import { FarmAlbumView } from './components/FarmAlbumView';
import { FarmHomeView } from './components/FarmHomeView';
import { FarmerProfileView } from './components/FarmerProfileView';
import { FeedDepotView } from './components/FeedDepotView';
import { HousingView } from './components/HousingView';
import { MarketView } from './components/MarketView';
import { OfflineSummaryModal } from './components/OfflineSummaryModal';
import { PastoralBackdrop } from './components/PastoralBackdrop';
import { QuestsView } from './components/QuestsView';
import { ResetModal } from './components/ResetModal';
import { TopBar } from './components/TopBar';
import { UpgradesView } from './components/UpgradesView';
import { WarehouseView } from './components/WarehouseView';
import { CoinMedallion, THEME_PALETTE } from './components/farmTheme';
import { GameProvider, useGame } from './context/GameContext';
import { TabId } from './types/game';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function resetViewportScroll(container?: HTMLElement | null): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  if (container) {
    container.scrollTop = 0;
    container.scrollLeft = 0;
  }

  if (document.documentElement) {
    document.documentElement.scrollTop = 0;
    document.documentElement.scrollLeft = 0;
  }

  if (document.body) {
    document.body.scrollTop = 0;
    document.body.scrollLeft = 0;
  }

  try {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  } catch {
    window.scrollTo(0, 0);
  }
}

const GameShell: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    themeMode,
    toast,
    dismissToast,
    achievementBanner,
    dismissAchievementBanner,
    levelUpBanner,
    dismissLevelUpBanner,
    floatingFeedbacks,
    resetGame,
  } = useGame();
  const [resetOpen, setResetOpen] = useState(false);
  const shellRef = useRef<HTMLDivElement | null>(null);
  const prevTabRef = useRef<TabId>(activeTab);

  // Reset scroll to top only when switching between main sections/tabs (never for modals/popups)
  useIsomorphicLayoutEffect(() => {
    if (prevTabRef.current === activeTab) {
      return;
    }
    prevTabRef.current = activeTab;

    resetViewportScroll(shellRef.current);

    let rafId: number | null = null;
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      rafId = window.requestAnimationFrame(() => {
        if (
          window.scrollY > 0 ||
          (document.documentElement?.scrollTop || 0) > 0 ||
          (document.body?.scrollTop || 0) > 0
        ) {
          resetViewportScroll(shellRef.current);
        }
      });
    }

    return () => {
      if (rafId !== null && typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [activeTab]);

  const renderScreen = () => {
    switch (activeTab) {
      case TabId.HOME:
        return <FarmHomeView />;
      case TabId.MARKET:
        return <MarketView />;
      case TabId.HOUSING:
        return <HousingView />;
      case TabId.FEED:
        return <FeedDepotView />;
      case TabId.WAREHOUSE:
        return <WarehouseView />;
      case TabId.UPGRADES:
        return <UpgradesView />;
      case TabId.DELI:
        return <DeliView />;
      case TabId.QUESTS:
        return <QuestsView />;
      case TabId.ECONOMY:
        return <EconomyStatsView />;
      case TabId.ACHIEVEMENTS:
        return <AchievementsView />;
      case TabId.PROFILE:
        return <FarmerProfileView onOpenReset={() => setResetOpen(true)} />;
      case TabId.ALBUM:
        return <FarmAlbumView />;
      default:
        return <FarmHomeView />;
    }
  };

  return (
    <div
      ref={shellRef}
      className={`relative min-h-screen flex flex-col overflow-x-hidden transition-colors duration-700 ${THEME_PALETTE.day.pageBgClass} ${
        themeMode === 'night' ? 'text-[#EEF2FF]' : ''
      }`}
    >
      <div
        aria-hidden="true"
        data-night-fx="true"
        className={`pointer-events-none fixed inset-0 z-0 transition-opacity duration-700 ease-in-out ${THEME_PALETTE.night.pageBgClass} ${
          themeMode === 'night' ? 'opacity-100' : 'opacity-0'
        }`}
      />
      <PastoralBackdrop />

      <TopBar />

      {/* Floating +Altın / +Ürün Micro Feedback */}
      {floatingFeedbacks.length > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-[5.4rem] right-4 z-40 flex flex-col items-end gap-1.5"
        >
          {floatingFeedbacks.map((fb) => (
            <span
              key={fb.id}
              className={`animate-farm-float-up inline-flex items-center gap-1 px-2.5 py-1 rounded-xl font-mono text-xs font-bold shadow-md border tabular-nums ${
                fb.tone === 'gold'
                  ? 'bg-[#FEF3C7] border-[#DFAF3E] text-[#7A4D00]'
                  : 'bg-[#E1F2E7] border-[#8AC9A1] text-[#1F7A4C]'
              }`}
            >
              {fb.tone === 'gold' ? (
                <CoinMedallion className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Sparkles className="w-3.5 h-3.5 text-[#1F7A4C]" />
              )}
              <span>{fb.label}</span>
            </span>
          ))}
        </div>
      )}

      {/* Achievement Unlock Notification Banner */}
      <AnimatePresence>
        {achievementBanner && (
          <motion.div
            key={achievementBanner.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-[5.75rem] right-4 left-4 sm:left-auto sm:w-96 z-40 pointer-events-auto"
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border-2 border-[#DFAF3E] shadow-[0_8px_24px_rgba(27,42,30,0.16)] bg-gradient-to-r from-[#FFFDF7] to-[#FEF5D6]">
              <button
                type="button"
                onClick={() => {
                  setActiveTab(TabId.ACHIEVEMENTS);
                  dismissAchievementBanner();
                }}
                className="flex items-center gap-3 min-w-0 flex-1 text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#FFF3C4] to-[#FDE084] border border-[#DFAF3E] flex items-center justify-center shrink-0 text-[#8A5600] shadow-xs">
                  <AchievementIcon
                    iconKey={achievementBanner.achievement.iconKey}
                    className="w-5 h-5"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#9A5B00] inline-flex items-center gap-1">
                    <Trophy className="w-3 h-3" aria-hidden="true" />
                    <span>Başarım Açıldı!</span>
                  </p>
                  <p className="text-sm font-bold text-[#1B2A1E] truncate">
                    {achievementBanner.achievement.title}
                  </p>
                  {achievementBanner.achievement.rewardGold > 0 && (
                    <p className="text-xs font-mono font-semibold text-[#1F7A4C] inline-flex items-center gap-1 tabular-nums">
                      <CoinMedallion className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        +{achievementBanner.achievement.rewardGold.toLocaleString('tr-TR')} Altın
                      </span>
                    </p>
                  )}
                </div>
              </button>
              <button
                type="button"
                onClick={dismissAchievementBanner}
                aria-label="Başarım bildirimini kapat"
                className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[#6F5829] hover:bg-[#FDE9A8]/60 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Farmer Level-Up Celebration Banner */}
      <AnimatePresence>
        {levelUpBanner && (
          <motion.div
            key={levelUpBanner.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: -14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.97 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className={`fixed right-4 left-4 sm:left-auto sm:w-96 z-40 pointer-events-auto ${
              achievementBanner ? 'top-[11.25rem]' : 'top-[5.75rem]'
            }`}
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border-2 border-[#7CC799] shadow-[0_8px_24px_rgba(27,42,30,0.16)] bg-gradient-to-r from-[#EEF8F1] to-[#FFFDF8]">
              <button
                type="button"
                onClick={() => {
                  setActiveTab(TabId.PROFILE);
                  dismissLevelUpBanner();
                }}
                className="flex items-center gap-3 min-w-0 flex-1 text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#D7EEDF] to-[#B8DFC6] border border-[#7CC799] flex items-center justify-center shrink-0 text-[#1F7A4C] shadow-xs">
                  <Sparkles className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-[#1F7A4C]">
                    Seviye Atladın!
                  </p>
                  <p className="text-sm font-bold text-[#1B2A1E] truncate">
                    Çiftçi Seviyesi {levelUpBanner.level}
                  </p>
                  {levelUpBanner.rewards.length > 0 && (
                    <p className="text-xs text-[#4F6151] truncate">
                      {levelUpBanner.rewards[levelUpBanner.rewards.length - 1].summary}
                    </p>
                  )}
                </div>
              </button>
              <button
                type="button"
                onClick={dismissLevelUpBanner}
                aria-label="Seviye bildirimini kapat"
                className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[#4F6151] hover:bg-[#E2EDE0] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="relative z-10 flex-1 w-full max-w-7xl mx-auto px-3.5 sm:px-6 pt-3.5 sm:pt-5 pb-24 md:pb-10">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.19, ease: [0.16, 1, 0.3, 1] }}
        >
          {renderScreen()}
        </motion.div>
      </main>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 left-4 sm:left-auto sm:w-96 z-[60] pointer-events-auto animate-farm-toast"
        >
          <div
            className={`flex items-center justify-between gap-3 px-4 py-3 rounded-2xl border-2 shadow-[0_6px_20px_rgba(27,42,30,0.14)] bg-[#FFFDF8] ${
              toast.tone === 'success' ? 'border-[#8AC9A1]' : 'border-[#E8A09A]'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {toast.tone === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[#1F7A4C] shrink-0" aria-hidden="true" />
              ) : (
                <AlertCircle className="w-4 h-4 text-[#B42318] shrink-0" aria-hidden="true" />
              )}
              <p className="text-sm font-semibold text-[#1B2A1E] truncate">{toast.message}</p>
            </div>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Bildirimi kapat"
              className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-lg text-[#5A6B5C] hover:bg-[#EFF4EA]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <BottomNav />
      <OfflineSummaryModal />
      <ResetModal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={resetGame}
      />
    </div>
  );
};

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <GameProvider>
        <GameShell />
      </GameProvider>
    </MotionConfig>
  );
}
