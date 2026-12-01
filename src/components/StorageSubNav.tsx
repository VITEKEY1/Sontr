import React from 'react';
import { ArrowUpCircle, Package, Wheat } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { TabId } from '../types/game';

export const StorageSubNav: React.FC = () => {
  const { activeTab, setActiveTab } = useGame();

  const items = [
    { id: TabId.FEED, label: 'Yem Ambarı', icon: Wheat },
    { id: TabId.WAREHOUSE, label: 'Üretim Ambarı', icon: Package },
    { id: TabId.UPGRADES, label: 'Depo Geliştirme', icon: ArrowUpCircle },
  ];

  return (
    <div className="grid grid-cols-3 gap-1.5 p-1.5 game-tab-tray rounded-2xl">
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`min-h-[44px] px-2 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-all whitespace-nowrap active:scale-[0.98] ${
              active
                ? 'bg-[#FFFDF8] text-[#1F7A4C] font-bold shadow-[0_2px_0_0_#CBB58B] border border-[#DECFA9]'
                : 'text-[#4F6151] hover:text-[#1B2A1E]'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
};
