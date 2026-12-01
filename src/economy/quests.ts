import {
  ActiveQuestItem,
  EconomyActionResult,
  FarmGameState,
  FarmQuestsState,
  QuestActionType,
  QuestCadence,
  QuestPeriodState,
  QuestTemplate,
} from '../types/game';
import { getLocalDateKey, recordGoldTransaction } from './economyStats';

export const DAILY_QUEST_COUNT = 4;
export const DAILY_ALL_COMPLETE_BONUS = {
  gold: 150,
  xp: 60,
} as const;

export const QUEST_TEMPLATES: QuestTemplate[] = [
  {
    id: 'daily_collect_products',
    cadence: 'daily',
    title: 'Sabah Hasadı',
    description: 'Hayvanlardan toplam 12 adet ürün topla.',
    actionType: 'collect_products',
    target: 12,
    unitLabel: 'Ürün',
    rewardGold: 60,
    rewardXp: 25,
    iconKey: 'egg',
  },
  {
    id: 'daily_sell_products',
    cadence: 'daily',
    title: 'Pazar Tezgahı',
    description: 'Ambar veya Şarküteriden toplam 10 ürün sat.',
    actionType: 'sell_products',
    target: 10,
    unitLabel: 'Ürün',
    rewardGold: 75,
    rewardXp: 30,
    iconKey: 'coins',
  },
  {
    id: 'daily_buy_feed',
    cadence: 'daily',
    title: 'Ambar Tazeleme',
    description: 'Yem Ambarı için en az 25 birim yem satın al.',
    actionType: 'buy_feed',
    target: 25,
    unitLabel: 'Birim',
    rewardGold: 50,
    rewardXp: 20,
    iconKey: 'wheat',
  },
  {
    id: 'daily_upgrade_animal',
    cadence: 'daily',
    title: 'Özenli Bakım',
    description: 'Kümes veya ahırdaki 1 hayvanın seviyesini yükselt.',
    actionType: 'upgrade_animal',
    target: 1,
    unitLabel: 'Yükseltme',
    rewardGold: 90,
    rewardXp: 35,
    iconKey: 'sparkles',
  },
  {
    id: 'daily_craft_deli',
    cadence: 'daily',
    title: 'Şarküteri Ustası',
    description: 'Şarküteri tezgahında 2 adet el yapımı ürün hazırla.',
    actionType: 'craft_deli',
    target: 2,
    unitLabel: 'Üretim',
    rewardGold: 85,
    rewardXp: 35,
    iconKey: 'store',
  },
  {
    id: 'daily_start_breeding',
    cadence: 'daily',
    title: 'Yeni Filizler',
    description: 'Yetiştiricilikte 1 yavru başlat veya büyüyen yavruyu çiftliğe kat.',
    actionType: 'start_breeding',
    target: 1,
    unitLabel: 'İşlem',
    rewardGold: 95,
    rewardXp: 40,
    iconKey: 'heart',
  },
  {
    id: 'daily_upgrade_building',
    cadence: 'daily',
    title: 'Çiftlik Yatırımı',
    description: 'Depo Geliştirme ekranından 1 tesis yükseltmesi veya arazi genişletmesi yap.',
    actionType: 'upgrade_building',
    target: 1,
    unitLabel: 'Geliştirme',
    rewardGold: 100,
    rewardXp: 40,
    iconKey: 'arrow_up',
  },
];

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const STARTER_DAY1_OVERRIDES: Partial<
  Record<QuestActionType, { target: number; description: string }>
> = {
  collect_products: {
    target: 8,
    description: 'Hayvanlardan toplam 8 adet ürün topla.',
  },
  sell_products: {
    target: 6,
    description: 'Ambar veya Şarküteriden toplam 6 ürün (veya eşdeğeri) sat.',
  },
  buy_feed: {
    target: 15,
    description: 'Yem Ambarı için en az 15 birim yem satın al.',
  },
  craft_deli: {
    target: 1,
    description: 'Şarküteri tezgahında 1 adet el yapımı ürün hazırla.',
  },
};

const STARTER_FRIENDLY_ACTIONS = new Set<QuestActionType>([
  'collect_products',
  'sell_products',
  'buy_feed',
  'upgrade_animal',
  'craft_deli',
]);

