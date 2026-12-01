import {
  AnimalId,
  DeliProductId,
  EconomyActionResult,
  FarmGameState,
  HousingType,
  StarterProgressState,
  StarterStepDefinition,
  StarterStepId,
  StarterStepViewModel,
  TabId,
} from '../types/game';
import { ANIMAL_CATALOG, ANIMAL_LIST, STARTER_CONFIG } from './config';
import { recordGoldTransaction } from './economyStats';
import { grantFarmerXp } from './farmerProfile';

export const STARTER_STEPS: StarterStepDefinition[] = [
  {
    id: 'buy_first_chickens',
    order: 1,
    title: 'İlk Sürünü Kur',
    description: 'Hayvan Pazarından en az 2 kümes tavuğu alarak üretime başla.',
    target: 2,
    unitLabel: 'Tavuk',
    rewardGold: 30,
    rewardXp: 20,
    actionLabel: 'Hayvan Pazarı',
    targetTab: TabId.MARKET,
  },
  {
    id: 'buy_starter_feed',
    order: 2,
    title: 'Yem Stoğunu Güçlendir',
    description: 'Yem Ambarından en az 15 birim yem satın alarak stok yapmayı dene.',
    target: 15,
    unitLabel: 'Birim',
    rewardGold: 25,
    rewardXp: 15,
    actionLabel: 'Yem Ambarı',
    targetTab: TabId.FEED,
  },
  {
    id: 'first_harvest',
    order: 3,
    title: 'İlk Hasadı Topla',
    description: 'Başlangıç hızı sayesinde kümesinden ilk 4 yumurtayı üret.',
    target: 4,
    unitLabel: 'Yumurta',
    rewardGold: 35,
    rewardXp: 25,
    actionLabel: 'Kümesi Gör',
    targetTab: TabId.HOUSING,
  },
  {
    id: 'first_sale_or_deli',
    order: 4,
    title: 'İlk Gelirini Kazan',
    description: 'Üretim Ambarından ürün sat veya Şarküteride ilk ürününü hazırla.',
    target: 1,
    unitLabel: 'İşlem',
    rewardGold: 45,
    rewardXp: 30,
    actionLabel: 'Ambar / Satış',
    targetTab: TabId.WAREHOUSE,
  },
  {
    id: 'first_animal_upgrade',
    order: 5,
    title: 'Özenli Bakım',
    description: 'Kümes ekranından bir hayvanının seviyesini Sv.2’ye yükselt.',
    target: 1,
    unitLabel: 'Yükseltme',
    rewardGold: 50,
    rewardXp: 35,
    actionLabel: 'Hayvan Geliştir',
    targetTab: TabId.HOUSING,
  },
  {
    id: 'expand_starter_flock',
    order: 6,
    title: 'Kümesi Büyüt',
    description: 'Çiftliğinde toplam 4 hayvana ulaşarak başlangıç yolculuğunu tamamla.',
    target: 4,
    unitLabel: 'Hayvan',
    rewardGold: 75,
    rewardXp: 50,
    actionLabel: 'Hayvan Pazarı',
    targetTab: TabId.MARKET,
  },
];

export const STARTER_STEP_IDS = new Set<StarterStepId>(STARTER_STEPS.map((s) => s.id));

export function createInitialStarterState(): StarterProgressState {
  return {
    enabled: true,
    fastBoostActivated: false,
    fastCyclesRemaining: 0,
    feedBoughtUnits: 0,
    upgradedAnimalCount: 0,
    claimedStepIds: [],
    dismissed: false,
  };
}

export function createDisabledStarterState(): StarterProgressState {
  return {
    enabled: false,
    fastBoostActivated: true,
    fastCyclesRemaining: 0,
    feedBoughtUnits: 0,
    upgradedAnimalCount: 0,
    claimedStepIds: [],
    dismissed: true,
  };
}

export function getStarterTierDurationSeconds(fastCyclesRemaining: number): number {
  const remaining = Math.max(0, Math.floor(fastCyclesRemaining));
  if (remaining >= 9) {
    return STARTER_CONFIG.tier1DurationSeconds;
  }
  if (remaining >= 5) {
    return STARTER_CONFIG.tier2DurationSeconds;
  }
  if (remaining >= 1) {
    return STARTER_CONFIG.tier3DurationSeconds;
  }
  return 0;
}

export function getFastBoostedCoopSpeciesIds(state: FarmGameState): Set<AnimalId> {
  const result = new Set<AnimalId>();
  const fastCycles = Math.max(0, Math.floor(state.starter?.fastCyclesRemaining ?? 0));
  if (!state.starter?.enabled || fastCycles <= 0) {
    return result;
  }

  const activeCoopSpecies: Array<{ id: AnimalId; progress: number; order: number }> = [];
  ANIMAL_LIST.forEach((animal, index) => {
    if (animal.housingId === HousingType.COOP && (state.animals[animal.id] || 0) > 0) {
      activeCoopSpecies.push({
        id: animal.id,
        progress: Math.min(1, Math.max(0, state.animalProgress?.[animal.id] || 0)),
        order: index,
      });
    }
  });

  activeCoopSpecies.sort((a, b) => {
    const diff = b.progress - a.progress;
    if (Math.abs(diff) > 1e-9) {
      return diff;
    }
    return a.order - b.order;
  });

  // Aynı anda en fazla 1 kümes türü hızlı başlangıç döngüsünden yararlanır
  if (activeCoopSpecies.length > 0) {
    result.add(activeCoopSpecies[0].id);
  }
  return result;
}

