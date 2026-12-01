import React from 'react';
import { useGame } from '../context/GameContext';
import { TabId } from '../types/game';
import { GameIconKey, GameNavEmblem } from './farmTheme';

interface NavTabItem {
  id: TabId;
  matchTabs: TabId[];
  label: string;
  icon: GameIconKey;
}

const MOBILE_TABS: NavTabItem[] = [
  { id: TabId.HOME, matchTabs: [TabId.HOME], label: 'Çiftlik', icon: 'home' },
  { id: TabId.MARKET, matchTabs: [TabId.MARKET], label: 'Pazar', icon: 'market' },
  { id: TabId.HOUSING, matchTabs: [TabId.HOUSING], label: 'Kümes/Ahır', icon: 'housing' },
  {
    id: TabId.WAREHOUSE,
    matchTabs: [TabId.FEED, TabId.WAREHOUSE, TabId.UPGRADES],
    label: 'Ambarlar',
    icon: 'warehouse',
  },
  { id: TabId.DELI, matchTabs: [TabId.DELI], label: 'Şarküteri', icon: 'deli' },
];

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab, metrics } = useGame();

  return (
    <nav
      aria-label="Mobil gezinme çubuğu"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 game-bottom-bar border-t-2 pb-safe"
    >
      <div className="grid grid-cols-5 h-16">
        {MOBILE_TABS.map((tab) => {
          const isActive = tab.matchTabs.includes(activeTab);

          let badgeText: string | null = null;
          let isWarning = false;
          if (tab.id === TabId.WAREHOUSE) {
            if (metrics.totalAnimals > 0 && metrics.pauseReason === 'no_feed') {
              badgeText = '!';
              isWarning = true;
            } else if (metrics.warehouseUsed > 0) {
              badgeText = metrics.warehouseUsed > 99 ? '99+' : String(metrics.warehouseUsed);
            }
          } else if (tab.id === TabId.HOUSING && metrics.readyOffspringCount > 0) {
            badgeText = String(metrics.readyOffspringCount);
          }

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center min-h-[44px] px-1 transition-transform duration-150 active:scale-95 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#1F7A4C] ${
                isActive ? 'text-[#1F7A4C]' : 'text-[#5D6D5F] hover:text-[#1B2A1E]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-10 h-[3px] bg-[#1F7A4C] rounded-b-full"
                />
              )}

              <div
                className={`relative flex items-center justify-center w-11 h-8 rounded-xl transition-all duration-150 ${
                  isActive
                    ? 'bg-[#E2F3E9] ring-1 ring-[#1F7A4C]/25 -translate-y-[1px] shadow-xs'
                    : 'opacity-85'
                }`}
              >
                <GameNavEmblem icon={tab.icon} className="w-[22px] h-[22px]" />
                {badgeText && (
                  <span
                    className={`absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-mono font-semibold flex items-center justify-center leading-none shadow-xs ${
                      isWarning ? 'bg-[#DC2626] text-white' : 'bg-[#D97706] text-white'
                    }`}
                  >
                    {badgeText}
                  </span>
                )}
              </div>

              <span
                className={`text-[11px] leading-tight mt-0.5 whitespace-nowrap truncate max-w-full ${
                  isActive ? 'font-bold' : 'font-medium'
                }`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
