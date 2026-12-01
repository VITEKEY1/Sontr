import {
  AnimalId,
  DeliProductId,
  EconomyActionResult,
  FarmGameState,
  FarmMilestoneDefinition,
  FarmMilestoneId,
  FarmMilestonesState,
  FarmMilestoneViewModel,
  HousingType,
  TabId,
  UpgradeId,
} from '../types/game';
import { ANIMAL_CATALOG } from './config';
import { recordGoldTransaction } from './economyStats';
import { grantFarmerXp } from './farmerProfile';
import { STARTER_STEPS } from './starter';

export const FARM_MILESTONES: FarmMilestoneDefinition[] = [
  {
    id: 'milestone_coop_6',
    order: 1,
    title: 'Kümesi Genişlet',
    description: 'Kümes bölümünde toplam en az 6 tavuğa ulaş.',
    target: 6,
    unitLabel: 'Kümes Hayvanı',
    rewardGold: 60,
    rewardXp: 25,
    actionLabel: 'Hayvan Pazarı',
    targetTab: TabId.MARKET,
  },
  {
    id: 'milestone_storage_lv2',
    order: 2,
    title: 'Depo Altyapısı',
    description: 'Yem Ambarı veya Üretim Ambarını Sv.2 seviyesine yükselt.',
    target: 2,
    unitLabel: 'Depo Seviyesi',
    rewardGold: 75,
    rewardXp: 30,
    actionLabel: 'Depo Geliştirme',
    targetTab: TabId.UPGRADES,
  },
  {
    id: 'milestone_deli_5',
    order: 3,
    title: 'İlk Şarküteri Serisi',
    description: 'Şarküteri tezgahında toplam 5 adet ürün hazırla.',
    target: 5,
    unitLabel: 'Şarküteri Ürünü',
    rewardGold: 85,
    rewardXp: 35,
    actionLabel: 'Şarküteri',
    targetTab: TabId.DELI,
  },
  {
    id: 'milestone_species_2',
    order: 4,
    title: 'Çeşitli Çiftlik',
    description: 'Çiftliğinde en az 2 farklı hayvan türü bulundur.',
    target: 2,
    unitLabel: 'Hayvan Türü',
    rewardGold: 95,
    rewardXp: 40,
    actionLabel: 'Hayvan Pazarı',
    targetTab: TabId.MARKET,
  },
  {
    id: 'milestone_nursery_unlock',
    order: 5,
    title: 'Yavru Alanını Aç',
    description: 'Depo Geliştirme ekranından Yetiştiricilik Alanını Sv.1 olarak aç.',
    target: 1,
    unitLabel: 'Yavru Alanı Sv.',
    rewardGold: 110,
    rewardXp: 45,
    actionLabel: 'Depo Geliştirme',
    targetTab: TabId.UPGRADES,
  },
  {
    id: 'milestone_fold_1',
    order: 6,
    title: 'Ağıla İlk Adım',
    description: 'Ağıl bölümüne en az 1 koyun veya keçi ekle.',
    target: 1,
    unitLabel: 'Ağıl Hayvanı',
    rewardGold: 140,
    rewardXp: 55,
    actionLabel: 'Hayvan Pazarı',
    targetTab: TabId.MARKET,
  },
  {
    id: 'milestone_breeding_1',
    order: 7,
    title: 'İlk Yetiştiricilik',
    description: 'Yetişkin hayvanlardan en az 1 yavru büyütme başlat.',
    target: 1,
    unitLabel: 'Yetiştirme',
    rewardGold: 150,
    rewardXp: 60,
    actionLabel: 'Yetiştiricilik',
    targetTab: TabId.HOUSING,
  },
  {
    id: 'milestone_deli_15',
    order: 8,
    title: 'Usta Şarküteri',
    description: 'Şarküteride toplam 15 adet ürün üretimine ulaş.',
    target: 15,
    unitLabel: 'Şarküteri Ürünü',
    rewardGold: 160,
    rewardXp: 65,
    actionLabel: 'Şarküteri',
    targetTab: TabId.DELI,
  },
  {
    id: 'milestone_expand_2',
    order: 9,
    title: 'Kuzey Merası',
    description: 'Çiftlik arazisini genişleterek Arazi Seviye 2’ye çık.',
    target: 2,
    unitLabel: 'Arazi Seviyesi',
    rewardGold: 220,
    rewardXp: 90,
    actionLabel: 'Arazi Genişlet',
    targetTab: TabId.UPGRADES,
  },
  {
    id: 'milestone_apiary_or_barn_1',
    order: 10,
    title: 'Arılık veya Ahır',
    description: 'Çiftliğine en az 1 arılık (bal arısı) veya 1 ahır (büyükbaş) hayvanı ekle.',
    target: 1,
    unitLabel: 'Arılık/Ahır Hayvanı',
    rewardGold: 280,
    rewardXp: 110,
    actionLabel: 'Hayvan Pazarı',
    targetTab: TabId.MARKET,
  },
];

export const FARM_MILESTONE_IDS = new Set<FarmMilestoneId>(
  FARM_MILESTONES.map((item) => item.id),
);

export function createInitialMilestonesState(): FarmMilestonesState {
  return {
    claimedIds: [],
  };
}

export function isStarterGuideCompletedOrClosed(state: FarmGameState): boolean {
  if (!state.starter?.enabled || state.starter.dismissed) {
    return true;
  }
  return (state.starter.claimedStepIds?.length ?? 0) >= STARTER_STEPS.length;
}

