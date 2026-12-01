import {
  AchievementCategory,
  AchievementDefinition,
  AchievementId,
  AchievementStats,
  AchievementUnlockRecord,
  AchievementViewModel,
  AnimalId,
  FarmGameState,
  TransactionType,
  UpgradeId,
} from '../types/game';
import { recordGoldTransaction } from './economyStats';

export const ACHIEVEMENT_CATEGORY_LABELS: Record<AchievementCategory, string> = {
  economy: 'Ekonomi',
  animals: 'Hayvanlar',
  production: 'Üretim',
  expansion: 'Çiftlik Gelişimi',
};

export const ACHIEVEMENT_LIST: AchievementDefinition[] = [
  {
    id: 'first_1000_gold',
    category: 'economy',
    title: 'İlk Birikim',
    description: 'Kasanda aynı anda 1.000 oyun altını biriktir.',
    target: 1000,
    unitLabel: 'Altın',
    rewardGold: 100,
    iconKey: 'coins',
    showProgressBar: true,
  },
  {
    id: 'wealth_10000',
    category: 'economy',
    title: 'Çiftlik Serveti',
    description: 'Toplam 10.000 oyun altını kazanca veya birikime ulaş.',
    target: 10000,
    unitLabel: 'Altın',
    rewardGold: 350,
    iconKey: 'crown',
    showProgressBar: true,
  },
  {
    id: 'sales_500_products',
    category: 'economy',
    title: 'Pazar Ustası',
    description: 'Üretim Ambarı veya Şarküteriden toplam 500 ürün sat.',
    target: 500,
    unitLabel: 'Ürün',
    rewardGold: 200,
    iconKey: 'shopping_bag',
    showProgressBar: true,
  },
  {
    id: 'ten_animals',
    category: 'animals',
    title: 'Kalabalık Avlu',
    description: 'Çiftliğinde aynı anda 10 hayvana ulaş.',
    target: 10,
    unitLabel: 'Hayvan',
    rewardGold: 150,
    iconKey: 'warehouse',
    showProgressBar: true,
  },
  {
    id: 'first_breeding',
    category: 'animals',
    title: 'Yeni Nesil',
    description: 'Yetiştiricilik alanında ilk kez hayvan yetiştir.',
    target: 1,
    unitLabel: 'Yetiştirme',
    rewardGold: 120,
    iconKey: 'heart',
    showProgressBar: false,
  },
  {
    id: 'species_diversity',
    category: 'animals',
    title: 'Bereketli Sürü',
    description: 'Çiftliğinde aynı anda 4 farklı hayvan türü bulundur.',
    target: 4,
    unitLabel: 'Tür',
    rewardGold: 250,
    iconKey: 'sparkles',
    showProgressBar: true,
  },
  {
    id: 'produce_100',
    category: 'production',
    title: 'İlk Hasat',
    description: 'Hayvanlardan toplam 100 ürün topla.',
    target: 100,
    unitLabel: 'Ürün',
    rewardGold: 80,
    iconKey: 'egg',
    showProgressBar: true,
  },
  {
    id: 'produce_1000',
    category: 'production',
    title: 'Bereket Ambarı',
    description: 'Hayvanlardan toplam 1.000 ürün elde et.',
    target: 1000,
    unitLabel: 'Ürün',
    rewardGold: 300,
    iconKey: 'package',
    showProgressBar: true,
  },
  {
    id: 'first_deli',
    category: 'production',
    title: 'Usta Şarküteri',
    description: 'Şarküteri tezgahında ilk el yapımı ürününü üret.',
    target: 1,
    unitLabel: 'Üretim',
    rewardGold: 100,
    iconKey: 'store',
    showProgressBar: false,
  },
  {
    id: 'first_land_expansion',
    category: 'expansion',
    title: 'Yeni Ufuklar',
    description: 'İlk arazi genişletmesini gerçekleştir.',
    target: 1,
    unitLabel: 'Genişletme',
    rewardGold: 200,
    iconKey: 'map_pin',
    showProgressBar: false,
  },
  {
    id: 'facility_upgrade_3',
    category: 'expansion',
    title: 'Sağlam Altyapı',
    description: 'Herhangi bir barınak veya ambarı Seviye 3’e yükselt.',
    target: 3,
    unitLabel: 'Seviye',
    rewardGold: 150,
    iconKey: 'arrow_up',
    showProgressBar: true,
  },
  {
    id: 'nursery_unlock',
    category: 'expansion',
    title: 'Büyütme Alanı',
    description: 'Depo Geliştirme ekranından Yetiştiricilik Alanını aç.',
    target: 1,
    unitLabel: 'Aşama',
    rewardGold: 120,
    iconKey: 'sprout',
    showProgressBar: false,
  },
  {
    id: 'daily_quest_3',
    category: 'production',
    title: 'Çalışkan Çiftçi',
    description: 'Toplam 3 günlük görev tamamlayıp ödülünü al.',
    target: 3,
    unitLabel: 'Görev',
    rewardGold: 120,
    iconKey: 'sparkles',
    showProgressBar: true,
  },
  {
    id: 'daily_bonus_1',
    category: 'economy',
    title: 'Günün Yıldızı',
    description: 'Bir günün tüm günlük görevlerini tamamlayıp bonus ödülünü al.',
    target: 1,
    unitLabel: 'Bonus',
    rewardGold: 200,
    iconKey: 'crown',
    showProgressBar: false,
  },
];

