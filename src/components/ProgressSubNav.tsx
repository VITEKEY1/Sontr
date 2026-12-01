import React from 'react';
import { BarChart3, BookOpen, ClipboardList, Trophy, User } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { TabId } from '../types/game';

export const ProgressSubNav: React.FC = () => {
  const { activeTab, setActiveTab, claimableQuestCount, claimableMilestoneCount, farmerProgress } = useGame();
  const totalClaimable = claimableQuestCount + claimableMilestoneCount;

  const items = [
    {
      id: TabId.QUESTS,
      label: 'Görevler',
      icon: ClipboardList,
      badge: totalClaimable > 0 ? String(totalClaimable) : null,
      badgeTone: 'amber' as const,
    },
    {
      id: TabId.ECONOMY,
      label: 'Ekonomi',
      icon: BarChart3,
      badge: null,
      badgeTone: 'amber' as const,
    },
    {
      id: TabId.ACHIEVEMENTS,
      label: 'Başarımlar',
      icon: Trophy,
      badge: null,
      badgeTone: 'amber' as const,
    },
    {
      id: TabId.ALBUM,
      label: 'Albüm',
      icon: BookOpen,
      badge: null,
      badgeTone: 'amber' as const,
    },
    {
      id: TabId.PROFILE,
      label: 'Profil',
      icon: User,
      badge: `Sv.${farmerProgress.level}`,
      badgeTone: 'emerald' as const,
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1.5 game-tab-tray rounded-2xl">
      {items.map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveTab(item.id)}
            className={`relative min-h-[44px] px-2.5 sm:px-3 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-all whitespace-nowrap active:scale-[0.98] ${
              active
                ? 'bg-[#FFFDF8] text-[#1F7A4C] font-bold shadow-[0_2px_0_0_#CBB58B] border border-[#DECFA9]'
                : 'text-[#4F6151] hover:text-[#1B2A1E]'
            }`}
          >
            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{item.label}</span>
            {item.badge !== null && (
              <span
                className={`min-w-[18px] h-[18px] px-1.5 rounded-full text-[10px] font-mono font-bold inline-flex items-center justify-center leading-none shrink-0 ${
                  item.badgeTone === 'emerald'
                    ? 'bg-[#1F7A4C] text-white'
                    : 'bg-[#D97706] text-white'
                }`}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
