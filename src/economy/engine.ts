import {
  ANIMAL_CATALOG,
  ANIMAL_LIST,
  DELI_RECIPES,
  FARM_EXPANSION_TIERS,
  GAME_BALANCE_CONFIG,
  GAME_STATE_VERSION,
  HOUSING_CATALOG,
  PRODUCT_CATALOG,
  PROGRESSION_CONFIG,
  STARTER_CONFIG,
  UPGRADE_CATALOG,
} from './config';
import {
  createInitialAnimalCareState,
  getAnimalCareSpeciesStatus,
  syncAnimalCarePeriod,
} from './animalCare';
import { createInitialFarmerState } from './farmerProfile';
import { createInitialQuestsState } from './quests';
import { createInitialRewardedAdState } from './rewardedAds';
import {
  createInitialStarterState,
  getEffectiveAnimalCycleSeconds,
  getFastBoostedCoopSpeciesIds,
  getStarterTierDurationSeconds,
} from './starter';
import {
  AnimalCatalogItem,
  AnimalId,
  AnimalInstance,
  BreedingOffspring,
  DeliProductId,
  EconomyActionResult,
  EconomyMetrics,
  FarmExpansionTier,
  FarmGameState,
  FeedQuality,
  HousingType,
  HousingUsage,
  LifeStage,
  ProductId,
  ProductQuality,
  TransactionLogItem,
  TransactionType,
  UpgradeId,
} from '../types/game';

function roundTo2(value: number): number {
  return Math.round(value * 100) / 100;
}

