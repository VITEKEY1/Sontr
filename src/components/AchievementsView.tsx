import React, { useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Award,
  CheckCircle2,
  Coins,
  Crown,
  Egg,
  HeartHandshake,
  Lock,
  MapPin,
  Package,
  ShoppingBag,
  Sparkles,
  Sprout,
  Store,
  Trophy,
  Warehouse,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { ACHIEVEMENT_CATEGORY_LABELS } from '../economy/achievements';
import { AchievementCategory, AchievementDefinition } from '../types/game';
import { ProgressSubNav } from './ProgressSubNav';
import { CoinMedallion } from './farmTheme';

type CategoryFilter = 'all' | AchievementCategory;

export const AchievementIcon: React.FC<{
  iconKey: AchievementDefinition['iconKey'];
  className?: string;
}> = ({ iconKey, className = 'w-5 h-5' }) => {
  switch (iconKey) {
    case 'coins':
      return <Coins className={className} aria-hidden="true" />;
    case 'crown':
      return <Crown className={className} aria-hidden="true" />;
    case 'shopping_bag':
      return <ShoppingBag className={className} aria-hidden="true" />;
    case 'warehouse':
      return <Warehouse className={className} aria-hidden="true" />;
    case 'heart':
      return <HeartHandshake className={className} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'egg':
      return <Egg className={className} aria-hidden="true" />;
    case 'package':
      return <Package className={className} aria-hidden="true" />;
    case 'store':
      return <Store className={className} aria-hidden="true" />;
    case 'map_pin':
      return <MapPin className={className} aria-hidden="true" />;
    case 'arrow_up':
      return <ArrowUpCircle className={className} aria-hidden="true" />;
    case 'sprout':
    default:
      return <Sprout className={className} aria-hidden="true" />;
  }
};

const CATEGORY_ORDER: CategoryFilter[] = [
  'all',
  'economy',
  'animals',
  'production',
  'expansion',
];

export const AchievementsView: React.FC = () => {
  const { achievements, unlockedAchievementCount, totalAchievementCount } = useGame();
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');

  const filteredAchievements = useMemo(() => {
    const base =
      selectedCategory === 'all'
        ? achievements
        : achievements.filter((item) => item.definition.category === selectedCategory);
    return [...base].sort((a, b) => {
      if (a.unlocked !== b.unlocked) {
        return a.unlocked ? -1 : 1;
      }
      return b.percent - a.percent;
    });
  }, [achievements, selectedCategory]);

  const totalCompletionPct =
    totalAchievementCount > 0
      ? Math.round((unlockedAchievementCount / totalAchievementCount) * 100)
      : 0;

  const totalBonusGoldEarned = useMemo(
    () =>
      achievements.reduce(
        (sum, item) => (item.unlocked ? sum + item.definition.rewardGold : sum),
        0,
      ),
    [achievements],
  );

  const formatUnlockDate = (timestamp: number) =>
    new Date(timestamp).toLocaleDateString('tr-TR', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

  return (
    <div className="space-y-6">
      <ProgressSubNav />

      {/* Header & Summary Card */}
      <section className="game-panel rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-b from-[#FFF4C8] to-[#FDE38F] border border-[#DFAF3E] shadow-[0_3px_0_0_#CE9E30] flex items-center justify-center shrink-0">
              <Trophy className="w-6 h-6 text-[#9A5B00]" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#1B2A1E]">
                Çiftlik Başarımları
              </h1>
              <p className="mt-0.5 text-sm text-[#5A6B5C]">
                Üretim, ticaret ve çiftlik gelişimindeki dönüm noktalarını tamamlayarak rozet ve
                ödül altını kazan.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0 bg-[#F5F8F0] border border-[#D7E0CB] rounded-2xl px-4 py-2.5">
            <div>
              <p className="text-[11px] font-semibold text-[#5A6B5C]">Tamamlanan</p>
              <p className="font-mono text-lg font-bold text-[#1F7A4C] tabular-nums">
                {unlockedAchievementCount} / {totalAchievementCount}
              </p>
            </div>
            <div className="h-8 w-px bg-[#D7E0CB]" aria-hidden="true" />
            <div>
              <p className="text-[11px] font-semibold text-[#5A6B5C]">Ödül Altını</p>
              <p className="font-mono text-lg font-bold text-[#8A5600] tabular-nums inline-flex items-center gap-1">
                <Coins className="w-4 h-4 text-[#C47F08]" aria-hidden="true" />
                <span>{totalBonusGoldEarned.toLocaleString('tr-TR')}</span>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#4F6151] mb-1.5">
            <span>Genel Başarım İlerlemesi</span>
            <span className="font-mono text-[#1F7A4C] tabular-nums">%{totalCompletionPct}</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#E5ECD9] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#1F7A4C] transition-[width] duration-300"
              style={{ width: `${totalCompletionPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Category Filter Bar */}
      <div
        role="tablist"
        aria-label="Başarım kategorileri"
        className="flex flex-wrap gap-1.5 p-1.5 game-tab-tray rounded-2xl"
      >
        {CATEGORY_ORDER.map((cat) => {
          const active = selectedCategory === cat;
          const label = cat === 'all' ? 'Tümü' : ACHIEVEMENT_CATEGORY_LABELS[cat];
          const catItems =
            cat === 'all'
              ? achievements
              : achievements.filter((item) => item.definition.category === cat);
          const catUnlocked = catItems.filter((item) => item.unlocked).length;

          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[40px] flex-1 min-w-[110px] px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                active
                  ? 'bg-[#FFFDF8] text-[#1F7A4C] font-semibold shadow-xs'
                  : 'text-[#4F6151] hover:text-[#1B2A1E]'
              }`}
            >
              <span>{label}</span>
              <span
                className={`font-mono text-[11px] px-1.5 py-0.5 rounded-md tabular-nums ${
                  active ? 'bg-[#E2F3E9] text-[#1F7A4C]' : 'bg-[#D7E0CB]/70 text-[#4F6151]'
                }`}
              >
                {catUnlocked}/{catItems.length}
              </span>
            </button>
          );
        })}
      </div>

      {/* Achievements Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredAchievements.map(({ definition, progress, target, percent, unlocked, unlockedAt }) => {
          const categoryLabel = ACHIEVEMENT_CATEGORY_LABELS[definition.category];
          return (
            <article
              key={definition.id}
              className={`rounded-3xl overflow-hidden flex flex-col justify-between transition-colors ${
                unlocked
                  ? 'game-panel !border-[#72B88E]'
                  : 'game-panel-soft opacity-90'
              }`}
            >
              <div>
                {/* Card Top Strip */}
                <div
                  className={`px-5 py-2.5 border-b flex items-center justify-between gap-2 ${
                    unlocked
                      ? 'bg-[#EEF8F1] border-[#CBE6D4]'
                      : 'bg-[#EFF2EA] border-[#E0E6D8]'
                  }`}
                >
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                      unlocked ? 'text-[#1F7A4C]' : 'text-[#5A6B5C]'
                    }`}
                  >
                    <Award className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{categoryLabel}</span>
                  </span>

                  {unlocked ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1F7A4C]">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Tamamlandı</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#667668]">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Kilitli</span>
                    </span>
                  )}
                </div>

                {/* Card Body */}
                <div className="p-5 flex items-start gap-4">
                  <div
                    className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 ${
                      unlocked
                        ? 'bg-gradient-to-b from-[#FFF6D6] to-[#FDE7A2] border-[#DFAF3E] text-[#8A5600] shadow-[0_2px_0_0_#CE9E30]'
                        : 'bg-[#EAEFE3] border-[#D2DAC8] text-[#6E7F70]'
                    }`}
                  >
                    <AchievementIcon iconKey={definition.iconKey} className="w-6 h-6" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <h2
                      className={`font-display text-base sm:text-lg font-bold leading-snug ${
                        unlocked ? 'text-[#1B2A1E]' : 'text-[#3A4A3D]'
                      }`}
                    >
                      {definition.title}
                    </h2>
                    <p
                      className={`mt-1 text-xs sm:text-sm leading-relaxed ${
                        unlocked ? 'text-[#4C6250]' : 'text-[#627264]'
                      }`}
                    >
                      {definition.description}
                    </p>

                    {definition.showProgressBar && (
                      <div className="mt-3">
                        <div className="flex items-center justify-between text-[11px] font-semibold mb-1 tabular-nums">
                          <span className={unlocked ? 'text-[#1F7A4C]' : 'text-[#5A6B5C]'}>
                            {progress.toLocaleString('tr-TR')} / {target.toLocaleString('tr-TR')}{' '}
                            {definition.unitLabel}
                          </span>
                          <span className={unlocked ? 'text-[#1F7A4C]' : 'text-[#5A6B5C]'}>
                            %{percent}
                          </span>
                        </div>
                        <div
                          className={`h-2 w-full rounded-full overflow-hidden ${
                            unlocked ? 'bg-[#D7EEDF]' : 'bg-[#DFE5D6]'
                          }`}
                        >
                          <div
                            className={`h-full rounded-full transition-[width] duration-300 ${
                              unlocked ? 'bg-[#1F7A4C]' : 'bg-[#8DA48E]'
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Card Footer */}
              <div
                className={`px-5 py-3 border-t flex items-center justify-between gap-3 text-xs ${
                  unlocked
                    ? 'bg-[#F8FCF9] border-[#E1EFE5]'
                    : 'bg-[#F2F5EC] border-[#E2E8DA]'
                }`}
              >
                <span
                  className={`font-mono font-bold inline-flex items-center gap-1 tabular-nums ${
                    unlocked ? 'text-[#8A5600]' : 'text-[#6B6352]'
                  }`}
                >
                  <CoinMedallion className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {unlocked
                      ? `Ödül Verildi: +${definition.rewardGold.toLocaleString('tr-TR')} Altın`
                      : `Ödül: +${definition.rewardGold.toLocaleString('tr-TR')} Altın`}
                  </span>
                </span>

                {unlocked && unlockedAt ? (
                  <span className="text-[11px] text-[#4C6651] tabular-nums">
                    {formatUnlockDate(unlockedAt)}
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-[#6B7B6D]">
                    {definition.showProgressBar ? 'Devam ediyor' : 'Henüz tamamlanmadı'}
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