export function getEffectiveAnimalCycleSeconds(
  state: FarmGameState,
  animalId: AnimalId,
): number {
  const animal = ANIMAL_CATALOG[animalId];
  if (getFastBoostedCoopSpeciesIds(state).has(animalId)) {
    const tierSec = getStarterTierDurationSeconds(state.starter?.fastCyclesRemaining ?? 0);
    if (tierSec > 0) {
      return Math.min(animal.cycleSeconds, tierSec);
    }
  }
  return animal.cycleSeconds;
}

function getCoopBirdCount(state: FarmGameState): number {
  let total = 0;
  for (const id of Object.values(AnimalId)) {
    if (ANIMAL_CATALOG[id].housingId === HousingType.COOP) {
      total += state.animals[id] || 0;
    }
  }
  return total;
}

function getTotalAnimalCount(state: FarmGameState): number {
  return Object.values(state.animals).reduce((sum, v) => sum + (v || 0), 0);
}

function getTotalDeliHeld(state: FarmGameState): number {
  let total = 0;
  for (const id of Object.values(DeliProductId)) {
    total += (state.deliStock[id] || 0) + (state.qualityDeliStock[id] || 0);
  }
  return total;
}

function getUpgradedAnimalCount(state: FarmGameState): number {
  let upgraded = 0;
  for (const id of Object.values(AnimalId)) {
    const roster = state.animalRoster[id] || [];
    for (const inst of roster) {
      if (inst.level >= 2) {
        upgraded += 1;
      }
    }
  }
  return Math.max(upgraded, state.starter?.upgradedAnimalCount ?? 0);
}

function computeStarterStepProgress(state: FarmGameState, stepId: StarterStepId): number {
  switch (stepId) {
    case 'buy_first_chickens':
      return getCoopBirdCount(state);
    case 'buy_starter_feed':
      return state.starter?.feedBoughtUnits ?? 0;
    case 'first_harvest':
      return state.totalProductsProduced || 0;
    case 'first_sale_or_deli':
      return (state.totalProductsSold || 0) > 0 ||
        (state.achievementStats?.totalDeliCrafted ?? 0) > 0 ||
        getTotalDeliHeld(state) > 0
        ? 1
        : 0;
    case 'first_animal_upgrade':
      return getUpgradedAnimalCount(state);
    case 'expand_starter_flock':
      return getTotalAnimalCount(state);
    default:
      return 0;
  }
}

export function getStarterStepViewModels(state: FarmGameState): StarterStepViewModel[] {
  const claimedSet = new Set<StarterStepId>(state.starter?.claimedStepIds ?? []);
  return STARTER_STEPS.map((definition) => {
    const rawProgress = computeStarterStepProgress(state, definition.id);
    const claimed = claimedSet.has(definition.id);
    const completed = claimed || rawProgress >= definition.target;
    const progress = completed ? definition.target : Math.min(definition.target, rawProgress);
    const percent = Math.min(100, Math.round((progress / Math.max(1, definition.target)) * 100));

    return {
      definition,
      progress,
      target: definition.target,
      percent,
      completed,
      claimed,
    };
  });
}

export function claimStarterStepReward(
  state: FarmGameState,
  stepId: StarterStepId,
  now: number = Date.now(),
): EconomyActionResult {
  const starter = state.starter;
  if (!starter || !starter.enabled) {
    return { state, ok: false, message: 'Başlangıç rehberi bu kayıt için aktif değil.' };
  }

  const def = STARTER_STEPS.find((s) => s.id === stepId);
  if (!def) {
    return { state, ok: false, message: 'Başlangıç adımı bulunamadı.' };
  }

  if (starter.claimedStepIds.includes(stepId)) {
    return { state, ok: false, message: 'Bu başlangıç ödülü zaten alındı.' };
  }

  const progress = computeStarterStepProgress(state, stepId);
  if (progress < def.target) {
    return { state, ok: false, message: 'Bu hedef henüz tamamlanmadı.' };
  }

  const nextGold = state.gold + def.rewardGold;
  const nextStarter: StarterProgressState = {
    ...starter,
    claimedStepIds: [...starter.claimedStepIds, stepId],
  };

  let nextState: FarmGameState = {
    ...state,
    gold: nextGold,
    achievementStats: state.achievementStats
      ? {
          ...state.achievementStats,
          peakGold: Math.max(state.achievementStats.peakGold, nextGold),
        }
      : undefined,
    starter: nextStarter,
  };

  nextState = recordGoldTransaction(nextState, {
    txId: `starter:${stepId}`,
    amount: def.rewardGold,
    category: 'quest_achievement_rewards',
    timestamp: now,
  });

  const xpUnits = Math.max(1, Math.round(def.rewardXp / 5));
  nextState = grantFarmerXp(nextState, {
    txId: `starter-xp:${stepId}`,
    actionType: 'starter_milestone',
    count: xpUnits,
    timestamp: now,
  }).state;

  return {
    state: nextState,
    ok: true,
    message: `"${def.title}" ödülü alındı (+${def.rewardGold} Altın, +${def.rewardXp} XP)!`,
  };
}

export function dismissStarterGuide(state: FarmGameState): FarmGameState {
  if (!state.starter) {
    return state;
  }
  return {
    ...state,
    starter: {
      ...state.starter,
      dismissed: true,
    },
  };
}