function createLogItem(
  type: TransactionType,
  title: string,
  detail: string,
  goldDelta: number,
  timestamp: number,
): TransactionLogItem {
  return {
    id: `${timestamp}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    title,
    detail,
    goldDelta,
    timestamp,
  };
}

function appendHistory(
  history: TransactionLogItem[],
  item: TransactionLogItem,
): TransactionLogItem[] {
  return [item, ...history].slice(0, GAME_BALANCE_CONFIG.maxHistoryItems);
}

function addUniqueDiscovery<T extends string>(list: T[] | undefined, item: T): T[] {
  const current = Array.isArray(list) ? list : [];
  return current.includes(item) ? current : [...current, item];
}

export function createZeroRecord<T extends string>(keys: T[]): Record<T, number> {
  const rec = {} as Record<T, number>;
  for (const key of keys) {
    rec[key] = 0;
  }
  return rec;
}

export function createEmptyRoster(): Record<AnimalId, AnimalInstance[]> {
  const roster = {} as Record<AnimalId, AnimalInstance[]>;
  for (const id of Object.values(AnimalId)) {
    roster[id] = [];
  }
  return roster;
}

export function createAnimalInstance(
  speciesId: AnimalId,
  acquiredAt: number,
  level: number = 1,
): AnimalInstance {
  return {
    id: `${speciesId}-${acquiredAt}-${Math.random().toString(36).slice(2, 8)}`,
    speciesId,
    level: Math.min(PROGRESSION_CONFIG.maxAnimalLevel, Math.max(1, Math.floor(level))),
    acquiredAt,
  };
}

export function getFarmExpansionTier(expansionLevel: number): FarmExpansionTier {
  const safeIdx = Math.min(
    FARM_EXPANSION_TIERS.length - 1,
    Math.max(0, Math.floor(expansionLevel) - 1),
  );
  return FARM_EXPANSION_TIERS[safeIdx];
}

export function getEffectiveMaxUpgradeLevel(upgradeId: UpgradeId, farmExpansionLevel: number): number {
  const def = UPGRADE_CATALOG[upgradeId];
  if (upgradeId === UpgradeId.NURSERY_CAPACITY) {
    return def.maxLevel;
  }
  return getFarmExpansionTier(farmExpansionLevel).maxUpgradeLevel;
}

export function getUpgradeCapacity(
  upgradeId: UpgradeId,
  level: number,
  farmExpansionLevel: number = 1,
): number {
  const def = UPGRADE_CATALOG[upgradeId];
  if (upgradeId === UpgradeId.NURSERY_CAPACITY) {
    const safeNurseryLevel = Math.max(0, Math.floor(level));
    return safeNurseryLevel === 0 ? 0 : safeNurseryLevel * def.capacityStep;
  }
  const safeLevel = Math.max(1, Math.floor(level));
  const rawCapacity = def.baseCapacity + (safeLevel - 1) * def.capacityStep;
  const multiplier = getFarmExpansionTier(farmExpansionLevel).capacityMultiplier;
  return Math.round(rawCapacity * multiplier);
}

export function getUpgradeNextCost(upgradeId: UpgradeId, currentLevel: number): number {
  const def = UPGRADE_CATALOG[upgradeId];
  if (upgradeId === UpgradeId.NURSERY_CAPACITY) {
    const safeLevel = Math.max(0, Math.floor(currentLevel));
    return Math.round(def.baseCostGold * Math.pow(def.costMultiplier, safeLevel));
  }
  return Math.round(def.baseCostGold * Math.pow(def.costMultiplier, Math.max(0, currentLevel - 1)));
}

export function getQualityProductPrice(productId: ProductId): number {
  return Math.round(PRODUCT_CATALOG[productId].priceGold * PROGRESSION_CONFIG.qualityPriceMultiplier);
}

export function getQualityDeliPrice(recipeId: DeliProductId): number {
  return Math.round(DELI_RECIPES[recipeId].sellPriceGold * PROGRESSION_CONFIG.qualityPriceMultiplier);
}

export function getAnimalLevelYieldMultiplier(level: number): number {
  const idx = Math.min(
    PROGRESSION_CONFIG.levelYieldMultipliers.length - 1,
    Math.max(0, Math.floor(level) - 1),
  );
  return PROGRESSION_CONFIG.levelYieldMultipliers[idx];
}

export function getAnimalLevelQualityBonus(level: number): number {
  const idx = Math.min(
    PROGRESSION_CONFIG.levelQualityBonuses.length - 1,
    Math.max(0, Math.floor(level) - 1),
  );
  return PROGRESSION_CONFIG.levelQualityBonuses[idx];
}

export function getAnimalUpgradeCost(animalId: AnimalId, currentLevel: number): number {
  if (currentLevel >= PROGRESSION_CONFIG.maxAnimalLevel) {
    return 0;
  }
  const idx = Math.min(
    PROGRESSION_CONFIG.levelUpgradeCostRatios.length - 1,
    Math.max(0, Math.floor(currentLevel) - 1),
  );
  return Math.round(ANIMAL_CATALOG[animalId].priceGold * PROGRESSION_CONFIG.levelUpgradeCostRatios[idx]);
}

export function getAnimalLifeStage(acquiredAt: number, now: number): LifeStage {
  const ageSeconds = Math.max(0, (now - acquiredAt) / 1000);
  const t = PROGRESSION_CONFIG.lifeStageThresholdsSeconds;
  if (ageSeconds >= t.seniorMin) return 'senior';
  if (ageSeconds >= t.primeMin) return 'prime';
  if (ageSeconds >= t.adultMin) return 'adult';
  return 'young';
}

export function getLifeStageLabel(stage: LifeStage): string {
  switch (stage) {
    case 'young':
      return 'Genç';
    case 'adult':
      return 'Yetişkin';
    case 'prime':
      return 'Olgun';
    case 'senior':
      return 'Kıdemli';
  }
}

export function formatAnimalAge(ageSeconds: number): string {
  const safe = Math.max(0, Math.floor(ageSeconds));
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  if (days > 0) {
    return hours > 0 ? `${days} gün ${hours} sa` : `${days} gün`;
  }
  if (hours > 0) {
    return minutes > 0 ? `${hours} sa ${minutes} dk` : `${hours} sa`;
  }
  return `${minutes} dk`;
}

export function getBreedingCost(animalId: AnimalId): number {
  return Math.round(ANIMAL_CATALOG[animalId].priceGold * PROGRESSION_CONFIG.breedingCostRatio);
}

export function getBreedingDurationSeconds(animalId: AnimalId, farmExpansionLevel: number): number {
  const base = Math.max(1800, ANIMAL_CATALOG[animalId].cycleSeconds * 2);
  const speed = getFarmExpansionTier(farmExpansionLevel).breedingSpeedMultiplier;
  return Math.round(base / speed);
}

export function getSpeciesEfficiency(
  state: FarmGameState,
  animalId: AnimalId,
  premiumShare: number,
): {
  count: number;
  avgLevel: number;
  yieldMultiplier: number;
  qualityChance: number;
  matureCount: number;
  breedingReadyCount: number;
  inheritedOffspringLevel: number;
} {
  const baseQualityChance = ANIMAL_CATALOG[animalId].baseQualityChance ?? 0;
  const roster = state.animalRoster?.[animalId] || [];
  const count = roster.length > 0 ? roster.length : state.animals[animalId] || 0;
  if (count <= 0) {
    return {
      count: 0,
      avgLevel: 1,
      yieldMultiplier: 1,
      qualityChance: Math.min(PROGRESSION_CONFIG.maxQualityChance, Math.max(0, baseQualityChance)),
      matureCount: 0,
      breedingReadyCount: 0,
      inheritedOffspringLevel: 1,
    };
  }

  let levelSum = 0;
  let yieldSum = 0;
  let levelQualitySum = 0;
  let matureCount = 0;
  let breedingReadyCount = 0;
  const sortedLevels: number[] = [];

  if (roster.length > 0) {
    for (const inst of roster) {
      levelSum += inst.level;
      yieldSum += getAnimalLevelYieldMultiplier(inst.level);
      levelQualitySum += getAnimalLevelQualityBonus(inst.level);
      sortedLevels.push(inst.level);
      const stage = getAnimalLifeStage(inst.acquiredAt, state.lastTickAt);
      if (stage === 'prime' || stage === 'senior') {
        matureCount += 1;
      }
      if (stage === 'adult' || stage === 'prime' || stage === 'senior') {
        breedingReadyCount += 1;
      }
    }
  } else {
    levelSum = count;
    yieldSum = count;
    for (let i = 0; i < count; i++) sortedLevels.push(1);
  }

  sortedLevels.sort((a, b) => b - a);
  const topPairAvg =
    sortedLevels.length >= 2 ? (sortedLevels[0] + sortedLevels[1]) / 2 : sortedLevels[0] || 1;
  const inheritedOffspringLevel =
    topPairAvg >= PROGRESSION_CONFIG.breedingInheritedLevelThreshold ? 2 : 1;

  const avgLevelYield = yieldSum / count;
  const effectiveYieldMultiplier =
    avgLevelYield * (1 + premiumShare * PROGRESSION_CONFIG.premiumFeedYieldBonus);

  const ageQualityShare = (matureCount / count) * PROGRESSION_CONFIG.matureQualityBonus;
  const levelQualityAvg = levelQualitySum / count;
  const rawQualityChance =
    baseQualityChance +
    levelQualityAvg +
    ageQualityShare +
    premiumShare * PROGRESSION_CONFIG.premiumFeedQualityBonus;

  return {
    count,
    avgLevel: roundTo2(levelSum / count),
    yieldMultiplier: effectiveYieldMultiplier,
    qualityChance: Math.min(PROGRESSION_CONFIG.maxQualityChance, Math.max(0, rawQualityChance)),
    matureCount,
    breedingReadyCount,
    inheritedOffspringLevel,
  };
}

export function getTotalWarehouseUsed(
  products: Record<ProductId, number>,
  qualityProducts?: Record<ProductId, number>,
): number {
  const stdUsed = Object.values(products).reduce((sum, v) => sum + (v || 0), 0);
  const qualUsed = qualityProducts
    ? Object.values(qualityProducts).reduce((sum, v) => sum + (v || 0), 0)
    : 0;
  return stdUsed + qualUsed;
}

export function getTotalFeedStock(state: FarmGameState): number {
  return (state.feedStock || 0) + (state.premiumFeedStock || 0);
}

export function getHousingUsage(state: FarmGameState): Record<HousingType, HousingUsage> {
  const usage = {} as Record<HousingType, HousingUsage>;
  for (const h of Object.values(HOUSING_CATALOG)) {
    usage[h.id] = {
      used: 0,
      capacity: getUpgradeCapacity(
        h.upgradeId,
        state.upgrades[h.upgradeId] || 1,
        state.farmExpansionLevel || 1,
      ),
    };
  }
  for (const animal of ANIMAL_LIST) {
    const count = state.animals[animal.id] || 0;
    usage[animal.housingId].used += count * animal.housingSlots;
  }
  return usage;
}

export function createInitialGameState(now: number = Date.now()): FarmGameState {
  const upgrades = createZeroRecord(Object.values(UpgradeId));
  for (const key of Object.values(UpgradeId)) {
    upgrades[key] = key === UpgradeId.NURSERY_CAPACITY ? 0 : 1;
  }

  return {
    version: GAME_STATE_VERSION,
    gold: GAME_BALANCE_CONFIG.startingGold,
    feedStock: GAME_BALANCE_CONFIG.startingFeed,
    premiumFeedStock: 0,
    feedPreference: 'standard',
    animals: createZeroRecord(Object.values(AnimalId)),
    animalRoster: createEmptyRoster(),
    animalProgress: createZeroRecord(Object.values(AnimalId)),
    animalPremiumProgress: createZeroRecord(Object.values(AnimalId)),
    productCarry: createZeroRecord(Object.values(AnimalId)),
    qualityCarry: createZeroRecord(Object.values(AnimalId)),
    products: createZeroRecord(Object.values(ProductId)),
    qualityProducts: createZeroRecord(Object.values(ProductId)),
    deliStock: createZeroRecord(Object.values(DeliProductId)),
    qualityDeliStock: createZeroRecord(Object.values(DeliProductId)),
    offspring: [],
    upgrades,
    farmExpansionLevel: 1,
    totalGoldEarned: 0,
    totalProductsProduced: 0,
    totalProductsSold: 0,
    soundEnabled: true,
    lastTickAt: now,
    history: [],
    achievements: {},
    achievementStats: {
      peakGold: GAME_BALANCE_CONFIG.startingGold,
      peakAnimals: 0,
      peakSpeciesCount: 0,
      totalDeliCrafted: 0,
      totalBred: 0,
    },
    quests: createInitialQuestsState(now),
    economyLedger: {},
    recordedTxIds: [],
    themeMode: 'day',
    farmer: createInitialFarmerState(),
    starter: createInitialStarterState(),
    adRewards: createInitialRewardedAdState(now),
    milestones: { claimedIds: [] },
    care: createInitialAnimalCareState(now),
    discoveredAnimals: [],
    discoveredDeli: [],
  };
}

export function advanceSimulation(
  state: FarmGameState,
  now: number = Date.now(),
): { state: FarmGameState; producedNow: number } {
  if (now <= state.lastTickAt) {
    return { state, producedNow: 0 };
  }

  const rawElapsedSeconds = (now - state.lastTickAt) / 1000;
  const elapsedSeconds = Math.min(rawElapsedSeconds, GAME_BALANCE_CONFIG.maxOfflineCatchupSeconds);

  const expansionLevel = state.farmExpansionLevel || 1;
  const feedCapacity = getUpgradeCapacity(
    UpgradeId.FEED_STORAGE,
    state.upgrades[UpgradeId.FEED_STORAGE] || 1,
    expansionLevel,
  );
  const warehouseCapacity = getUpgradeCapacity(
    UpgradeId.WAREHOUSE_STORAGE,
    state.upgrades[UpgradeId.WAREHOUSE_STORAGE] || 1,
    expansionLevel,
  );

  // Advance nursery offspring growth up to the same 6h offline cap
  let nextOffspring = state.offspring;
  if (state.offspring.length > 0 && elapsedSeconds > 0) {
    let offspringChanged = false;
    nextOffspring = state.offspring.map((child) => {
      if (child.progress >= 1) {
        return child;
      }
      offspringChanged = true;
      const nextProg = Math.min(1, child.progress + elapsedSeconds / Math.max(1, child.durationSeconds));
      return { ...child, progress: nextProg };
    });
    if (!offspringChanged) {
      nextOffspring = state.offspring;
    }
  }

  let totalFeedPerSecond = 0;
  let totalAnimals = 0;
  let hasReadyCompletedSpecies = false;
  for (const animal of ANIMAL_LIST) {
    const count = state.animals[animal.id] || 0;
    if (count > 0) {
      totalAnimals += count;
      totalFeedPerSecond += (count * animal.feedPerCycle) / animal.cycleSeconds;
      if ((state.animalProgress[animal.id] || 0) >= 1 - 1e-9) {
        hasReadyCompletedSpecies = true;
      }
    }
  }

  const warehouseUsed = getTotalWarehouseUsed(state.products, state.qualityProducts);
  const warehouseFree = Math.max(0, warehouseCapacity - warehouseUsed);

  const hasAvailablePreferredFeed =
    state.feedPreference === 'premium'
      ? state.premiumFeedStock > 0 || state.feedStock > 0
      : state.feedStock > 0;

  if (
    totalAnimals <= 0 ||
    warehouseFree <= 0 ||
    elapsedSeconds <= 0 ||
    (!hasAvailablePreferredFeed && !hasReadyCompletedSpecies)
  ) {
    return {
      state: {
        ...state,
        offspring: nextOffspring,
        feedStock: Math.min(state.feedStock, feedCapacity),
        premiumFeedStock: Math.min(state.premiumFeedStock, Math.max(0, feedCapacity - state.feedStock)),
        lastTickAt: Math.max(state.lastTickAt, now),
      },
      producedNow: 0,
    };
  }

  let remainingSeconds = elapsedSeconds;
  let currentStandardFeed = Math.max(0, state.feedStock);
  let currentPremiumFeed = Math.max(0, state.premiumFeedStock);
  let remainingCapacity = warehouseFree;
  let fastCyclesRemaining = state.starter?.fastCyclesRemaining ?? 0;

  const nextProgress = { ...state.animalProgress };
  const nextPremiumProgress = { ...state.animalPremiumProgress };
  const nextProductCarry = { ...state.productCarry };
  const nextQualityCarry = { ...state.qualityCarry };
  const nextProducts = { ...state.products };
  const nextQualityProducts = { ...state.qualityProducts };
  const nextCycleCareCount = { ...(state.care?.cycleCareCountBySpecies || {}) };
  let cycleCareChanged = false;
  let totalProducedUnitsThisTick = 0;

  for (const animal of ANIMAL_LIST) {
    if ((state.animals[animal.id] || 0) <= 0) {
      nextProgress[animal.id] = 0;
      nextPremiumProgress[animal.id] = 0;
      nextProductCarry[animal.id] = 0;
      nextQualityCarry[animal.id] = 0;
    }
  }

  const hasAnyReadySpecies = () =>
    ANIMAL_LIST.some(
      (animal) =>
        (state.animals[animal.id] || 0) > 0 && (nextProgress[animal.id] || 0) >= 1 - 1e-9,
    );

  const activeFeedAmount = () =>
    state.feedPreference === 'premium'
      ? currentPremiumFeed > 1e-9
        ? currentPremiumFeed
        : currentStandardFeed
      : currentStandardFeed;

  while (
    remainingCapacity > 0 &&
    ((remainingSeconds > 1e-9 && activeFeedAmount() > 1e-9) || hasAnyReadySpecies())
  ) {
    const fastBoostedSet = getFastBoostedCoopSpeciesIds({
      ...state,
      animalProgress: nextProgress,
      starter: state.starter ? { ...state.starter, fastCyclesRemaining } : undefined,
    });
    const tierCycleSec = getStarterTierDurationSeconds(fastCyclesRemaining);
    const getCycleSec = (animal: AnimalCatalogItem) =>
      fastBoostedSet.has(animal.id) && tierCycleSec > 0
        ? Math.min(animal.cycleSeconds, tierCycleSec)
        : animal.cycleSeconds;

    let minCompletionTime = Infinity;
    let iterFeedPerSecond = 0;
    for (const animal of ANIMAL_LIST) {
      const count = state.animals[animal.id] || 0;
      if (count <= 0) {
        continue;
      }
      const cycleSec = getCycleSec(animal);
      iterFeedPerSecond += (count * animal.feedPerCycle) / cycleSec;
      const progress = Math.min(1, Math.max(0, nextProgress[animal.id] || 0));
      const timeToComplete = (1 - progress) * cycleSec;
      if (timeToComplete < minCompletionTime) {
        minCompletionTime = timeToComplete;
      }
    }

    const canDeliverImmediateReady = minCompletionTime <= 1e-9;
    const usingPremium = state.feedPreference === 'premium' && currentPremiumFeed > 1e-9;
    const poolFeed = usingPremium ? currentPremiumFeed : currentStandardFeed;
    const maxFeedSeconds = iterFeedPerSecond > 0 ? poolFeed / iterFeedPerSecond : 0;
    const availableWindow = canDeliverImmediateReady ? 0 : Math.min(remainingSeconds, maxFeedSeconds);

    if (!canDeliverImmediateReady && availableWindow <= 1e-9) {
      break;
    }

    const stepSeconds = canDeliverImmediateReady ? 0 : Math.min(availableWindow, minCompletionTime);
    if (stepSeconds > 0) {
      const consumed = stepSeconds * iterFeedPerSecond;
      if (usingPremium) {
        currentPremiumFeed = Math.max(0, currentPremiumFeed - consumed);
      } else {
        currentStandardFeed = Math.max(0, currentStandardFeed - consumed);
      }
      remainingSeconds -= stepSeconds;
    }

    const completedSpecies: AnimalCatalogItem[] = [];
    for (const animal of ANIMAL_LIST) {
      const count = state.animals[animal.id] || 0;
      if (count <= 0) {
        continue;
      }
      const cycleSec = getCycleSec(animal);
      const progressDelta = stepSeconds / cycleSec;
      const nextVal = (nextProgress[animal.id] || 0) + progressDelta;
      if (usingPremium && progressDelta > 0) {
        nextPremiumProgress[animal.id] = Math.min(
          1,
          (nextPremiumProgress[animal.id] || 0) + progressDelta,
        );
      }
      if (nextVal >= 1 - 1e-9) {
        nextProgress[animal.id] = 1;
        completedSpecies.push(animal);
      } else {
        nextProgress[animal.id] = nextVal;
      }
    }

    for (const animal of completedSpecies) {
      const count = state.animals[animal.id] || 0;
      const premiumShare = Math.min(1, Math.max(0, nextPremiumProgress[animal.id] || 0));
      const simTime = state.lastTickAt + (elapsedSeconds - remainingSeconds) * 1000;
      const eff = getSpeciesEfficiency(
        { ...state, lastTickAt: simTime },
        animal.id,
        premiumShare,
      );

      const cycleUnits = count * animal.productAmountPerCycle * eff.yieldMultiplier;
      const rawUnits = cycleUnits + (nextProductCarry[animal.id] || 0);
      const potentialUnits = Math.max(1, Math.floor(rawUnits + 1e-9));
      const carryAfterFull = Math.max(0, rawUnits - potentialUnits);
      const acceptedUnits = Math.min(potentialUnits, remainingCapacity);

      if (acceptedUnits > 0) {
        const qualityAccum = (nextQualityCarry[animal.id] || 0) + acceptedUnits * eff.qualityChance;
        const qualityUnits = Math.min(acceptedUnits, Math.floor(qualityAccum + 1e-9));
        const standardUnits = acceptedUnits - qualityUnits;
        nextQualityCarry[animal.id] = Math.max(0, qualityAccum - qualityUnits);

        if (standardUnits > 0) {
          nextProducts[animal.productId] = (nextProducts[animal.productId] || 0) + standardUnits;
        }
        if (qualityUnits > 0) {
          nextQualityProducts[animal.productId] =
            (nextQualityProducts[animal.productId] || 0) + qualityUnits;
        }

        remainingCapacity -= acceptedUnits;
        totalProducedUnitsThisTick += acceptedUnits;
      }

      if (acceptedUnits === potentialUnits) {
        nextProgress[animal.id] = 0;
        nextPremiumProgress[animal.id] = 0;
        nextProductCarry[animal.id] = carryAfterFull;
        if ((nextCycleCareCount[animal.id] || 0) !== 0) {
          nextCycleCareCount[animal.id] = 0;
          cycleCareChanged = true;
        }
        if (fastBoostedSet.has(animal.id) && fastCyclesRemaining > 0) {
          fastCyclesRemaining = Math.max(0, fastCyclesRemaining - 1);
        }
      } else if (acceptedUnits === 0) {
        nextProgress[animal.id] = 1;
        nextPremiumProgress[animal.id] = premiumShare;
      } else {
        const remainingIntegerUnits = potentialUnits - acceptedUnits;
        const nextProg = Math.min(1, remainingIntegerUnits / Math.max(1e-9, cycleUnits));
        const overflowCarry = Math.max(0, remainingIntegerUnits - nextProg * cycleUnits);
        nextProgress[animal.id] = nextProg;
        nextPremiumProgress[animal.id] = premiumShare * nextProg;
        nextProductCarry[animal.id] = carryAfterFull + overflowCarry;
      }
    }
  }

  const finalStandardFeed = currentStandardFeed < 1e-6 ? 0 : currentStandardFeed;
  const finalPremiumFeed = currentPremiumFeed < 1e-6 ? 0 : currentPremiumFeed;

  let nextHistory = state.history;
  if (totalProducedUnitsThisTick > 0) {
    const lastEntry = nextHistory[0];
    if (
      lastEntry &&
      lastEntry.type === TransactionType.PRODUCTION &&
      now - lastEntry.timestamp < 30_000
    ) {
      const prevMatch = lastEntry.detail.match(/\+(\d+)/);
      const prevCount = prevMatch ? parseInt(prevMatch[1], 10) : 0;
      nextHistory = [
        {
          ...lastEntry,
          detail: `+${prevCount + totalProducedUnitsThisTick} ürün ambara eklendi`,
          timestamp: now,
        },
        ...nextHistory.slice(1),
      ];
    } else {
      nextHistory = appendHistory(
        nextHistory,
        createLogItem(
          TransactionType.PRODUCTION,
          'Çiftlik Üretimi',
          `+${totalProducedUnitsThisTick} ürün ambara eklendi`,
          0,
          now,
        ),
      );
    }
  }

  return {
    producedNow: totalProducedUnitsThisTick,
    state: {
      ...state,
      feedStock: finalStandardFeed,
      premiumFeedStock: finalPremiumFeed,
      products: nextProducts,
      qualityProducts: nextQualityProducts,
      animalProgress: nextProgress,
      animalPremiumProgress: nextPremiumProgress,
      productCarry: nextProductCarry,
      qualityCarry: nextQualityCarry,
      offspring: nextOffspring,
      totalProductsProduced: state.totalProductsProduced + totalProducedUnitsThisTick,
      lastTickAt: Math.max(state.lastTickAt, now),
      history: nextHistory,
      starter:
        state.starter && fastCyclesRemaining !== state.starter.fastCyclesRemaining
          ? { ...state.starter, fastCyclesRemaining }
          : state.starter,
      care:
        cycleCareChanged
          ? {
              ...(state.care || createInitialAnimalCareState(now)),
              cycleCareCountBySpecies: nextCycleCareCount,
            }
          : state.care,
    },
  };
}

export function careForSpecies(
  state: FarmGameState,
  animalId: AnimalId,
  now: number = Date.now(),
): EconomyActionResult & { producedNow: number } {
  const syncedState = syncAnimalCarePeriod(state, now);
  const status = getAnimalCareSpeciesStatus(syncedState, animalId, now);
  if (!status.canCare) {
    return {
      state: syncedState,
      ok: false,
      message: status.blockMessage || 'Bu hayvan türü için şu anda bakım yapılamıyor.',
      producedNow: 0,
    };
  }

  const animal = ANIMAL_CATALOG[animalId];
  const count = syncedState.animals[animalId] || 0;
  const safeTime = Math.max(syncedState.lastTickAt, now);
  const currentProgress = Math.min(1, Math.max(0, syncedState.animalProgress[animalId] || 0));
  const currentPremiumProgress = Math.min(
    1,
    Math.max(0, syncedState.animalPremiumProgress[animalId] || 0),
  );
  const effectiveGain = status.effectiveGain;
  const feedCost = status.feedCost;

  let nextStandardFeed = syncedState.feedStock;
  let nextPremiumFeed = syncedState.premiumFeedStock;
  let premiumProgressAdd = 0;

  if (syncedState.feedPreference === 'premium') {
    const premiumUsed = Math.min(nextPremiumFeed, feedCost);
    const standardUsed = Math.max(0, feedCost - premiumUsed);
    nextPremiumFeed = roundTo2(Math.max(0, nextPremiumFeed - premiumUsed));
    nextStandardFeed = roundTo2(Math.max(0, nextStandardFeed - standardUsed));
    const premiumRatio = feedCost > 0 ? premiumUsed / feedCost : 0;
    premiumProgressAdd = effectiveGain * premiumRatio;
  } else {
    nextStandardFeed = roundTo2(Math.max(0, nextStandardFeed - feedCost));
  }

  const careState = syncedState.care || createInitialAnimalCareState(now);
  const nextCycleCareMap = {
    ...careState.cycleCareCountBySpecies,
    [animalId]: status.cycleCareCount + 1,
  };
  const nextCare = {
    ...careState,
    dailyCount: status.dailyCount + 1,
    lastCareAtBySpecies: {
      ...careState.lastCareAtBySpecies,
      [animalId]: now,
    },
    cycleCareCountBySpecies: nextCycleCareMap,
  };

  const nextVal = Math.min(1, currentProgress + effectiveGain);
  const nextPremiumVal = Math.min(1, currentPremiumProgress + premiumProgressAdd);

  const nextProgress = { ...syncedState.animalProgress, [animalId]: nextVal };
  const nextPremiumProgress = { ...syncedState.animalPremiumProgress, [animalId]: nextPremiumVal };
  const nextProductCarry = { ...syncedState.productCarry };
  const nextQualityCarry = { ...syncedState.qualityCarry };
  const nextProducts = { ...syncedState.products };
  const nextQualityProducts = { ...syncedState.qualityProducts };
  let fastCyclesRemaining = syncedState.starter?.fastCyclesRemaining ?? 0;
  let producedNow = 0;
  let nextHistory = syncedState.history;

  if (nextVal >= 1 - 1e-9) {
    const expansionLevel = syncedState.farmExpansionLevel || 1;
    const warehouseCapacity = getUpgradeCapacity(
      UpgradeId.WAREHOUSE_STORAGE,
      syncedState.upgrades[UpgradeId.WAREHOUSE_STORAGE] || 1,
      expansionLevel,
    );
    const warehouseUsed = getTotalWarehouseUsed(nextProducts, nextQualityProducts);
    const remainingCapacity = Math.max(0, warehouseCapacity - warehouseUsed);

    const premiumShare = Math.min(1, Math.max(0, nextPremiumVal));
    const eff = getSpeciesEfficiency(
      { ...syncedState, lastTickAt: safeTime },
      animalId,
      premiumShare,
    );

    const cycleUnits = count * animal.productAmountPerCycle * eff.yieldMultiplier;
    const rawUnits = cycleUnits + (nextProductCarry[animalId] || 0);
    const potentialUnits = Math.max(1, Math.floor(rawUnits + 1e-9));
    const carryAfterFull = Math.max(0, rawUnits - potentialUnits);
    const acceptedUnits = Math.min(potentialUnits, remainingCapacity);

    if (acceptedUnits > 0) {
      const qualityAccum = (nextQualityCarry[animalId] || 0) + acceptedUnits * eff.qualityChance;
      const qualityUnits = Math.min(acceptedUnits, Math.floor(qualityAccum + 1e-9));
      const standardUnits = acceptedUnits - qualityUnits;
      nextQualityCarry[animalId] = Math.max(0, qualityAccum - qualityUnits);

      if (standardUnits > 0) {
        nextProducts[animal.productId] = (nextProducts[animal.productId] || 0) + standardUnits;
      }
      if (qualityUnits > 0) {
        nextQualityProducts[animal.productId] =
          (nextQualityProducts[animal.productId] || 0) + qualityUnits;
      }
      producedNow = acceptedUnits;
    }

    if (acceptedUnits === potentialUnits) {
      nextProgress[animalId] = 0;
      nextPremiumProgress[animalId] = 0;
      nextProductCarry[animalId] = carryAfterFull;
      nextCycleCareMap[animalId] = 0;
      if (getFastBoostedCoopSpeciesIds(syncedState).has(animalId) && fastCyclesRemaining > 0) {
        fastCyclesRemaining = Math.max(0, fastCyclesRemaining - 1);
      }
    } else if (acceptedUnits === 0) {
      nextProgress[animalId] = 1;
      nextPremiumProgress[animalId] = premiumShare;
    } else {
      const remainingIntegerUnits = potentialUnits - acceptedUnits;
      const partialProg = Math.min(1, remainingIntegerUnits / Math.max(1e-9, cycleUnits));
      const overflowCarry = Math.max(0, remainingIntegerUnits - partialProg * cycleUnits);
      nextProgress[animalId] = partialProg;
      nextPremiumProgress[animalId] = premiumShare * partialProg;
      nextProductCarry[animalId] = carryAfterFull + overflowCarry;
    }

    if (producedNow > 0) {
      nextHistory = appendHistory(
        nextHistory,
        createLogItem(
          TransactionType.PRODUCTION,
          `${animal.name} Bakım Hasadı`,
          `+${producedNow} ${PRODUCT_CATALOG[animal.productId].name} ambara eklendi`,
          0,
          safeTime,
        ),
      );
    }
  }

  const nextState: FarmGameState = {
    ...syncedState,
    feedStock: nextStandardFeed,
    premiumFeedStock: nextPremiumFeed,
    products: nextProducts,
    qualityProducts: nextQualityProducts,
    animalProgress: nextProgress,
    animalPremiumProgress: nextPremiumProgress,
    productCarry: nextProductCarry,
    qualityCarry: nextQualityCarry,
    totalProductsProduced: syncedState.totalProductsProduced + producedNow,
    lastTickAt: safeTime,
    history: nextHistory,
    care: nextCare,
    starter:
      syncedState.starter && fastCyclesRemaining !== syncedState.starter.fastCyclesRemaining
        ? { ...syncedState.starter, fastCyclesRemaining }
        : syncedState.starter,
  };

  const pctGain = Math.round(effectiveGain * 100);
  return {
    state: nextState,
    ok: true,
    producedNow,
    message:
      producedNow > 0
        ? `${animal.name} bakımı yapıldı (+%${pctGain}) ve +${producedNow} ürün hasat edildi!`
        : `${animal.name} bakımı yapıldı (+%${pctGain} ilerleme, -${feedCost.toFixed(2)} yem).`,
  };
}

export function buyAnimal(
  state: FarmGameState,
  animalId: AnimalId,
  quantity: number,
  now: number = Date.now(),
): EconomyActionResult {
  const safeQty = Math.floor(quantity);
  if (safeQty <= 0) {
    return { state, ok: false, message: 'Geçerli bir adet seçin.' };
  }

  const animal = ANIMAL_CATALOG[animalId];
  const housing = HOUSING_CATALOG[animal.housingId];
  const usage = getHousingUsage(state)[animal.housingId];
  const slotsNeeded = safeQty * animal.housingSlots;

  if (usage.used + slotsNeeded > usage.capacity) {
    const available = Math.max(0, usage.capacity - usage.used);
    return {
      state,
      ok: false,
      message: `${housing.name} kapasitesi yetersiz (Boş yer: ${available}). Depo Geliştirme bölümünden kapasiteyi artırın.`,
    };
  }

  const totalCost = animal.priceGold * safeQty;
  if (state.gold < totalCost) {
    const missing = totalCost - state.gold;
    return {
      state,
      ok: false,
      message: `Yetersiz oyun altını. ${missing.toLocaleString('tr-TR')} altın daha gerekiyor.`,
    };
  }

  const safeTime = Math.max(state.lastTickAt, now);
  const newInstances: AnimalInstance[] = [];
  for (let i = 0; i < safeQty; i++) {
    newInstances.push(createAnimalInstance(animalId, safeTime, 1));
  }

  const nextRosterList = [...(state.animalRoster[animalId] || []), ...newInstances];

  const nextStarter =
    animal.housingId === HousingType.COOP &&
    state.starter?.enabled &&
    !state.starter.fastBoostActivated
      ? {
          ...state.starter,
          fastBoostActivated: true,
          fastCyclesRemaining: STARTER_CONFIG.fastCyclesCount,
        }
      : state.starter;

  const nextState: FarmGameState = {
    ...state,
    gold: state.gold - totalCost,
    animals: {
      ...state.animals,
      [animalId]: nextRosterList.length,
    },
    animalRoster: {
      ...state.animalRoster,
      [animalId]: nextRosterList,
    },
    discoveredAnimals: addUniqueDiscovery(state.discoveredAnimals, animalId),
    lastTickAt: safeTime,
    starter: nextStarter,
    history: appendHistory(
      state.history,
      createLogItem(
        TransactionType.BUY_ANIMAL,
        `${safeQty}x ${animal.name} Alındı`,
        `${housing.name} bölümüne yerleştirildi`,
        -totalCost,
        safeTime,
      ),
    ),
  };

  return {
    state: nextState,
    ok: true,
    message: `${safeQty} adet ${animal.name} ${housing.name} bölümüne eklendi.`,
  };
}

export function upgradeAnimalInstance(
  state: FarmGameState,
  speciesId: AnimalId,
  instanceId: string,
  now: number = Date.now(),
): EconomyActionResult {
  const roster = state.animalRoster[speciesId] || [];
  const idx = roster.findIndex((item) => item.id === instanceId);
  if (idx === -1) {
    return { state, ok: false, message: 'Seçilen hayvan bulunamadı.' };
  }

  const target = roster[idx];
  if (target.level >= PROGRESSION_CONFIG.maxAnimalLevel) {
    return { state, ok: false, message: 'Bu hayvan zaten maksimum seviyede.' };
  }

  const cost = getAnimalUpgradeCost(speciesId, target.level);
  if (state.gold < cost) {
    return {
      state,
      ok: false,
      message: `Yetersiz oyun altını. ${(cost - state.gold).toLocaleString('tr-TR')} altın daha gerekiyor.`,
    };
  }

  const nextLevel = target.level + 1;
  const updatedList = [...roster];
  updatedList[idx] = { ...target, level: nextLevel };
  const safeTime = Math.max(state.lastTickAt, now);
  const animal = ANIMAL_CATALOG[speciesId];

  const nextState: FarmGameState = {
    ...state,
    gold: state.gold - cost,
    animalRoster: {
      ...state.animalRoster,
      [speciesId]: updatedList,
    },
    lastTickAt: safeTime,
    starter: state.starter?.enabled
      ? { ...state.starter, upgradedAnimalCount: state.starter.upgradedAnimalCount + 1 }
      : state.starter,
    history: appendHistory(
      state.history,
      createLogItem(
        TransactionType.UPGRADE_ANIMAL,
        `${animal.name} · Sv.${nextLevel}`,
        `Üretim ve kalite verimi artırıldı`,
        -cost,
        safeTime,
      ),
    ),
  };

  return {
    state: nextState,
    ok: true,
    message: `${animal.name} #${idx + 1} Seviye ${nextLevel} oldu!`,
  };
}