export function createInitialAchievementStats(startingGold: number = 0): AchievementStats {
  return {
    peakGold: Math.max(0, Math.floor(startingGold)),
    peakAnimals: 0,
    peakSpeciesCount: 0,
    totalDeliCrafted: 0,
    totalBred: 0,
  };
}

function getCurrentAnimalMetrics(state: FarmGameState): {
  totalAnimals: number;
  speciesCount: number;
} {
  let totalAnimals = 0;
  let speciesCount = 0;
  for (const id of Object.values(AnimalId)) {
    const count = Math.max(0, Math.floor(state.animals?.[id] || 0));
    if (count > 0) {
      totalAnimals += count;
      speciesCount += 1;
    }
  }
  return { totalAnimals, speciesCount };
}

function hasObservableDeliCraft(state: FarmGameState): boolean {
  if ((state.achievementStats?.totalDeliCrafted || 0) > 0) {
    return true;
  }
  const hasStock =
    Object.values(state.deliStock || {}).some((v) => (v || 0) > 0) ||
    Object.values(state.qualityDeliStock || {}).some((v) => (v || 0) > 0);
  if (hasStock) {
    return true;
  }
  return (state.history || []).some(
    (item) =>
      item.type === TransactionType.CRAFT_DELI || item.type === TransactionType.SELL_DELI,
  );
}

function hasObservableBreeding(state: FarmGameState): boolean {
  if ((state.achievementStats?.totalBred || 0) > 0) {
    return true;
  }
  if ((state.offspring || []).length > 0) {
    return true;
  }
  return (state.history || []).some(
    (item) =>
      item.type === TransactionType.BREED_ANIMAL || item.type === TransactionType.COLLECT_OFFSPRING,
  );
}

function getMaxFacilityUpgradeLevel(state: FarmGameState): number {
  const facilityIds: UpgradeId[] = [
    UpgradeId.COOP_CAPACITY,
    UpgradeId.FOLD_CAPACITY,
    UpgradeId.APIARY_CAPACITY,
    UpgradeId.BARN_CAPACITY,
    UpgradeId.FEED_STORAGE,
    UpgradeId.WAREHOUSE_STORAGE,
  ];
  let maxLevel = 1;
  for (const id of facilityIds) {
    const lvl = Math.max(1, Math.floor(state.upgrades?.[id] || 1));
    if (lvl > maxLevel) {
      maxLevel = lvl;
    }
  }
  return maxLevel;
}

export function getAchievementRawProgress(
  state: FarmGameState,
  achievementId: AchievementId,
): number {
  const { totalAnimals, speciesCount } = getCurrentAnimalMetrics(state);
  const adGoldEarned = Math.max(0, Math.floor(state.adRewards?.totalGoldEarned || 0));
  const nonAdGold = Math.max(0, Math.floor(state.gold || 0) - adGoldEarned);
  const peakGold = Math.max(nonAdGold, state.achievementStats?.peakGold || 0);
  const peakAnimals = Math.max(totalAnimals, state.achievementStats?.peakAnimals || 0);
  const peakSpeciesCount = Math.max(speciesCount, state.achievementStats?.peakSpeciesCount || 0);

  switch (achievementId) {
    case 'first_1000_gold':
      return peakGold;
    case 'wealth_10000':
      return Math.max(state.totalGoldEarned || 0, peakGold);
    case 'sales_500_products':
      return Math.max(0, Math.floor(state.totalProductsSold || 0));
    case 'ten_animals':
      return peakAnimals;
    case 'first_breeding':
      return hasObservableBreeding(state) ? 1 : 0;
    case 'species_diversity':
      return peakSpeciesCount;
    case 'produce_100':
    case 'produce_1000':
      return Math.max(0, Math.floor(state.totalProductsProduced || 0));
    case 'first_deli':
      return hasObservableDeliCraft(state) ? 1 : 0;
    case 'first_land_expansion':
      return (state.farmExpansionLevel || 1) >= 2 ? 1 : 0;
    case 'facility_upgrade_3':
      return getMaxFacilityUpgradeLevel(state);
    case 'nursery_unlock':
      return (state.upgrades?.[UpgradeId.NURSERY_CAPACITY] || 0) >= 1 ? 1 : 0;
    case 'daily_quest_3':
      return Math.max(0, Math.floor(state.quests?.totalQuestsCompleted || 0));
    case 'daily_bonus_1':
      return Math.max(0, Math.floor(state.quests?.totalDailyBonusesClaimed || 0));
    default:
      return 0;
  }
}

