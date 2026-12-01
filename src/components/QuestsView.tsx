import React from 'react';
import {
  ArrowRight,
  ArrowUpCircle,
  CheckCircle2,
  ClipboardList,
  Clock,
  Coins,
  Egg,
  Flag,
  Gift,
  HeartHandshake,
  Lock,
  Sparkles,
  Store,
  Wheat,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { FreeGoldAdCard } from './FreeGoldAdCard';
import { createInitialQuestsState, getTimeUntilMidnightText } from '../economy/quests';
import { ActiveQuestItem } from '../types/game';
import { ProgressSubNav } from './ProgressSubNav';
import { CoinMedallion } from './farmTheme';

const QuestIcon: React.FC<{ iconKey: ActiveQuestItem['iconKey']; className?: string }> = ({
  iconKey,
  className = 'w-5 h-5',
}) => {
  switch (iconKey) {
    case 'egg':
      return <Egg className={className} aria-hidden="true" />;
    case 'coins':
      return <Coins className={className} aria-hidden="true" />;
    case 'wheat':
      return <Wheat className={className} aria-hidden="true" />;
    case 'sparkles':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'store':
      return <Store className={className} aria-hidden="true" />;
    case 'heart':
      return <HeartHandshake className={className} aria-hidden="true" />;
    case 'arrow_up':
    default:
      return <ArrowUpCircle className={className} aria-hidden="true" />;
  }
};

export const QuestsView: React.FC = () => {
  const {
    state,
    claimQuestReward,
    claimDailyBonus,
    farmMilestones,
    showFarmMilestones,
    claimFarmMilestone,
    farmerProgress,
    setActiveTab,
  } = useGame();
  const questsState = state.quests || createInitialQuestsState();
  const daily = questsState.daily;

  const totalCount = daily.quests.length;
  const completedCount = daily.quests.filter((q) => q.completed).length;
  const allCompleted = totalCount > 0 && completedCount === totalCount;
  const overallPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const resetCountdown = getTimeUntilMidnightText();
  const claimedMilestonesCount = farmMilestones.filter((m) => m.claimed).length;
  const activeMilestone = farmMilestones.find((m) => m.unlocked && !m.claimed) ?? null;

  return (
    <div className="space-y-6">
      <ProgressSubNav />

      {/* Permanent 10-Stage Farm Milestones Section */}
      {showFarmMilestones ? (
        <section
          aria-label="Kalıcı Çiftlik Hedefleri"
          className="game-panel rounded-3xl p-5 sm:p-6 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#FEF3C7] border border-[#EED083] text-[#8A5600] flex items-center justify-center shrink-0">
                <Flag className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-[#1B2A1E]">
                  Çiftlik Hedefleri ({farmMilestones.length} Aşama)
                </h2>
                <p className="mt-0.5 text-xs sm:text-sm text-[#5A6B5C]">
                  Başlangıç rehberinden sonra çiftliğini adım adım büyüten kalıcı hedefler. Sıradaki
                  aşamanın ödülü alındığında bir sonraki hedef açılır.
                </p>
              </div>
            </div>
            <span className="font-mono text-xs font-bold text-[#1F7A4C] bg-[#E1F2E7] border border-[#B8DFC6] px-3 py-1.5 rounded-xl tabular-nums self-start sm:self-auto shrink-0">
              {claimedMilestonesCount}/{farmMilestones.length} Alındı
            </span>
          </div>

          {activeMilestone && (
            <div
              className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                activeMilestone.completed
                  ? 'bg-[#FEF9E3] border-[#DFAF3E]'
                  : 'bg-[#FAFDF9] border-[#9FD3B1]'
              }`}
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-bold text-[#1F7A4C] tabular-nums">
                    Aktif Aşama {activeMilestone.definition.order}/{farmMilestones.length} ·{' '}
                    {activeMilestone.progress}/{activeMilestone.target}{' '}
                    {activeMilestone.definition.unitLabel}
                  </span>
                  <span className="font-mono font-bold text-[#8A5600] tabular-nums">
                    +{activeMilestone.definition.rewardGold} Altın · +
                    {activeMilestone.definition.rewardXp} XP
                  </span>
                </div>
                <h3 className="font-display text-base font-bold text-[#1B2A1E]">
                  {activeMilestone.definition.title}
                </h3>
                <p className="text-xs text-[#5A6B5C]">{activeMilestone.definition.description}</p>
                <div className="h-2 w-full rounded-full bg-[#E5ECD9] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ${
                      activeMilestone.completed ? 'bg-[#1F7A4C]' : 'bg-[#D97706]'
                    }`}
                    style={{ width: `${activeMilestone.percent}%` }}
                  />
                </div>
              </div>

              <div className="shrink-0">
                {activeMilestone.completed ? (
                  <button
                    type="button"
                    onClick={() => claimFarmMilestone(activeMilestone.definition.id)}
                    className="game-btn-green min-h-[42px] w-full sm:w-auto px-4 py-2 rounded-xl text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <CoinMedallion className="w-3.5 h-3.5 shrink-0" />
                    <span>Ödülü Al (+{activeMilestone.definition.rewardGold} Altın)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab(activeMilestone.definition.targetTab)}
                    className="min-h-[40px] w-full sm:w-auto px-3.5 py-2 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#1B2A1E] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <span>{activeMilestone.definition.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#1F7A4C]" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {farmMilestones.map((item) => {
              const { definition } = item;
              const isReady = item.unlocked && item.completed && !item.claimed;

              return (
                <div
                  key={definition.id}
                  className={`rounded-2xl border p-3 flex items-center justify-between gap-3 ${
                    item.claimed
                      ? 'bg-[#F8FCF9] border-[#B8DFC6] opacity-85'
                      : isReady
                        ? 'bg-[#FEF9E3] border-[#EED083]'
                        : item.unlocked
                          ? 'bg-white border-[#9FD3B1]'
                          : 'bg-[#F5F8F0] border-[#DCE4D5] opacity-75'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
                      <span className="font-bold text-[#5A6B5C]">
                        {String(definition.order).padStart(2, '0')}
                      </span>
                      <span className="text-[#8A5600] font-semibold">
                        +{definition.rewardGold} Altın · +{definition.rewardXp} XP
                      </span>
                    </div>
                    <p className="text-xs font-bold text-[#1B2A1E] truncate">
                      {definition.title}
                    </p>
                    <p className="text-[11px] text-[#5A6B5C] truncate">
                      {item.unlocked
                        ? `${item.progress}/${item.target} ${definition.unitLabel}`
                        : definition.description}
                    </p>
                  </div>

                  <div className="shrink-0">
                    {item.claimed ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1F7A4C]">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Alındı</span>
                      </span>
                    ) : isReady ? (
                      <button
                        type="button"
                        onClick={() => claimFarmMilestone(definition.id)}
                        className="min-h-[34px] px-3 py-1 rounded-xl bg-[#1F7A4C] hover:bg-[#19633D] text-white text-[11px] font-semibold whitespace-nowrap"
                      >
                        Ödülü Al
                      </button>
                    ) : item.unlocked ? (
                      <span className="text-[11px] font-semibold text-[#8A5600] bg-[#FEF3C7] border border-[#EED083] px-2 py-0.5 rounded-lg">
                        Aktif
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#5A6B5C]">
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        <span>Kilitli</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : (
        <section className="rounded-2xl border border-[#D7E0CB] bg-[#FAFDF9] px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#5A6B5C]">
          <span>
            10 aşamalı kalıcı <strong className="text-[#1B2A1E]">Çiftlik Hedefleri</strong> yolu,
            Ana Sayfa&apos;daki Başlangıç Rehberi tamamlandığında otomatik açılır.
          </span>
        </section>
      )}

      {/* Daily Quests Summary Header */}
      <section className="game-panel rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#E1F2E7] border border-[#B8DFC6] text-[#1F7A4C] flex items-center justify-center shrink-0">
              <ClipboardList className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#1B2A1E]">
                Günlük Çiftlik Görevleri
              </h1>
              <p className="mt-0.5 text-sm text-[#5A6B5C]">
                Günlük çiftlik işlerini tamamlayarak ekstra altın ve deneyim puanı (XP) kazan.
                Tamamlanmayan görevlerde ceza uygulanmaz.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0 bg-[#F5F8F0] border border-[#D7E0CB] rounded-2xl px-3.5 py-2.5">
            <div>
              <p className="text-[11px] font-semibold text-[#5A6B5C]">Tamamlanan</p>
              <p className="font-mono text-base sm:text-lg font-bold text-[#1F7A4C] tabular-nums">
                {completedCount}/{totalCount}
              </p>
            </div>
            <div className="border-l border-[#D7E0CB] pl-2.5 sm:pl-3">
              <p className="text-[11px] font-semibold text-[#5A6B5C]">Çiftçi Seviyesi</p>
              <p className="font-mono text-base sm:text-lg font-bold text-[#8A5600] tabular-nums">
                Sv.{farmerProgress.level}
              </p>
            </div>
            <div className="border-l border-[#D7E0CB] pl-2.5 sm:pl-3">
              <p className="text-[11px] font-semibold text-[#5A6B5C] inline-flex items-center gap-1">
                <Clock className="w-3 h-3" aria-hidden="true" />
                <span>Yenilenme</span>
              </p>
              <p className="font-mono text-xs sm:text-sm font-bold text-[#1B2A1E] tabular-nums mt-0.5">
                {resetCountdown}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#4F6151] mb-1.5">
            <span>Bugünkü İlerleme ({daily.periodKey})</span>
            <span className="font-mono text-[#1F7A4C] tabular-nums">%{overallPct}</span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#E5ECD9] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#1F7A4C] transition-[width] duration-300"
              style={{ width: `${overallPct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Daily All-Complete Bonus Banner */}
      <section
        className={`rounded-3xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
          daily.bonusClaimed
            ? 'bg-[#EEF8F1] border-[#9FD3B1] shadow-[0_4px_0_0_#CCE4D4]'
            : allCompleted
              ? 'bg-gradient-to-r from-[#FFFDF7] to-[#FEF7DF] border-[#DFAF3E] shadow-[0_4px_0_0_#E6D9B8]'
              : 'bg-[#FFFDF8] border-[#D7E0CB] shadow-[0_4px_0_0_#DCE4D2]'
        }`}
      >
        <div className="flex items-start gap-3.5">
          <div
            className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${
              allCompleted
                ? 'bg-gradient-to-b from-[#FFF6D6] to-[#FDE7A2] border-[#DFAF3E] text-[#8A5600]'
                : 'bg-[#FEF3C7] border-[#EED083] text-[#8A5600]'
            }`}
          >
            <Gift className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#1B2A1E]">
              Günlük Tamamlama Bonusu
            </h2>
            <p className="text-xs sm:text-sm text-[#5A6B5C]">
              Bugünün {totalCount} günlük görevini de tamamladığında ekstra{' '}
              <span className="font-mono font-bold text-[#8A5600]">
                +{daily.bonusRewardGold} Altın
              </span>{' '}
              ve{' '}
              <span className="font-mono font-bold text-[#1F7A4C]">
                +{daily.bonusRewardXp} XP
              </span>{' '}
              kazanırsın.
            </p>
          </div>
        </div>

        <div className="shrink-0">
          {daily.bonusClaimed ? (
            <span className="min-h-[42px] px-4 py-2 rounded-xl bg-[#E1F2E7] border border-[#9FD3B1] text-xs font-bold text-[#1F7A4C] inline-flex items-center gap-1.5 whitespace-nowrap">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Bonus Alındı</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={claimDailyBonus}
              disabled={!allCompleted}
              className="game-btn-gold min-h-[44px] w-full sm:w-auto px-5 py-2.5 rounded-xl disabled:!bg-[#CBD5C5] disabled:!bg-none disabled:!border-[#B8C4B0] disabled:text-[#5A6B5C] disabled:!shadow-none text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all"
            >
              <Gift className="w-4 h-4" aria-hidden="true" />
              <span>
                {allCompleted
                  ? `Bonusu Al (+${daily.bonusRewardGold} Altın)`
                  : `${completedCount}/${totalCount} Tamamlandı`}
              </span>
            </button>
          )}
        </div>
      </section>

      {/* Daily Quest Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[...daily.quests]
          .sort((a, b) => {
            const rankA = a.completed && !a.rewardClaimed ? 0 : !a.rewardClaimed ? 1 : 2;
            const rankB = b.completed && !b.rewardClaimed ? 0 : !b.rewardClaimed ? 1 : 2;
            return rankA - rankB;
          })
          .map((quest) => {
          const pct = Math.min(100, Math.round((quest.progress / Math.max(1, quest.target)) * 100));
          const canClaim = quest.completed && !quest.rewardClaimed;

          return (
            <article
              key={quest.templateId}
              className={`game-panel rounded-3xl overflow-hidden flex flex-col justify-between transition-colors ${
                quest.rewardClaimed
                  ? '!border-[#9FD3B1]'
                  : canClaim
                    ? '!border-[#DFAF3E]'
                    : ''
              }`}
            >
              <div className="p-5 flex items-start gap-4">
                <div
                  className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${
                    quest.completed
                      ? 'bg-[#E1F2E7] border-[#B8DFC6] text-[#1F7A4C]'
                      : 'bg-[#EAEFE3] border-[#D2DAC8] text-[#4F6151]'
                  }`}
                >
                  <QuestIcon iconKey={quest.iconKey} className="w-5 h-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#1B2A1E] leading-snug">
                      {quest.title}
                    </h3>
                    {quest.rewardClaimed ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1F7A4C] shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Alındı</span>
                      </span>
                    ) : quest.completed ? (
                      <span className="text-[11px] font-bold text-[#8A5600] bg-[#FEF3C7] border border-[#F2D58B] px-2 py-0.5 rounded-lg shrink-0">
                        Hazır
                      </span>
                    ) : (
                      <span className="text-[11px] font-semibold text-[#5A6B5C] shrink-0">
                        Aktif
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs sm:text-sm text-[#5A6B5C] leading-relaxed">
                    {quest.description}
                  </p>

                  <div className="mt-3">
                    <div className="flex items-center justify-between text-[11px] font-semibold mb-1 tabular-nums">
                      <span className={quest.completed ? 'text-[#1F7A4C]' : 'text-[#5A6B5C]'}>
                        {quest.progress.toLocaleString('tr-TR')} /{' '}
                        {quest.target.toLocaleString('tr-TR')} {quest.unitLabel}
                      </span>
                      <span className={quest.completed ? 'text-[#1F7A4C]' : 'text-[#5A6B5C]'}>
                        %{pct}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#E5ECD9] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-[width] duration-300 ${
                          quest.completed ? 'bg-[#1F7A4C]' : 'bg-[#D97706]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3 border-t border-[#DECFA9] bg-[#FAFBF7] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-mono font-bold tabular-nums">
                  <span className="inline-flex items-center gap-1 text-[#8A5600]">
                    <CoinMedallion className="w-3.5 h-3.5 shrink-0" />
                    +{quest.rewardGold} Altın
                  </span>
                  <span className="text-[#5A6B5C]">·</span>
                  <span className="text-[#1F7A4C]">+{quest.rewardXp} XP</span>
                </div>

                {quest.rewardClaimed ? (
                  <span className="text-xs font-semibold text-[#4C6651]">Ödül Alındı</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => claimQuestReward(quest.templateId)}
                    disabled={!canClaim}
                    className="game-btn-green min-h-[38px] px-4 py-1.5 rounded-xl disabled:!bg-[#CBD5C5] disabled:!bg-none disabled:!border-[#B8C4B0] disabled:text-[#5A6B5C] disabled:!shadow-none text-white text-xs font-semibold whitespace-nowrap transition-all"
                  >
                    {canClaim ? 'Ödülü Al' : 'Devam Ediyor'}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Optional Rewarded Ad Support */}
      <FreeGoldAdCard />

      {/* Modular Weekly Compatibility Footnote */}
      <section className="rounded-2xl border border-[#D7E0CB] bg-[#F5F8F0] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6B5C]">
        <span>
          Görevler yerel saatle <strong className="text-[#1B2A1E]">00:00</strong>&apos;da otomatik
          yenilenir. İlerlemelerin çiftlik kayıtlarınla birlikte güvenle saklanır.
        </span>
        <span className="font-mono text-[11px] font-semibold text-[#4C6651]">
          Bugüne kadar tamamlanan: {questsState.totalQuestsCompleted.toLocaleString('tr-TR')} görev
        </span>
      </section>
    </div>
  );
};