export function buyFeed(
  state: FarmGameState,
  units: number,
  nowOrQuality: number | FeedQuality = Date.now(),
  maybeNow?: number,
): EconomyActionResult {
  const quality: FeedQuality = typeof nowOrQuality === 'string' ? nowOrQuality : 'standard';
  const now = typeof nowOrQuality === 'number' ? nowOrQuality : maybeNow ?? Date.now();

  const safeUnits = Math.floor(units);
  if (safeUnits <= 0) {
    return { state, ok: false, message: 'Geçerli bir yem miktarı seçin.' };
  }

  const feedCapacity = getUpgradeCapacity(
    UpgradeId.FEED_STORAGE,
    state.upgrades[UpgradeId.FEED_STORAGE] || 1,
    state.farmExpansionLevel || 1,
  );
  const totalCurrentFeed = getTotalFeedStock(state);
  const freeSpace = Math.max(0, Math.floor(feedCapacity - totalCurrentFeed));
  if (freeSpace <= 0) {
    return {
      state,
      ok: false,
      message: 'Yem Ambarı tamamen dolu. Depo Geliştirme bölümünden kapasiteyi artırın.',
    };
  }

  const actualUnits = Math.min(safeUnits, freeSpace);
  const unitPrice =
    quality === 'premium'
      ? GAME_BALANCE_CONFIG.premiumFeedUnitPriceGold
      : GAME_BALANCE_CONFIG.feedUnitPriceGold;
  const totalCost = actualUnits * unitPrice;

  if (state.gold < totalCost) {
    const missing = totalCost - state.gold;
    return {
      state,
      ok: false,
      message: `Yetersiz oyun altını. ${missing.toLocaleString('tr-TR')} altın daha gerekiyor.`,
    };
  }

  const safeTime = Math.max(state.lastTickAt, now);
  const label = quality === 'premium' ? 'Kaliteli Yem' : 'Normal Yem';

  const nextState: FarmGameState = {
    ...state,
    gold: state.gold - totalCost,
    feedStock:
      quality === 'standard'
        ? roundTo2(Math.min(feedCapacity - state.premiumFeedStock, state.feedStock + actualUnits))
        : state.feedStock,
    premiumFeedStock:
      quality === 'premium'
        ? roundTo2(Math.min(feedCapacity - state.feedStock, state.premiumFeedStock + actualUnits))
        : state.premiumFeedStock,
    lastTickAt: safeTime,
    starter: state.starter?.enabled
      ? { ...state.starter, feedBoughtUnits: state.starter.feedBoughtUnits + actualUnits }
      : state.starter,
    history: appendHistory(
      state.history,
      createLogItem(
        TransactionType.BUY_FEED,
        `${actualUnits} Birim ${label} Alındı`,
        `Yem Ambarına +${actualUnits} birim eklendi`,
        -totalCost,
        safeTime,
      ),
    ),
  };

  return {
    state: nextState,
    ok: true,
    message: `${actualUnits} birim ${label} Yem Ambarına eklendi.`,
  };
}