export function selectTemplatesForPeriod(
  periodKey: string,
  cadence: QuestCadence = 'daily',
  count: number = DAILY_QUEST_COUNT,
  starterFriendly: boolean = false,
): QuestTemplate[] {
  const basePool = QUEST_TEMPLATES.filter((q) => q.cadence === cadence);
  const pool = starterFriendly
    ? basePool.filter((q) => STARTER_FRIENDLY_ACTIONS.has(q.actionType))
    : basePool;
  if (pool.length <= count) {
    return pool;
  }

  // Deterministic shuffle per periodKey so all users/reloads on same day see the same set
  const scored = pool.map((template) => ({
    template,
    score: hashString(`${periodKey}:${cadence}:${template.id}`),
  }));
  scored.sort((a, b) => a.score - b.score);
  return scored.slice(0, count).map((s) => s.template);
}

function toActiveQuestItem(
  template: QuestTemplate,
  starterFriendly: boolean = false,
): ActiveQuestItem {
  const override = starterFriendly ? STARTER_DAY1_OVERRIDES[template.actionType] : undefined;
  return {
    templateId: template.id,
    cadence: template.cadence,
    title: template.title,
    description: override ? override.description : template.description,
    actionType: template.actionType,
    progress: 0,
    target: override ? override.target : template.target,
    unitLabel: template.unitLabel,
    rewardGold: template.rewardGold,
    rewardXp: template.rewardXp,
    completed: false,
    rewardClaimed: false,
    iconKey: template.iconKey,
  };
}

export function createQuestPeriodState(
  periodKey: string,
  cadence: QuestCadence = 'daily',
  starterFriendly: boolean = false,
): QuestPeriodState {
  const templates = selectTemplatesForPeriod(periodKey, cadence, DAILY_QUEST_COUNT, starterFriendly);
  return {
    periodKey,
    quests: templates.map((tpl) => toActiveQuestItem(tpl, starterFriendly)),
    bonusClaimed: false,
    bonusRewardGold: DAILY_ALL_COMPLETE_BONUS.gold,
    bonusRewardXp: DAILY_ALL_COMPLETE_BONUS.xp,
  };
}

export function createInitialQuestsState(
  now: number = Date.now(),
  starterFriendly: boolean = true,
): FarmQuestsState {
  const todayKey = getLocalDateKey(now);
  return {
    daily: createQuestPeriodState(todayKey, 'daily', starterFriendly),
    totalQuestsCompleted: 0,
    totalDailyBonusesClaimed: 0,
    xp: 0,
  };
}

export function syncQuestsPeriod(
  state: FarmGameState,
  now: number = Date.now(),
): FarmGameState {
  const todayKey = getLocalDateKey(now);
  const existing = state.quests;

  if (existing && existing.daily && existing.daily.periodKey === todayKey && existing.daily.quests.length > 0) {
    return state;
  }

  const nextQuests: FarmQuestsState = {
    daily: createQuestPeriodState(todayKey, 'daily'),
    weekly: existing?.weekly,
    totalQuestsCompleted: existing?.totalQuestsCompleted ?? 0,
    totalDailyBonusesClaimed: existing?.totalDailyBonusesClaimed ?? 0,
    xp: existing?.xp ?? 0,
  };

  return {
    ...state,
    quests: nextQuests,
  };
}

export type QuestActionDeltas = Partial<Record<QuestActionType, number>>;

export function advanceQuestsProgress(
  state: FarmGameState,
  deltas: QuestActionDeltas,
  now: number = Date.now(),
): { state: FarmGameState; newlyCompleted: ActiveQuestItem[] } {
  const syncedState = syncQuestsPeriod(state, now);
  const questsState = syncedState.quests!;
  const newlyCompleted: ActiveQuestItem[] = [];
  let changed = syncedState !== state;

  const nextDailyQuests = questsState.daily.quests.map((quest) => {
    const delta = Math.max(0, Math.floor(deltas[quest.actionType] || 0));
    if (delta <= 0 || quest.completed) {
      return quest;
    }

    const nextProgress = Math.min(quest.target, quest.progress + delta);
    const nextCompleted = nextProgress >= quest.target;
    if (nextProgress === quest.progress && nextCompleted === quest.completed) {
      return quest;
    }

    changed = true;
    const updated: ActiveQuestItem = {
      ...quest,
      progress: nextProgress,
      completed: nextCompleted,
    };
    if (nextCompleted && !quest.completed) {
      newlyCompleted.push(updated);
    }
    return updated;
  });

  if (!changed) {
    return { state, newlyCompleted: [] };
  }

  return {
    state: {
      ...syncedState,
      quests: {
        ...questsState,
        daily: {
          ...questsState.daily,
          quests: nextDailyQuests,
        },
      },
    },
    newlyCompleted,
  };
}

