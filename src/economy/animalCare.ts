import {
  AnimalCareState,
  AnimalId,
  FarmGameState,
  ProductId,
} from '../types/game';
import { ANIMAL_CARE_CONFIG, ANIMAL_CATALOG, FARM_EXPANSION_TIERS, UPGRADE_CATALOG } from './config';
import { getLocalDateKey } from './economyStats';

export type AnimalCareBlockReason =
  | 'no_animals'
  | 'warehouse_full'
  | 'cycle_ready'
  | 'daily_limit'
  | 'cycle_limit'
  | 'cooldown'
  | 'no_feed';

export interface AnimalCareSpeciesStatus {
  animalId: AnimalId;
  canCare: boolean;
  blockReason: AnimalCareBlockReason | null;
  blockMessage: string | null;
  feedCost: number;
  effectiveGain: number;
  cooldownRemainingSeconds: number;
  cycleCareCount: number;
  maxCaresPerCycle: number;
  dailyCount: number;
  maxDailyCares: number;
}

export function roundCareTo2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function createInitialAnimalCareState(now: number = Date.now()): AnimalCareState {
  return {
    dateKey: getLocalDateKey(now),
    dailyCount: 0,
    lastCareAtBySpecies: {},
    cycleCareCountBySpecies: {},
  };
}

export function syncAnimalCarePeriod(
  state: FarmGameState,
  now: number = Date.now(),
): FarmGameState {
  const todayKey = getLocalDateKey(now);
  const current = state.care;
  if (!current) {
    return {
      ...state,
      care: createInitialAnimalCareState(now),
    };
  }
  if (current.dateKey === todayKey) {
    return state;
  }
  return {
    ...state,
    care: {
      ...current,
      dateKey: todayKey,
      dailyCount: 0,
    },
  };
}

function getSimpleWarehouseFree(state: FarmGameState): number {
  const level = Math.max(1, Math.floor(state.upgrades[UPGRADE_CATALOG.warehouse_storage.id] || 1));
  const expansionIdx = Math.min(
    FARM_EXPANSION_TIERS.length - 1,
    Math.max(0, Math.floor(state.farmExpansionLevel || 1) - 1),
  );
  const mult = FARM_EXPANSION_TIERS[expansionIdx].capacityMultiplier;
  const raw =
    UPGRADE_CATALOG.warehouse_storage.baseCapacity +
    (level - 1) * UPGRADE_CATALOG.warehouse_storage.capacityStep;
  const capacity = Math.round(raw * mult);

  let used = 0;
  for (const pid of Object.values(ProductId)) {
    used += (state.products[pid] || 0) + (state.qualityProducts[pid] || 0);
  }
  return Math.max(0, capacity - used);
}

export function getAnimalCareSpeciesStatus(
  state: FarmGameState,
  animalId: AnimalId,
  now: number = Date.now(),
): AnimalCareSpeciesStatus {
  const todayKey = getLocalDateKey(now);
  const care = state.care;
  const dailyCount = care && care.dateKey === todayKey ? Math.max(0, care.dailyCount) : 0;
  const cycleCareCount = Math.max(0, care?.cycleCareCountBySpecies?.[animalId] ?? 0);
  const lastCareAt = care?.lastCareAtBySpecies?.[animalId];
  const cooldownRemainingSeconds =
    typeof lastCareAt === 'number' && Number.isFinite(lastCareAt)
      ? Math.max(
          0,
          Math.ceil(
            (lastCareAt + ANIMAL_CARE_CONFIG.speciesCooldownSeconds * 1000 - now) / 1000,
          ),
        )
      : 0;

  const count = state.animals[animalId] || 0;
  const animal = ANIMAL_CATALOG[animalId];
  const currentProgress = Math.min(1, Math.max(0, state.animalProgress[animalId] || 0));
  const effectiveGain = Math.min(
    ANIMAL_CARE_CONFIG.progressBoost,
    Math.max(0, 1 - currentProgress),
  );
  const feedCost =
    count > 0 && effectiveGain > 1e-9
      ? roundCareTo2(count * animal.feedPerCycle * effectiveGain)
      : 0;

  const usableFeed =
    state.feedPreference === 'premium'
      ? (state.premiumFeedStock || 0) + (state.feedStock || 0)
      : state.feedStock || 0;

  const warehouseFree = getSimpleWarehouseFree(state);

  let blockReason: AnimalCareBlockReason | null = null;
  let blockMessage: string | null = null;

  if (count <= 0) {
    blockReason = 'no_animals';
    blockMessage = 'Bakım için bu türde hayvan bulunmuyor.';
  } else if (warehouseFree <= 0) {
    blockReason = 'warehouse_full';
    blockMessage = 'Üretim Ambarı dolu olduğu için bakım yapılamıyor.';
  } else if (currentProgress >= 1 - 1e-9) {
    blockReason = 'cycle_ready';
    blockMessage = 'Üretim tamamlandı, teslimat bekleniyor.';
  } else if (dailyCount >= ANIMAL_CARE_CONFIG.maxDailyCares) {
    blockReason = 'daily_limit';
    blockMessage = `Bugünkü ${ANIMAL_CARE_CONFIG.maxDailyCares} bakım hakkın doldu.`;
  } else if (cycleCareCount >= ANIMAL_CARE_CONFIG.maxCaresPerCycle) {
    blockReason = 'cycle_limit';
    blockMessage = 'Bu döngüde en fazla 2 bakım yapılabilir.';
  } else if (cooldownRemainingSeconds > 0) {
    blockReason = 'cooldown';
    const mins = Math.floor(cooldownRemainingSeconds / 60);
    const secs = cooldownRemainingSeconds % 60;
    blockMessage = `Sonraki bakım için ${mins}:${String(secs).padStart(2, '0')} bekle.`;
  } else if (usableFeed + 1e-9 < feedCost) {
    blockReason = 'no_feed';
    blockMessage =
      state.feedPreference === 'standard' && state.premiumFeedStock > 0
        ? `Normal Yem yetersiz (${feedCost.toFixed(2)} gerekli).`
        : `Yetersiz yem (${feedCost.toFixed(2)} gerekli).`;
  }

  return {
    animalId,
    canCare: blockReason === null,
    blockReason,
    blockMessage,
    feedCost,
    effectiveGain,
    cooldownRemainingSeconds,
    cycleCareCount,
    maxCaresPerCycle: ANIMAL_CARE_CONFIG.maxCaresPerCycle,
    dailyCount,
    maxDailyCares: ANIMAL_CARE_CONFIG.maxDailyCares,
  };
}