export function setFeedPreference(
  state: FarmGameState,
  preference: FeedQuality,
  now: number = Date.now(),
): EconomyActionResult {
  const safeTime = Math.max(state.lastTickAt, now);
  const label = preference === 'premium' ? 'Kaliteli Yem' : 'Normal Yem';
  return {
    state: {
      ...state,
      feedPreference: preference,
      lastTickAt: safeTime,
    },
    ok: true,
    message: `Aktif yem tercihi ${label} olarak ayarlandı.`,
  };
}

export function sellProduct(
  state: FarmGameState,
  productId: ProductId,
  quantity: number,
  nowOrQuality: number | ProductQuality = Date.now(),
  maybeNow?: number,
): EconomyActionResult {
  const quality: ProductQuality = typeof nowOrQuality === 'string' ? nowOrQuality : 'standard';
  const now = typeof nowOrQuality === 'number' ? nowOrQuality : maybeNow ?? Date.now();

  const safeQty = Math.floor(quantity);
  const product = PRODUCT_CATALOG[productId];
  const stockMap = quality === 'quality' ? state.qualityProducts : state.products;
  const available = stockMap[productId] || 0;

  if (safeQty <= 0) {
    return { state, ok: false, message: 'Satılacak miktar seçin.' };
  }
  if (available < safeQty) {
    return { state, ok: false, message: `Ambarda yeterli ${product.name} yok.` };
  }

  const unitPrice = quality === 'quality' ? getQualityProductPrice(productId) : product.priceGold;
  const earned = safeQty * unitPrice;
  const safeTime = Math.max(state.lastTickAt, now);
  const qualityLabel = quality === 'quality' ? 'Kaliteli ' : '';

  const nextState: FarmGameState = {
    ...state,
    gold: state.gold + earned,
    products:
      quality === 'standard'
        ? { ...state.products, [productId]: available - safeQty }
        : state.products,
    qualityProducts:
      quality === 'quality'
        ? { ...state.qualityProducts, [productId]: available - safeQty }
        : state.qualityProducts,
    totalProductsSold: state.totalProductsSold + safeQty,
    totalGoldEarned: state.totalGoldEarned + earned,
    lastTickAt: safeTime,
    history: appendHistory(
      state.history,
      createLogItem(
        TransactionType.SELL_PRODUCT,
        `${safeQty} ${product.unit} ${qualityLabel}${product.name} Satıldı`,
        `Üretim Ambarından +${earned.toLocaleString('tr-TR')} Altın`,
        earned,
        safeTime,
      ),
    ),
  };

  return {
    state: nextState,
    ok: true,
    message: `${safeQty} ${product.unit} ${qualityLabel}${product.name} satıldı (+${earned.toLocaleString('tr-TR')} Altın).`,
  };
}