export function claimQuestReward(
  state: FarmGameState,
  templateId: string,
  now: number = Date.now(),
): EconomyActionResult {
  const synced = syncQuestsPeriod(state, now);
  const questsState = synced.quests!;
  const idx = questsState.daily.quests.findIndex((q) => q.templateId === templateId);

  if (idx === -1) {
    return { state: synced, ok: false, message: 'Görev bulunamadı veya süresi yenilendi.' };
  }

  const targetQuest = questsState.daily.quests[idx];
  if (!targetQuest.completed) {
    return { state: synced, ok: false, message: 'Bu görev henüz tamamlanmadı.' };
  }
  if (targetQuest.rewardClaimed) {
    return { state: synced, ok: false, message: 'Bu görevin ödülü zaten alındı.' };
  }

  const nextQuestsList = [...questsState.daily.quests];
  nextQuestsList[idx] = { ...targetQuest, rewardClaimed: true };

  const nextGold = synced.gold + targetQuest.rewardGold;
  const nextStateBase: FarmGameState = {
    ...synced,
    gold: nextGold,
    achievementStats: synced.achievementStats
      ? {
          ...synced.achievementStats,
          peakGold: Math.max(synced.achievementStats.peakGold, nextGold),
        }
      : undefined,
    quests: {
      ...questsState,
      totalQuestsCompleted: questsState.totalQuestsCompleted + 1,
      xp: questsState.xp + targetQuest.rewardXp,
      daily: {
        ...questsState.daily,
        quests: nextQuestsList,
      },
    },
  };

  const withLedger = recordGoldTransaction(nextStateBase, {
    txId: `quest:${questsState.daily.periodKey}:${targetQuest.templateId}`,
    amount: targetQuest.rewardGold,
    category: 'quest_achievement_rewards',
    timestamp: now,
  });

  return {
    state: withLedger,
    ok: true,
    message: `"${targetQuest.title}" ödülü alındı (+${targetQuest.rewardGold} Altın, +${targetQuest.rewardXp} XP)!`,
  };
}

export function claimDailyBonus(
  state: FarmGameState,
  now: number = Date.now(),
): EconomyActionResult {
  const synced = syncQuestsPeriod(state, now);
  const questsState = synced.quests!;
  const allCompleted =
    questsState.daily.quests.length > 0 &&
    questsState.daily.quests.every((q) => q.completed);

  if (!allCompleted) {
    return {
      state: synced,
      ok: false,
      message: 'Günlük bonus için tüm günlük görevleri tamamlamalısın.',
    };
  }

  if (questsState.daily.bonusClaimed) {
    return {
      state: synced,
      ok: false,
      message: 'Bugünün tamamlama bonusu zaten alındı.',
    };
  }

  const bonusGold = questsState.daily.bonusRewardGold;
  const bonusXp = questsState.daily.bonusRewardXp;
  const nextGold = synced.gold + bonusGold;

  const nextStateBase: FarmGameState = {
    ...synced,
    gold: nextGold,
    achievementStats: synced.achievementStats
      ? {
          ...synced.achievementStats,
          peakGold: Math.max(synced.achievementStats.peakGold, nextGold),
        }
      : undefined,
    quests: {
      ...questsState,
      totalDailyBonusesClaimed: questsState.totalDailyBonusesClaimed + 1,
      xp: questsState.xp + bonusXp,
      daily: {
        ...questsState.daily,
        bonusClaimed: true,
      },
    },
  };

  const withLedger = recordGoldTransaction(nextStateBase, {
    txId: `quest-bonus:${questsState.daily.periodKey}`,
    amount: bonusGold,
    category: 'quest_achievement_rewards',
    timestamp: now,
  });

  return {
    state: withLedger,
    ok: true,
    message: `Günlük tüm görev bonusu alındı (+${bonusGold} Altın, +${bonusXp} XP)!`,
  };
}

export function getTimeUntilMidnightText(now: number = Date.now()): string {
  const current = new Date(now);
  const nextMidnight = new Date(current);
  nextMidnight.setHours(24, 0, 0, 0);
  const diffSeconds = Math.max(0, Math.floor((nextMidnight.getTime() - now) / 1000));
  const hours = Math.floor(diffSeconds / 3600);
  const minutes = Math.floor((diffSeconds % 3600) / 60);
  return `${hours} sa ${minutes} dk`;
}

export function getClaimableQuestBadgeCount(quests?: FarmQuestsState): number {
  if (!quests?.daily) {
    return 0;
  }
  const claimableTasks = quests.daily.quests.filter((q) => q.completed && !q.rewardClaimed).length;
  const allCompleted =
    quests.daily.quests.length > 0 && quests.daily.quests.every((q) => q.completed);
  const claimableBonus = allCompleted && !quests.daily.bonusClaimed ? 1 : 0;
  return claimableTasks + claimableBonus;
}