export function getAchievementViewModels(state: FarmGameState): AchievementViewModel[] {
  const unlockedMap = state.achievements || {};
  return ACHIEVEMENT_LIST.map((definition) => {
    const record = unlockedMap[definition.id];
    const unlocked = Boolean(record);
    const rawProgress = getAchievementRawProgress(state, definition.id);
    const progress = unlocked
      ? definition.target
      : Math.min(definition.target, Math.max(0, Math.floor(rawProgress)));
    const percent = Math.min(100, Math.round((progress / Math.max(1, definition.target)) * 100));

    return {
      definition,
      progress,
      target: definition.target,
      percent,
      unlocked,
      unlockedAt: record ? record.unlockedAt : null,
    };
  });
}

export interface AchievementActionDeltas {
  deliCrafted?: number;
  breedingStarted?: number;
}

export function evaluateAchievements(
  state: FarmGameState,
  now: number = Date.now(),
  actionDeltas?: AchievementActionDeltas,
): { state: FarmGameState; newlyUnlocked: AchievementDefinition[] } {
  const safeNow = Math.max(state.lastTickAt || 0, now);
  const prevStats = state.achievementStats;
  const { totalAnimals, speciesCount } = getCurrentAnimalMetrics(state);

  const adGoldEarned = Math.max(0, Math.floor(state.adRewards?.totalGoldEarned || 0));
  const nonAdGold = Math.max(0, Math.floor(state.gold || 0) - adGoldEarned);

  const nextStats: AchievementStats = {
    peakGold: Math.max(nonAdGold, prevStats?.peakGold || 0),
    peakAnimals: Math.max(totalAnimals, prevStats?.peakAnimals || 0),
    peakSpeciesCount: Math.max(speciesCount, prevStats?.peakSpeciesCount || 0),
    totalDeliCrafted:
      (prevStats?.totalDeliCrafted || 0) + Math.max(0, Math.floor(actionDeltas?.deliCrafted || 0)),
    totalBred:
      (prevStats?.totalBred || 0) + Math.max(0, Math.floor(actionDeltas?.breedingStarted || 0)),
  };

  const prevAchievements: Partial<Record<AchievementId, AchievementUnlockRecord>> =
    state.achievements || {};
  const nextAchievements: Partial<Record<AchievementId, AchievementUnlockRecord>> = {
    ...prevAchievements,
  };

  let nextGold = state.gold;
  const newlyUnlocked: AchievementDefinition[] = [];

  // Re-evaluate up to 3 passes in case reward gold unlocks a gold milestone
  let workingState: FarmGameState = {
    ...state,
    achievementStats: nextStats,
    achievements: nextAchievements,
  };

  for (let pass = 0; pass < 3; pass++) {
    let unlockedInPass = false;
    for (const def of ACHIEVEMENT_LIST) {
      if (nextAchievements[def.id]) {
        continue;
      }
      const raw = getAchievementRawProgress(workingState, def.id);
      if (raw >= def.target) {
        nextAchievements[def.id] = {
          unlockedAt: safeNow,
          rewardClaimed: true,
        };
        if (def.rewardGold > 0) {
          nextGold += def.rewardGold;
          nextStats.peakGold = Math.max(nextStats.peakGold, nextGold);
          workingState = recordGoldTransaction(workingState, {
            txId: `achievement:${def.id}`,
            amount: def.rewardGold,
            category: 'quest_achievement_rewards',
            timestamp: safeNow,
          });
        }
        newlyUnlocked.push(def);
        unlockedInPass = true;
      }
    }
    workingState = {
      ...workingState,
      gold: nextGold,
      achievementStats: nextStats,
      achievements: nextAchievements,
    };
    if (!unlockedInPass) {
      break;
    }
  }

  const statsChanged =
    !prevStats ||
    prevStats.peakGold !== nextStats.peakGold ||
    prevStats.peakAnimals !== nextStats.peakAnimals ||
    prevStats.peakSpeciesCount !== nextStats.peakSpeciesCount ||
    prevStats.totalDeliCrafted !== nextStats.totalDeliCrafted ||
    prevStats.totalBred !== nextStats.totalBred ||
    !state.achievements;

  if (!statsChanged && newlyUnlocked.length === 0) {
    return { state, newlyUnlocked: [] };
  }

  return {
    state: workingState,
    newlyUnlocked,
  };
}