export function sellAllProducts(
  state: FarmGameState,
  now: number = Date.now(),
): EconomyActionResult {
  let totalUnits = 0;
  let totalGold = 0;
  const clearedProducts = createZeroRecord(Object.values(ProductId));
  const clearedQualityProducts = createZeroRecord(Object.values(ProductId));

  for (const product of Object.values(PRODUCT_CATALOG)) {
    const stdQty = state.products[product.id] || 0;
    const qualQty = state.qualityProducts[product.id] || 0;
    if (stdQty > 0) {
      totalUnits += stdQty;
      totalGold += stdQty * product.priceGold;
    }
    if (qualQty > 0) {
      totalUnits += qualQty;
      totalGold += qualQty * getQualityProductPrice(product.id);
    }
  }

  if (totalUnits === 0) {
    return { state, ok: false, message: 'Üretim Ambarında satılacak ürün bulunmuyor.' };
  }

  const safeTime = Math.max(state.lastTickAt, now);
  const nextState: FarmGameState = {
    ...state,
    gold: state.gold + totalGold,
    products: clearedProducts,
    qualityProducts: clearedQualityProducts,
    totalProductsSold: state.totalProductsSold + totalUnits,
    totalGoldEarned: state.totalGoldEarned + totalGold,
    lastTickAt: safeTime,
    history: appendHistory(
      state.history,
      createLogItem(
        TransactionType.SELL_PRODUCT,
        `Tüm Ambar Satıldı (${totalUnits} ürün)`,
        `+${totalGold.toLocaleString('tr-TR')} Oyun Altını kazanıldı`,
        totalGold,
        safeTime,
      ),
    ),
  };

  return {
    state: nextState,
    ok: true,
    message: `Ambarındaki ${totalUnits} ürün satıldı (+${totalGold.toLocaleString('tr-TR')} Altın).`,
  };
}