function countAnimalsInHousing(state: FarmGameState, housingType: HousingType): number {
  let total = 0;
  for (const id of Object.values(AnimalId)) {
    if (ANIMAL_CATALOG[id].housingId === housingType) {
      total += state.animals[id] || 0;
    }
  }
  return total;
}

function getActiveSpeciesCount(state: FarmGameState): number {
  let count = 0;
  for (const id of Object.values(AnimalId)) {
    if ((state.animals[id] || 0) > 0) {
      count += 1;
    }
  }
  return Math.max(count, state.achievementStats?.peakSpeciesCount ?? 0);
}

function getTotalDeliHeld(state: FarmGameState): number {
  let total = 0;
  for (const id of Object.values(DeliProductId)) {
    total += (state.deliStock[id] || 0) + (state.qualityDeliStock[id] || 0);
  }
  return total;
}

export function computeMilestoneProgress(
  state: FarmGameState,
  milestoneId: FarmMilestoneId,
): number {
  switch (milestoneId) {
    case 'milestone_coop_6':
      return countAnimalsInHousing(state, HousingType.COOP);
    case 'milestone_storage_lv2':
      return Math.max(
        state.upgrades[UpgradeId.FEED_STORAGE] || 1,
        state.upgrades[UpgradeId.WAREHOUSE_STORAGE] || 1,
      );
    case 'milestone_deli_5':
      return Math.max(state.achievementStats?.totalDeliCrafted ?? 0, getTotalDeliHeld(state));
    case 'milestone_species_2':
      return getActiveSpeciesCount(state);
    case 'milestone_nursery_unlock':
      return state.upgrades[UpgradeId.NURSERY_CAPACITY] || 0;
    case 'milestone_fold_1':
      return countAnimalsInHousing(state, HousingType.FOLD);
    case 'milestone_breeding_1':
      return Math.max(
        state.offspring.length > 0 ? 1 : 0,
        state.achievementStats?.totalBred ?? 0,
      );
    case 'milestone_deli_15':
      return Math.max(state.achievementStats?.totalDeliCrafted ?? 0, getTotalDeliHeld(state));
    case 'milestone_expand_2':
      return state.farmExpansionLevel || 1;
    case 'milestone_apiary_or_barn_1':
      return (
        countAnimalsInHousing(state, HousingType.APIARY) +
        countAnimalsInHousing(state, HousingType.BARN)
      );
    default:
      return 0;
  }
}

export function getFarmMilestoneViewModels(state: FarmGameState): FarmMilestoneViewModel[] {
  const claimedSet = new Set<FarmMilestoneId>(state.milestones?.claimedIds ?? []);

  return FARM_MILESTONES.map((definition, index) => {
    const claimed = claimedSet.has(definition.id);
    const unlocked = index === 0 || claimedSet.has(FARM_MILESTONES[index - 1].id);
    const rawProgress = computeMilestoneProgress(state, definition.id);
    const completed = claimed || rawProgress >= definition.target;
    const progress = completed
      ? definition.target
      : Math.min(definition.target, Math.max(0, rawProgress));
    const percent = Math.min(100, Math.round((progress / Math.max(1, definition.target)) * 100));

    return {
      definition,
      progress,
      target: definition.target,
      percent,
      unlocked,
      completed,
      claimed,
    };
  });
}

export function getClaimableMilestoneCount(state: FarmGameState): number {
  if (!isStarterGuideCompletedOrClosed(state)) {
    return 0;
  }
  const active = getFarmMilestoneViewModels(state).find((m) => m.unlocked && !m.claimed);
  return active && active.completed ? 1 : 0;
}

export function claimFarmMilestone(
  state: FarmGameState,
  milestoneId: FarmMilestoneId,
  now: number = Date.now(),
): EconomyActionResult {
  const defIndex = FARM_MILESTONES.findIndex((m) => m.id === milestoneId);
  if (defIndex === -1) {
    return { state, ok: false, message: 'Çiftlik hedefi bulunamadı.' };
  }

  const def = FARM_MILESTONES[defIndex];
  const claimedIds = state.milestones?.claimedIds ?? [];
  if (claimedIds.includes(milestoneId)) {
    return { state, ok: false, message: 'Bu çiftlik hedefinin ödülü zaten alındı.' };
  }

  if (defIndex > 0) {
    const prevId = FARM_MILESTONES[defIndex - 1].id;
    if (!claimedIds.includes(prevId)) {
      return {
        state,
        ok: false,
        message: 'Önce bir önceki çiftlik hedefinin ödülünü almalısın.',
      };
    }
  }

  const progress = computeMilestoneProgress(state, milestoneId);
  if (progress < def.target) {
    return { state, ok: false, message: 'Bu çiftlik hedefi henüz tamamlanmadı.' };
  }

  const nextGold = state.gold + def.rewardGold;
  let nextState: FarmGameState = {
    ...state,
    gold: nextGold,
    achievementStats: state.achievementStats
      ? {
          ...state.achievementStats,
          peakGold: Math.max(state.achievementStats.peakGold, nextGold),
        }
      : undefined,
    milestones: {
      claimedIds: [...claimedIds, milestoneId],
    },
  };

  nextState = recordGoldTransaction(nextState, {
    txId: `milestone:${milestoneId}`,
    amount: def.rewardGold,
    category: 'quest_achievement_rewards',
    timestamp: now,
  });

  nextState = grantFarmerXp(nextState, {
    txId: `milestone-xp:${milestoneId}`,
    actionType: 'farm_milestone',
    count: def.rewardXp,
    timestamp: now,
  }).state;

  return {
    state: nextState,
    ok: true,
    message: `"${def.title}" tamamlandı (+${def.rewardGold} Altın, +${def.rewardXp} XP)!`,
  };
}