export function craftDeliProduct(
  state: FarmGameState,
  recipeId: DeliProductId,
  batches: number,
  nowOrQuality: number | ProductQuality = Date.now(),
  maybeNow?: number,
): EconomyActionResult {
  const quality: ProductQuality = typeof nowOrQuality === 'string' ? nowOrQuality : 'standard';
  const now = typeof nowOrQuality === 'number' ? nowOrQuality : maybeNow ?? Date.now();

  const safeBatches = Math.floor(batches);
  if (safeBatches <= 0) {
    return { state, ok: false, message: 'Üretilecek adet seçin.' };
  }

  const recipe = DELI_RECIPES[recipeId];
  const inputProduct = PRODUCT_CATALOG[recipe.inputProductId];
  const requiredInput = recipe.inputAmount * safeBatches;
  const sourceStock = quality === 'quality' ? state.qualityProducts : state.products;
  const availableInput = sourceStock[recipe.inputProductId] || 0;

  const qualityLabel = quality === 'quality' ? 'Kaliteli ' : '';
  if (availableInput < requiredInput) {
    return {
      state,
      ok: false,
      message: `Yetersiz ${qualityLabel}${inputProduct.name}. ${requiredInput} ${inputProduct.unit} gerekiyor.`,
    };
  }

  const safeTime = Math.max(state.lastTickAt, now);
  const nextState: FarmGameState = {
    ...state,
    products:
      quality === 'standard'
        ? { ...state.products, [recipe.inputProductId]: availableInput - requiredInput }
        : state.products,
    qualityProducts:
      quality === 'quality'
        ? { ...state.qualityProducts, [recipe.inputProductId]: availableInput - requiredInput }
        : state.qualityProducts,
    deliStock:
      quality === 'standard'
        ? { ...state.deliStock, [recipeId]: (state.deliStock[recipeId] || 0) + safeBatches }
        : state.deliStock,
    qualityDeliStock:
      quality === 'quality'
        ? {
            ...state.qualityDeliStock,
            [recipeId]: (state.qualityDeliStock[recipeId] || 0) + safeBatches,
          }
        : state.qualityDeliStock,
    discoveredDeli: addUniqueDiscovery(state.discoveredDeli, recipeId),
    lastTickAt: safeTime,
    history: appendHistory(
      state.history,
      createLogItem(
        TransactionType.CRAFT_DELI,
        `${safeBatches}x ${qualityLabel}${recipe.name} Hazırlandı`,
        `${requiredInput} ${inputProduct.unit} ${qualityLabel}${inputProduct.name} işlendi`,
        0,
        safeTime,
      ),
    ),
  };

  return {
    state: nextState,
    ok: true,
    message: `${safeBatches} adet ${qualityLabel}${recipe.name} Şarküteri tezgahına hazırlandı.`,
  };
}

export interface DeliBatchCraftInput {
  recipeId: DeliProductId;
  batches: number;
  quality?: ProductQuality;
}

export interface DeliBatchCraftedItem {
  recipeId: DeliProductId;
  batches: number;
  quality: ProductQuality;
}

export function craftDeliBatch(
  state: FarmGameState,
  items: DeliBatchCraftInput[],
  now: number = Date.now(),
): EconomyActionResult & { craftedItems: DeliBatchCraftedItem[] } {
  const merged = new Map<string, DeliBatchCraftedItem>();

  for (const rawItem of items) {
    const safeBatches = Math.floor(rawItem.batches);
    if (!Number.isFinite(safeBatches) || safeBatches <= 0) {
      continue;
    }
    const quality: ProductQuality = rawItem.quality === 'quality' ? 'quality' : 'standard';
    const recipe = DELI_RECIPES[rawItem.recipeId];
    if (!recipe) {
      continue;
    }
    const key = `${rawItem.recipeId}:${quality}`;
    const existing = merged.get(key);
    if (existing) {
      existing.batches += safeBatches;
    } else {
      merged.set(key, {
        recipeId: rawItem.recipeId,
        batches: safeBatches,
        quality,
      });
    }
  }

  const normalizedItems = Array.from(merged.values());
  if (normalizedItems.length === 0) {
    return {
      state,
      ok: false,
      message: 'Üretilecek en az 1 hazır tarif seçin.',
      craftedItems: [],
    };
  }

  // Sum raw material needs atomically per (productId, quality)
  const requiredRaw = new Map<string, { productId: ProductId; quality: ProductQuality; amount: number }>();
  for (const item of normalizedItems) {
    const recipe = DELI_RECIPES[item.recipeId];
    const rawKey = `${recipe.inputProductId}:${item.quality}`;
    const prev = requiredRaw.get(rawKey);
    const needed = recipe.inputAmount * item.batches;
    if (prev) {
      prev.amount += needed;
    } else {
      requiredRaw.set(rawKey, {
        productId: recipe.inputProductId,
        quality: item.quality,
        amount: needed,
      });
    }
  }

  for (const req of requiredRaw.values()) {
    const pool = req.quality === 'quality' ? state.qualityProducts : state.products;
    const available = pool[req.productId] || 0;
    if (available < req.amount) {
      const prod = PRODUCT_CATALOG[req.productId];
      const qLabel = req.quality === 'quality' ? 'Kaliteli ' : '';
      return {
        state,
        ok: false,
        message: `Yetersiz ${qLabel}${prod.name}. ${req.amount} ${prod.unit} gerekiyor.`,
        craftedItems: [],
      };
    }
  }

  const nextProducts = { ...state.products };
  const nextQualityProducts = { ...state.qualityProducts };
  for (const req of requiredRaw.values()) {
    if (req.quality === 'quality') {
      nextQualityProducts[req.productId] = Math.max(
        0,
        (nextQualityProducts[req.productId] || 0) - req.amount,
      );
    } else {
      nextProducts[req.productId] = Math.max(0, (nextProducts[req.productId] || 0) - req.amount);
    }
  }

  const nextDeliStock = { ...state.deliStock };
  const nextQualityDeliStock = { ...state.qualityDeliStock };
  let nextDiscoveredDeli = state.discoveredDeli;
  let totalBatches = 0;

  for (const item of normalizedItems) {
    totalBatches += item.batches;
    if (item.quality === 'quality') {
      nextQualityDeliStock[item.recipeId] =
        (nextQualityDeliStock[item.recipeId] || 0) + item.batches;
    } else {
      nextDeliStock[item.recipeId] = (nextDeliStock[item.recipeId] || 0) + item.batches;
    }
    nextDiscoveredDeli = addUniqueDiscovery(nextDiscoveredDeli, item.recipeId);
  }

  const safeTime = Math.max(state.lastTickAt, now);
  const summaryDetail = normalizedItems
    .map((item) => {
      const recipe = DELI_RECIPES[item.recipeId];
      const qLabel = item.quality === 'quality' ? 'Kaliteli ' : '';
      return `${item.batches}x ${qLabel}${recipe.name}`;
    })
    .join(', ');

  const nextState: FarmGameState = {
    ...state,
    products: nextProducts,
    qualityProducts: nextQualityProducts,
    deliStock: nextDeliStock,
    qualityDeliStock: nextQualityDeliStock,
    discoveredDeli: nextDiscoveredDeli,
    lastTickAt: safeTime,
    history: appendHistory(
      state.history,
      createLogItem(
        TransactionType.CRAFT_DELI,
        normalizedItems.length === 1
          ? `${totalBatches}x ${normalizedItems[0].quality === 'quality' ? 'Kaliteli ' : ''}${DELI_RECIPES[normalizedItems[0].recipeId].name} Hazırlandı`
          : `Toplu Şarküteri Üretimi (${totalBatches} ürün)`,
        summaryDetail,
        0,
        safeTime,
      ),
    ),
  };

  return {
    state: nextState,
    ok: true,
    message: `${totalBatches} adet şarküteri ürünü tezgaha hazırlandı.`,
    craftedItems: normalizedItems,
  };
}

export function sellDeliProduct(
  state: FarmGameState,
  recipeId: DeliProductId,
  quantity: number,
  nowOrQuality: number | ProductQuality = Date.now(),
  maybeNow?: number,
): EconomyActionResult {
  const quality: ProductQuality = typeof nowOrQuality === 'string' ? nowOrQuality : 'standard';
  const now = typeof nowOrQuality === 'number' ? nowOrQuality : maybeNow ?? Date.now();

  const safeQty = Math.floor(quantity);
  const recipe = DELI_RECIPES[recipeId];
  const stockMap = quality === 'quality' ? state.qualityDeliStock : state.deliStock;
  const available = stockMap[recipeId] || 0;

  if (safeQty <= 0) {
    return { state, ok: false, message: 'Satılacak adet seçin.' };
  }
  if (available < safeQty) {
    return { state, ok: false, message: `Tezgahta yeterli ${recipe.name} yok.` };
  }

  const unitPrice = quality === 'quality' ? getQualityDeliPrice(recipeId) : recipe.sellPriceGold;
  const earned = safeQty * unitPrice;
  const safeTime = Math.max(state.lastTickAt, now);
  const qualityLabel = quality === 'quality' ? 'Kaliteli ' : '';

  const nextState: FarmGameState = {
    ...state,
    gold: state.gold + earned,
    deliStock:
      quality === 'standard'
        ? { ...state.deliStock, [recipeId]: available - safeQty }
        : state.deliStock,
    qualityDeliStock:
      quality === 'quality'
        ? { ...state.qualityDeliStock, [recipeId]: available - safeQty }
        : state.qualityDeliStock,
    totalProductsSold: state.totalProductsSold + safeQty,
    totalGoldEarned: state.totalGoldEarned + earned,
    lastTickAt: safeTime,
    history: appendHistory(
      state.history,
      createLogItem(
        TransactionType.SELL_DELI,
        `${safeQty}x ${qualityLabel}${recipe.name} Satıldı`,
        `Şarküteriden +${earned.toLocaleString('tr-TR')} Altın`,
        earned,
        safeTime,
      ),
    ),
  };

  return {
    state: nextState,
    ok: true,
    message: `${safeQty} adet ${qualityLabel}${recipe.name} satıldı (+${earned.toLocaleString('tr-TR')} Altın).`,
  };
}

export function sellAllDeliProducts(
  state: FarmGameState,
  now: number = Date.now(),
): EconomyActionResult {
  let totalCount = 0;
  let totalGold = 0;
  const clearedDeli = createZeroRecord(Object.values(DeliProductId));
  const clearedQualityDeli = createZeroRecord(Object.values(DeliProductId));

  for (const recipe of Object.values(DELI_RECIPES)) {
    const qty = state.deliStock[recipe.id] || 0;
    const qualQty = state.qualityDeliStock[recipe.id] || 0;
    if (qty > 0) {
      totalCount += qty;
      totalGold += qty * recipe.sellPriceGold;
    }
    if (qualQty > 0) {
      totalCount += qualQty;
      totalGold += qualQty * getQualityDeliPrice(recipe.id);
    }
  }

  if (totalCount === 0) {
    return { state, ok: false, message: 'Şarküteri tezgahında satılacak ürün yok.' };
  }

  const safeTime = Math.max(state.lastTickAt, now);
  const nextState: FarmGameState = {
    ...state,
    gold: state.gold + totalGold,
    deliStock: clearedDeli,
    qualityDeliStock: clearedQualityDeli,
    totalProductsSold: state.totalProductsSold + totalCount,
    totalGoldEarned: state.totalGoldEarned + totalGold,
    lastTickAt: safeTime,
    history: appendHistory(
      state.history,
      createLogItem(
        TransactionType.SELL_DELI,
        `Şarküteri Tezgahı Satıldı (${totalCount} ürün)`,
        `+${totalGold.toLocaleString('tr-TR')} Oyun Altını kazanıldı`,
        totalGold,
        safeTime,
      ),
    ),
  };

  return {
    state: nextState,
    ok: true,
    message: `Şarküteriden ${totalCount} ürün satıldı (+${totalGold.toLocaleString('tr-TR')} Altın).`,
  };
}

export function purchaseUpgrade(
  state: FarmGameState,
  upgradeId: UpgradeId,
  now: number = Date.now(),
): EconomyActionResult {
  const def = UPGRADE_CATALOG[upgradeId];
  const expansionLevel = state.farmExpansionLevel || 1;
  const maxLevel = getEffectiveMaxUpgradeLevel(upgradeId, expansionLevel);
  const defaultLevel = def.startsLocked ? 0 : 1;
  const currentLevel = state.upgrades[upgradeId] ?? defaultLevel;

  if (currentLevel >= maxLevel) {
    return {
      state,
      ok: false,
      message: `${def.name} mevcut arazi seviyesinde maksimumda.`,
    };
  }

  const cost = getUpgradeNextCost(upgradeId, currentLevel);
  if (state.gold < cost) {
    return {
      state,
      ok: false,
      message: `Yetersiz oyun altını. ${(cost - state.gold).toLocaleString('tr-TR')} altın daha gerekiyor.`,
    };
  }

  const nextLevel = currentLevel + 1;
  const nextCap = getUpgradeCapacity(upgradeId, nextLevel, expansionLevel);
  const safeTime = Math.max(state.lastTickAt, now);

  const nextState: FarmGameState = {
    ...state,
    gold: state.gold - cost,
    upgrades: {
      ...state.upgrades,
      [upgradeId]: nextLevel,
    },
    lastTickAt: safeTime,
    history: appendHistory(
      state.history,
      createLogItem(
        TransactionType.UPGRADE_BUILDING,
        `${def.name} · Sv.${nextLevel}`,
        `Yeni kapasite: ${nextCap}`,
        -cost,
        safeTime,
      ),
    ),
  };

  return {
    state: nextState,
    ok: true,
    message: `${def.name} Seviye ${nextLevel} oldu (Kapasite: ${nextCap}).`,
  };
}

export function startBreeding(
  state: FarmGameState,
  speciesId: AnimalId,
  now: number = Date.now(),
): EconomyActionResult {
  const nurseryLevel = state.upgrades[UpgradeId.NURSERY_CAPACITY] || 0;
  const nurseryCap = getUpgradeCapacity(UpgradeId.NURSERY_CAPACITY, nurseryLevel);
  if (nurseryCap <= 0) {
    return {
      state,
      ok: false,
      message: 'Önce Depo Geliştirme ekranından Yetiştiricilik Alanını açın.',
    };
  }

  if (state.offspring.length >= nurseryCap) {
    return {
      state,
      ok: false,
      message: `Yetiştiricilik Alanı dolu (${state.offspring.length}/${nurseryCap}).`,
    };
  }

  const animal = ANIMAL_CATALOG[speciesId];
  const eff = getSpeciesEfficiency(state, speciesId, 0);
  if (eff.breedingReadyCount < 2) {
    return {
      state,
      ok: false,
      message: `${animal.name} üretimi için en az 2 yetişkin (${getLifeStageLabel('adult')}+) hayvan gerekiyor.`,
    };
  }

  const cost = getBreedingCost(speciesId);
  if (state.gold < cost) {
    return {
      state,
      ok: false,
      message: `Yetersiz oyun altını. ${(cost - state.gold).toLocaleString('tr-TR')} altın daha gerekiyor.`,
    };
  }

  const safeTime = Math.max(state.lastTickAt, now);
  const durationSeconds = getBreedingDurationSeconds(speciesId, state.farmExpansionLevel || 1);
  const newOffspring: BreedingOffspring = {
    id: `offspring-${speciesId}-${safeTime}-${Math.random().toString(36).slice(2, 7)}`,
    speciesId,
    startedAt: safeTime,
    durationSeconds,
    progress: 0,
    inheritedLevel: eff.inheritedOffspringLevel,
  };

  const nextState: FarmGameState = {
    ...state,
    gold: state.gold - cost,
    offspring: [...state.offspring, newOffspring],
    lastTickAt: safeTime,
    history: appendHistory(
      state.history,
      createLogItem(
        TransactionType.BREED_ANIMAL,
        `${animal.name} Yavrusu Başlatıldı`,
        `Büyüme süresi: ${formatCycleDuration(durationSeconds)} (Sv.${newOffspring.inheritedLevel})`,
        -cost,
        safeTime,
      ),
    ),
  };

  return {
    state: nextState,
    ok: true,
    message: `${animal.name} yavrusu büyütme alanına alındı (${formatCycleDuration(durationSeconds)}).`,
  };
}

export function collectOffspring(
  state: FarmGameState,
  offspringId: string,
  now: number = Date.now(),
): EconomyActionResult {
  const idx = state.offspring.findIndex((o) => o.id === offspringId);
  if (idx === -1) {
    return { state, ok: false, message: 'Yavru kaydı bulunamadı.' };
  }

  const target = state.offspring[idx];
  if (target.progress < 1 - 1e-9) {
    return { state, ok: false, message: 'Yavru henüz büyümesini tamamlamadı.' };
  }

  const animal = ANIMAL_CATALOG[target.speciesId];
  const housing = HOUSING_CATALOG[animal.housingId];
  const usage = getHousingUsage(state)[animal.housingId];
  if (usage.used + animal.housingSlots > usage.capacity) {
    return {
      state,
      ok: false,
      message: `${housing.name} kapasitesi dolu. Yavruyu çiftliğe katmak için yer açın veya barınağı genişletin.`,
    };
  }

  const safeTime = Math.max(state.lastTickAt, now);
  const newInstance = createAnimalInstance(target.speciesId, safeTime, target.inheritedLevel);
  const nextRosterList = [...(state.animalRoster[target.speciesId] || []), newInstance];
  const nextOffspring = state.offspring.filter((o) => o.id !== offspringId);

  const nextState: FarmGameState = {
    ...state,
    animals: {
      ...state.animals,
      [target.speciesId]: nextRosterList.length,
    },
    animalRoster: {
      ...state.animalRoster,
      [target.speciesId]: nextRosterList,
    },
    offspring: nextOffspring,
    discoveredAnimals: addUniqueDiscovery(state.discoveredAnimals, target.speciesId),
    lastTickAt: safeTime,
    history: appendHistory(
      state.history,
      createLogItem(
        TransactionType.COLLECT_OFFSPRING,
        `Yeni ${animal.name} Çiftliğe Katıldı`,
        `Yetiştiricilikten Sv.${newInstance.level} olarak ${housing.name} bölümüne eklendi`,
        0,
        safeTime,
      ),
    ),
  };

  return {
    state: nextState,
    ok: true,
    message: `Büyüyen ${animal.name} (Sv.${newInstance.level}) ${housing.name} bölümüne katıldı!`,
  };
}

export function expandFarm(
  state: FarmGameState,
  now: number = Date.now(),
): EconomyActionResult {
  const currentLevel = state.farmExpansionLevel || 1;
  if (currentLevel >= FARM_EXPANSION_TIERS.length) {
    return { state, ok: false, message: 'Çiftlik arazisi zaten maksimum genişlikte.' };
  }

  const nextTier = FARM_EXPANSION_TIERS[currentLevel];
  if (state.gold < nextTier.costGold) {
    return {
      state,
      ok: false,
      message: `Yetersiz oyun altını. ${(nextTier.costGold - state.gold).toLocaleString('tr-TR')} altın daha gerekiyor.`,
    };
  }

  const safeTime = Math.max(state.lastTickAt, now);
  const nextState: FarmGameState = {
    ...state,
    gold: state.gold - nextTier.costGold,
    farmExpansionLevel: nextTier.level,
    lastTickAt: safeTime,
    history: appendHistory(
      state.history,
      createLogItem(
        TransactionType.EXPAND_FARM,
        `Arazi Genişlemesi: ${nextTier.name}`,
        `Yeni maksimum seviye: Sv.${nextTier.maxUpgradeLevel}`,
        -nextTier.costGold,
        safeTime,
      ),
    ),
  };

  return {
    state: nextState,
    ok: true,
    message: `Çiftlik genişletildi: ${nextTier.name}!`,
  };
}

export function computeEconomyMetrics(state: FarmGameState): EconomyMetrics {
  const expansionLevel = state.farmExpansionLevel || 1;
  const expansionTier = getFarmExpansionTier(expansionLevel);
  const housingUsage = getHousingUsage(state);
  const feedCapacity = getUpgradeCapacity(
    UpgradeId.FEED_STORAGE,
    state.upgrades[UpgradeId.FEED_STORAGE] || 1,
    expansionLevel,
  );
  const warehouseCapacity = getUpgradeCapacity(
    UpgradeId.WAREHOUSE_STORAGE,
    state.upgrades[UpgradeId.WAREHOUSE_STORAGE] || 1,
    expansionLevel,
  );
  const nurseryCapacity = getUpgradeCapacity(
    UpgradeId.NURSERY_CAPACITY,
    state.upgrades[UpgradeId.NURSERY_CAPACITY] || 0,
    expansionLevel,
  );

  const warehouseUsed = getTotalWarehouseUsed(state.products, state.qualityProducts);
  const totalFeedStock = getTotalFeedStock(state);

  const activeFeedType: FeedQuality =
    state.feedPreference === 'premium' && state.premiumFeedStock > 0 ? 'premium' : 'standard';
  const premiumShare = activeFeedType === 'premium' ? 1 : 0;

  let totalAnimals = 0;
  let feedPerHour = 0;
  let grossGoldPerHour = 0;

  for (const animal of ANIMAL_LIST) {
    const count = state.animals[animal.id] || 0;
    if (count > 0) {
      totalAnimals += count;
      const effectiveCycleSeconds = getEffectiveAnimalCycleSeconds(state, animal.id);
      const cyclesPerHour = 3600 / effectiveCycleSeconds;
      feedPerHour += count * animal.feedPerCycle * cyclesPerHour;

      const product = PRODUCT_CATALOG[animal.productId];
      const eff = getSpeciesEfficiency(state, animal.id, premiumShare);
      const weightedPrice =
        product.priceGold * (1 - eff.qualityChance) +
        getQualityProductPrice(animal.productId) * eff.qualityChance;

      grossGoldPerHour +=
        count * animal.productAmountPerCycle * eff.yieldMultiplier * cyclesPerHour * weightedPrice;
    }
  }

  const rawFeedPerHour = feedPerHour;
  const rawGrossGoldPerHour = grossGoldPerHour;
  const activeFeedUnitCost =
    activeFeedType === 'premium'
      ? GAME_BALANCE_CONFIG.premiumFeedUnitPriceGold
      : GAME_BALANCE_CONFIG.feedUnitPriceGold;
  const rawNetGoldPerHour = rawGrossGoldPerHour - rawFeedPerHour * activeFeedUnitCost;

  feedPerHour = roundTo2(rawFeedPerHour);
  grossGoldPerHour = roundTo2(rawGrossGoldPerHour);
  const netGoldPerHour = roundTo2(rawNetGoldPerHour);

  const hasAvailablePreferredFeed =
    state.feedPreference === 'premium'
      ? state.premiumFeedStock > 0 || state.feedStock > 0
      : state.feedStock > 0;

  const pauseReason: EconomyMetrics['pauseReason'] =
    totalAnimals <= 0
      ? 'no_animals'
      : !hasAvailablePreferredFeed
        ? 'no_feed'
        : warehouseUsed >= warehouseCapacity
          ? 'warehouse_full'
          : null;

  const feedPerSecond = rawFeedPerHour / 3600;
  const usableFeedStock =
    state.feedPreference === 'premium' ? totalFeedStock : state.feedStock;
  const estimatedFeedSecondsLeft =
    totalAnimals > 0 && feedPerSecond > 0 ? Math.floor(usableFeedStock / feedPerSecond) : null;

  let warehouseTotalValueGold = 0;
  for (const product of Object.values(PRODUCT_CATALOG)) {
    warehouseTotalValueGold += (state.products[product.id] || 0) * product.priceGold;
    warehouseTotalValueGold +=
      (state.qualityProducts[product.id] || 0) * getQualityProductPrice(product.id);
  }

  let deliTotalValueGold = 0;
  for (const recipe of Object.values(DELI_RECIPES)) {
    deliTotalValueGold += (state.deliStock[recipe.id] || 0) * recipe.sellPriceGold;
    deliTotalValueGold +=
      (state.qualityDeliStock[recipe.id] || 0) * getQualityDeliPrice(recipe.id);
  }

  const readyOffspringCount = state.offspring.filter((o) => o.progress >= 1 - 1e-9).length;

  return {
    totalAnimals,
    isProducing: pauseReason === null,
    pauseReason,
    activeFeedType,
    usableFeedStock,
    totalFeedStock,
    feedPerHour,
    feedCapacity,
    warehouseUsed,
    warehouseCapacity,
    warehouseTotalValueGold,
    deliTotalValueGold,
    estimatedFeedSecondsLeft,
    housingUsage,
    nurseryUsed: state.offspring.length,
    nurseryCapacity,
    readyOffspringCount,
    effectiveMaxUpgradeLevel: expansionTier.maxUpgradeLevel,
    farmExpansionMultiplier: expansionTier.capacityMultiplier,
    grossGoldPerHour,
    netGoldPerHour,
  };
}

export function formatDuration(seconds: number | null): string {
  if (seconds === null) {
    return '—';
  }
  if (seconds <= 0) {
    return '0 sn';
  }
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;

  if (hours > 0) {
    return `${hours} sa ${minutes} dk`;
  }
  if (minutes > 0) {
    return `${minutes} dk ${secs} sn`;
  }
  return `${secs} sn`;
}

export function formatCycleDuration(seconds: number): string {
  const safeSeconds = Math.max(1, Math.round(seconds));
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const secs = safeSeconds % 60;

  if (hours > 0 && minutes > 0) {
    return `${hours} sa ${minutes} dk`;
  }
  if (hours > 0) {
    return `${hours} sa`;
  }
  if (minutes > 0) {
    return `${minutes} dk`;
  }
  return `${secs} sn`;
}
