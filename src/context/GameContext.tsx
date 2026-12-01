import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ACHIEVEMENT_LIST,
  AchievementActionDeltas,
  evaluateAchievements,
  getAchievementViewModels,
} from '../economy/achievements';
import { GAME_BALANCE_CONFIG, PRODUCT_CATALOG } from '../economy/config';
import { compute7DayEconomySummary, recordGoldTransaction } from '../economy/economyStats';
import {
  advanceSimulation,
  buyAnimal as engineBuyAnimal,
  buyFeed as engineBuyFeed,
  careForSpecies as engineCareForSpecies,
  collectOffspring as engineCollectOffspring,
  computeEconomyMetrics,
  craftDeliProduct as engineCraftDeli,
  craftDeliBatch as engineCraftDeliBatch,
  DeliBatchCraftInput,
  expandFarm as engineExpandFarm,
  getQualityProductPrice,
  getTotalFeedStock,
  purchaseUpgrade as enginePurchaseUpgrade,
  sellAllDeliProducts as engineSellAllDeli,
  sellAllProducts as engineSellAllProducts,
  sellDeliProduct as engineSellDeli,
  sellProduct as engineSellProduct,
  setFeedPreference as engineSetFeedPreference,
  startBreeding as engineStartBreeding,
  upgradeAnimalInstance as engineUpgradeAnimal,
} from '../economy/engine';
import {
  AnimalCareSpeciesStatus,
  getAnimalCareSpeciesStatus,
  syncAnimalCarePeriod,
} from '../economy/animalCare';
import {
  DeliOrderStatusSummary,
  fulfillDeliOrder as engineFulfillDeliOrder,
  getDeliOrderStatus,
  rerollDeliOrders as engineRerollDeliOrders,
  syncDeliOrdersPeriod,
} from '../economy/deliOrders';
import {
  claimFarmMilestone as engineClaimFarmMilestone,
  getClaimableMilestoneCount,
  getFarmMilestoneViewModels,
  isStarterGuideCompletedOrClosed,
} from '../economy/milestones';
import {
  computeFarmerLevelProgress,
  equipFarmerCosmetic,
  getCosmeticById,
  getEquippedDecorationIds,
  getRewardForLevel,
  grantFarmerXp,
  unequipFarmerCosmetic,
} from '../economy/farmerProfile';
import {
  QuestActionDeltas,
  advanceQuestsProgress,
  claimDailyBonus as engineClaimDailyBonus,
  claimQuestReward as engineClaimQuestReward,
  getClaimableQuestBadgeCount,
  syncQuestsPeriod,
} from '../economy/quests';
import {
  claimStarterStepReward,
  dismissStarterGuide,
  getStarterStepViewModels,
} from '../economy/starter';
import {
  buildAdCollectionViewModels,
  equipAdArtifact as engineEquipAdArtifact,
  findNextLockedAdArtifact,
  getAdArtifactById,
  NextAdArtifactProgress,
  unequipAdArtifact as engineUnequipAdArtifact,
} from '../economy/adCollection';
import {
  createDevArtifactSandboxState,
  DevArtifactSandboxState,
  equipInDevArtifactSandbox,
  setDevSandboxAdsCount,
  unequipInDevArtifactSandbox,
} from '../economy/devArtifactSandbox';
import {
  claimRewardedAdReward,
  getRewardedAdStatus,
  RewardedAdStatus,
  syncRewardedAdPeriod,
} from '../economy/rewardedAds';
import {
  getPlacedSceneItems,
  getUnlockedPlaceableItemIds,
  PlacedSceneItem,
} from '../economy/scenePlacement';
import {
  getRewardedAdAvailability,
  prepareRewardedAd,
  RewardedAdAvailability,
  showRewardedAd,
} from '../services/ads';
import { playTone } from '../services/sound';
import {
  clearGameState,
  exportGameStateJson,
  importGameStateJson,
  loadGameState,
  saveGameState,
} from '../services/storage';
import {
  AchievementDefinition,
  AchievementId,
  AchievementViewModel,
  AdArtifactDefinition,
  AdArtifactId,
  AdArtifactSlot,
  AdArtifactViewModel,
  AnimalId,
  DeliProductId,
  EconomyCategory,
  EconomyMetrics,
  EconomyStatsSummary,
  FarmerCosmeticItem,
  FarmerCosmeticKind,
  FarmerLevelProgress,
  FarmerLevelReward,
  FarmerXpActionType,
  FarmGameState,
  FarmMilestoneId,
  FarmMilestoneViewModel,
  FeedQuality,
  HousingType,
  PlaceableSceneItemId,
  ProductId,
  ProductQuality,
  StarterStepId,
  StarterStepViewModel,
  TabId,
  ThemeMode,
  UpgradeId,
} from '../types/game';

interface ToastNotification {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

interface AchievementBannerItem {
  id: string;
  achievement: AchievementDefinition;
}

interface XpPopupItem {
  id: number;
  amount: number;
}

interface LevelUpBannerItem {
  id: string;
  level: number;
  rewards: FarmerLevelReward[];
}

export interface FloatingFeedbackItem {
  id: number;
  label: string;
  tone: 'gold' | 'product';
}

export interface OfflineProducedProduct {
  productId: ProductId;
  standard: number;
  quality: number;
}

export interface OfflineCatchupSummary {
  elapsedSeconds: number;
  cappedAtMax: boolean;
  totalProduced: number;
  producedProducts: OfflineProducedProduct[];
  feedConsumed: number;
  estimatedGoldValue: number;
  offspringCompleted: number;
}

interface ActionMetaOptions {
  economyCategory?: EconomyCategory;
  achievementDeltas?: AchievementActionDeltas;
  computeQuestDeltas?: (prev: FarmGameState, next: FarmGameState) => QuestActionDeltas;
  farmerXp?: {
    actionType: FarmerXpActionType;
    count?: number;
    txId?: string;
    computeCount?: (prev: FarmGameState, next: FarmGameState) => number;
    computeExplicitXp?: (prev: FarmGameState, next: FarmGameState) => number;
  };
}

interface GameContextValue {
  state: FarmGameState;
  metrics: EconomyMetrics;
  achievements: AchievementViewModel[];
  unlockedAchievementCount: number;
  totalAchievementCount: number;
  claimableQuestCount: number;
  economySummary: EconomyStatsSummary;
  farmerProgress: FarmerLevelProgress;
  equippedTitle: FarmerCosmeticItem | null;
  equippedBadge: FarmerCosmeticItem | null;
  equippedSign: FarmerCosmeticItem | null;
  equippedDecoration: FarmerCosmeticItem | null;
  equippedDecorations: FarmerCosmeticItem[];
  themeMode: ThemeMode;
  toggleTheme: () => void;
  activeTab: TabId;
  setActiveTab: (tab: TabId) => void;
  housingFilterTarget: HousingType | 'all';
  housingSectionTarget: 'barns' | 'breeding';
  navigateToHousing: (filter?: HousingType | 'all', section?: 'barns' | 'breeding') => void;
  buyAnimal: (animalId: AnimalId, quantity: number) => boolean;
  upgradeAnimalInstance: (speciesId: AnimalId, instanceId: string) => boolean;
  buyFeed: (units: number, quality?: FeedQuality) => boolean;
  setFeedPreference: (preference: FeedQuality) => boolean;
  sellProduct: (productId: ProductId, quantity: number, quality?: ProductQuality) => boolean;
  sellAllProducts: () => boolean;
  craftDeliProduct: (recipeId: DeliProductId, batches: number, quality?: ProductQuality) => boolean;
  craftDeliBatch: (items: DeliBatchCraftInput[]) => boolean;
  sellDeliProduct: (recipeId: DeliProductId, quantity: number, quality?: ProductQuality) => boolean;
  sellAllDeliProducts: () => boolean;
  purchaseUpgrade: (upgradeId: UpgradeId) => boolean;
  startBreeding: (speciesId: AnimalId) => boolean;
  collectOffspring: (offspringId: string) => boolean;
  expandFarm: () => boolean;
  claimQuestReward: (templateId: string) => boolean;
  claimDailyBonus: () => boolean;
  starterSteps: StarterStepViewModel[];
  showStarterGuide: boolean;
  claimStarterReward: (stepId: StarterStepId) => boolean;
  dismissStarter: () => void;
  equipCosmetic: (cosmeticId: string) => boolean;
  unequipCosmetic: (kindOrId: FarmerCosmeticKind | string) => boolean;
  toggleSound: () => void;
  playAnimalTapSound: () => void;
  resetGame: () => void;
  toast: ToastNotification | null;
  dismissToast: () => void;
  floatingFeedbacks: FloatingFeedbackItem[];
  offlineSummary: OfflineCatchupSummary | null;
  dismissOfflineSummary: () => void;
  achievementBanner: AchievementBannerItem | null;
  dismissAchievementBanner: () => void;
  xpPopup: XpPopupItem | null;
  levelUpBanner: LevelUpBannerItem | null;
  dismissLevelUpBanner: () => void;
  rewardedAdStatus: RewardedAdStatus;
  adAvailability: RewardedAdAvailability;
  adBusy: boolean;
  watchRewardedAd: () => Promise<boolean>;
  adArtifacts: AdArtifactViewModel[];
  nextAdArtifact: NextAdArtifactProgress | null;
  equippedAdEstate: AdArtifactDefinition | null;
  equipAdArtifact: (artifactId: AdArtifactId) => boolean;
  unequipAdArtifact: (target?: AdArtifactSlot | AdArtifactId) => boolean;
  placedSceneItems: PlacedSceneItem[];
  unlockedPlaceableIds: PlaceableSceneItemId[];
  effectiveTotalAdWatched: number;
  devArtifactSandbox: DevArtifactSandboxState | null;
  toggleDevArtifactSandbox: (enabled?: boolean) => void;
  setDevArtifactSandboxAds: (count: number) => void;
  farmMilestones: FarmMilestoneViewModel[];
  showFarmMilestones: boolean;
  claimableMilestoneCount: number;
  claimFarmMilestone: (milestoneId: FarmMilestoneId) => boolean;
  careForAnimal: (animalId: AnimalId) => boolean;
  getAnimalCareStatus: (animalId: AnimalId) => AnimalCareSpeciesStatus;
  deliOrderStatus: DeliOrderStatusSummary;
  fulfillDeliOrder: (slotIndex: 0 | 1, quality?: ProductQuality) => boolean;
  rerollDeliOrders: () => boolean;
  exportSaveJson: () => string;
  importSaveJson: (rawJson: string) => boolean;
  uiClockNow: number;
}

const GameContext = createContext<GameContextValue | null>(null);

const ACHIEVEMENT_MAP = new Map<AchievementId, AchievementDefinition>(
  ACHIEVEMENT_LIST.map((def) => [def.id, def]),
);

const MIN_OFFLINE_SUMMARY_SECONDS = 60;

function countTotalDeliItems(state: FarmGameState): number {
  return (
    Object.values(state.deliStock || {}).reduce((sum, v) => sum + (v || 0), 0) +
    Object.values(state.qualityDeliStock || {}).reduce((sum, v) => sum + (v || 0), 0)
  );
}

function buildOfflineCatchupSummary(
  before: FarmGameState,
  after: FarmGameState,
  now: number,
): OfflineCatchupSummary | null {
  const rawElapsedSeconds = Math.max(0, Math.floor((now - before.lastTickAt) / 1000));
  if (rawElapsedSeconds < MIN_OFFLINE_SUMMARY_SECONDS) {
    return null;
  }

  const producedProducts: OfflineProducedProduct[] = [];
  let estimatedGoldValue = 0;

  for (const pid of Object.values(ProductId)) {
    const stdDelta = Math.max(0, (after.products[pid] || 0) - (before.products[pid] || 0));
    const qualDelta = Math.max(
      0,
      (after.qualityProducts[pid] || 0) - (before.qualityProducts[pid] || 0),
    );
    if (stdDelta > 0 || qualDelta > 0) {
      producedProducts.push({ productId: pid, standard: stdDelta, quality: qualDelta });
      estimatedGoldValue +=
        stdDelta * PRODUCT_CATALOG[pid].priceGold + qualDelta * getQualityProductPrice(pid);
    }
  }

  const totalProduced = Math.max(
    0,
    after.totalProductsProduced - before.totalProductsProduced,
  );
  const feedBefore = (before.feedStock || 0) + (before.premiumFeedStock || 0);
  const feedAfter = (after.feedStock || 0) + (after.premiumFeedStock || 0);
  const feedConsumed = Math.max(0, Math.round((feedBefore - feedAfter) * 10) / 10);

  const beforeProgressMap = new Map(before.offspring.map((o) => [o.id, o.progress]));
  const offspringCompleted = after.offspring.filter((child) => {
    const prevProg = beforeProgressMap.get(child.id) ?? 1;
    return child.progress >= 1 - 1e-9 && prevProg < 1 - 1e-9;
  }).length;

  if (totalProduced <= 0 && feedConsumed <= 0 && offspringCompleted <= 0) {
    return null;
  }

  return {
    elapsedSeconds: Math.min(rawElapsedSeconds, GAME_BALANCE_CONFIG.maxOfflineCatchupSeconds),
    cappedAtMax: rawElapsedSeconds > GAME_BALANCE_CONFIG.maxOfflineCatchupSeconds,
    totalProduced,
    producedProducts,
    feedConsumed,
    estimatedGoldValue: Math.round(estimatedGoldValue),
    offspringCompleted,
  };
}

function syncAndRewardSimulation(
  rawState: FarmGameState,
  now: number,
): { state: FarmGameState; producedNow: number } {
  const { state: simState, producedNow } = advanceSimulation(rawState, now);
  let synced = syncDeliOrdersPeriod(
    syncAnimalCarePeriod(syncRewardedAdPeriod(syncQuestsPeriod(simState, now), now), now),
    now,
  );
  if (producedNow > 0) {
    synced = advanceQuestsProgress(synced, { collect_products: producedNow }, now).state;
    synced = grantFarmerXp(synced, {
      txId: `prod:${synced.lastTickAt}:${producedNow}`,
      actionType: 'collect_products',
      count: producedNow,
      timestamp: now,
    }).state;
  }
  return { state: synced, producedNow };
}

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialBootRef = useRef<{
    state: FarmGameState;
    offlineSummary: OfflineCatchupSummary | null;
  } | null>(null);

  if (!initialBootRef.current) {
    const now = Date.now();
    const loaded = loadGameState();
    const { state: synced } = syncAndRewardSimulation(loaded, now);
    const { state: evaluated } = evaluateAchievements(synced, now);
    saveGameState(evaluated);
    initialBootRef.current = {
      state: evaluated,
      offlineSummary: buildOfflineCatchupSummary(loaded, evaluated, now),
    };
  }

  const [state, setState] = useState<FarmGameState>(initialBootRef.current.state);
  const [offlineSummary, setOfflineSummary] = useState<OfflineCatchupSummary | null>(
    initialBootRef.current.offlineSummary,
  );
  const [activeTab, setActiveTabState] = useState<TabId>(TabId.HOME);
  const [housingFilterTarget, setHousingFilterTarget] = useState<HousingType | 'all'>('all');
  const [housingSectionTarget, setHousingSectionTarget] = useState<'barns' | 'breeding'>('barns');
  const [toast, setToast] = useState<ToastNotification | null>(null);
  const [floatingFeedbacks, setFloatingFeedbacks] = useState<FloatingFeedbackItem[]>([]);
  const [achievementQueue, setAchievementQueue] = useState<AchievementBannerItem[]>([]);
  const [xpPopup, setXpPopup] = useState<XpPopupItem | null>(null);
  const [levelUpQueue, setLevelUpQueue] = useState<LevelUpBannerItem[]>([]);
  const [adBusy, setAdBusy] = useState<boolean>(false);
  const [adClockNow, setAdClockNow] = useState<number>(() => Date.now());
  const [devArtifactSandbox, setDevArtifactSandbox] = useState<DevArtifactSandboxState | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;
  const devSandboxRef = useRef<DevArtifactSandboxState | null>(null);
  devSandboxRef.current =
    typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV
      ? devArtifactSandbox
      : null;
  const toastTimerRef = useRef<number | null>(null);
  const xpTimerRef = useRef<number | null>(null);
  const debouncedSaveTimerRef = useRef<number | null>(null);
  const txSeqRef = useRef(1);
  const xpSeqRef = useRef(1);
  const feedbackSeqRef = useRef(1);
  const adInFlightRef = useRef(false);
  const announcedIdsRef = useRef<Set<AchievementId>>(
    new Set(Object.keys(state.achievements || {}) as AchievementId[]),
  );
  const prevTotalXpRef = useRef<number>(state.farmer?.totalXp ?? 0);
  const prevLevelRef = useRef<number>(
    computeFarmerLevelProgress(state.farmer?.totalXp ?? 0).level,
  );

  const themeMode: ThemeMode = state.themeMode === 'night' ? 'night' : 'day';

  const setActiveTab = useCallback((tab: TabId) => {
    if (tab !== TabId.HOUSING) {
      setHousingFilterTarget('all');
      setHousingSectionTarget('barns');
    }
    setActiveTabState(tab);
  }, []);

  const navigateToHousing = useCallback(
    (filter: HousingType | 'all' = 'all', section: 'barns' | 'breeding' = 'barns') => {
      setHousingFilterTarget(filter);
      setHousingSectionTarget(section);
      setActiveTabState(TabId.HOUSING);
    },
    [],
  );

  const pushFloatingFeedback = useCallback((label: string, tone: 'gold' | 'product') => {
    if (typeof window === 'undefined') {
      return;
    }
    const id = feedbackSeqRef.current++;
    setFloatingFeedbacks((prev) => [...prev.slice(-3), { id, label, tone }]);
    window.setTimeout(() => {
      setFloatingFeedbacks((prev) => prev.filter((item) => item.id !== id));
    }, 1500);
  }, []);

  const saveWarnedRef = useRef(false);

  const showToast = useCallback((message: string, tone: 'success' | 'error') => {
    if (typeof window === 'undefined') {
      return;
    }
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), message, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  const scheduleDebouncedSave = useCallback((targetState: FarmGameState) => {
    if (typeof window === 'undefined') {
      return;
    }
    if (debouncedSaveTimerRef.current) {
      return;
    }
    debouncedSaveTimerRef.current = window.setTimeout(() => {
      debouncedSaveTimerRef.current = null;
      const saved = saveGameState(stateRef.current || targetState);
      if (!saved && !saveWarnedRef.current) {
        saveWarnedRef.current = true;
        showToast('Kayıt tarayıcı belleğine yazılamadı. Yedek almanız önerilir.', 'error');
      }
    }, 5000);
  }, [showToast]);

  const commitImmediateSave = useCallback((targetState: FarmGameState) => {
    if (debouncedSaveTimerRef.current && typeof window !== 'undefined') {
      window.clearTimeout(debouncedSaveTimerRef.current);
      debouncedSaveTimerRef.current = null;
    }
    const saved = saveGameState(targetState);
    if (!saved && !saveWarnedRef.current) {
      saveWarnedRef.current = true;
      showToast('Kayıt tarayıcı belleğine yazılamadı. Yedek almanız önerilir.', 'error');
    }
  }, [showToast]);

  // Sync unified theme class on document root without forced reflow
  useEffect(() => {
    if (typeof document === 'undefined') {
      return;
    }
    const root = document.documentElement;
    if (themeMode === 'night') {
      root.classList.add('theme-night');
    } else {
      root.classList.remove('theme-night');
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', themeMode === 'night' ? '#0D1426' : '#F6F8F3');
    }
  }, [themeMode]);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast(null);
  }, []);

  const dismissOfflineSummary = useCallback(() => {
    setOfflineSummary(null);
  }, []);

  const dismissAchievementBanner = useCallback(() => {
    setAchievementQueue((prev) => prev.slice(1));
  }, []);

  const dismissLevelUpBanner = useCallback(() => {
    setLevelUpQueue((prev) => prev.slice(1));
  }, []);

  // Watch for newly unlocked achievements during active gameplay
  useEffect(() => {
    const unlockedMap = state.achievements || {};
    const freshItems: AchievementBannerItem[] = [];
    for (const id of Object.keys(unlockedMap) as AchievementId[]) {
      if (!announcedIdsRef.current.has(id)) {
        announcedIdsRef.current.add(id);
        const def = ACHIEVEMENT_MAP.get(id);
        if (def) {
          freshItems.push({ id: `${id}-${Date.now()}`, achievement: def });
        }
      }
    }
    if (freshItems.length > 0) {
      playTone('achievement', stateRef.current.soundEnabled);
      setAchievementQueue((prev) => [...prev, ...freshItems]);
    }
  }, [state.achievements]);

  // Watch for Farmer XP gain & Level-Up events
  useEffect(() => {
    const currentTotalXp = state.farmer?.totalXp ?? 0;
    const progress = computeFarmerLevelProgress(currentTotalXp);
    const delta = currentTotalXp - prevTotalXpRef.current;

    if (delta > 0) {
      if (xpTimerRef.current) {
        window.clearTimeout(xpTimerRef.current);
      }
      setXpPopup({ id: Date.now(), amount: delta });
      xpTimerRef.current = window.setTimeout(() => {
        setXpPopup(null);
      }, 1900);
    }

    if (progress.level > prevLevelRef.current) {
      const gainedRewards: FarmerLevelReward[] = [];
      for (let lvl = prevLevelRef.current + 1; lvl <= progress.level; lvl++) {
        gainedRewards.push(getRewardForLevel(lvl));
      }
      playTone('levelup', stateRef.current.soundEnabled);
      setLevelUpQueue((prev) => [
        ...prev,
        {
          id: `lvl-${progress.level}-${Date.now()}`,
          level: progress.level,
          rewards: gainedRewards,
        },
      ]);
    }

    prevTotalXpRef.current = currentTotalXp;
    prevLevelRef.current = progress.level;
  }, [state.farmer?.totalXp]);

  // Auto-advance queued achievement unlock notifications
  useEffect(() => {
    if (achievementQueue.length === 0) {
      return;
    }
    const timer = window.setTimeout(() => {
      setAchievementQueue((prev) => prev.slice(1));
    }, 3800);
    return () => window.clearTimeout(timer);
  }, [achievementQueue]);

  // Auto-advance queued level-up banners
  useEffect(() => {
    if (levelUpQueue.length === 0) {
      return;
    }
    const timer = window.setTimeout(() => {
      setLevelUpQueue((prev) => prev.slice(1));
    }, 4600);
    return () => window.clearTimeout(timer);
  }, [levelUpQueue]);

  // Optimized 1-second simulation tick (math remains 100% delta-exact via lastTickAt)
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      const now = Date.now();
      const prev = stateRef.current;
      const { state: simState, producedNow } = advanceSimulation(prev, now);
      if (producedNow > 0) {
        playTone('egg', prev.soundEnabled);
        pushFloatingFeedback(`+${producedNow} Ürün`, 'product');
      }
      const questSynced = syncQuestsPeriod(simState, now);
      let nextState =
        producedNow > 0
          ? advanceQuestsProgress(questSynced, { collect_products: producedNow }, now).state
          : questSynced;
      nextState = syncRewardedAdPeriod(nextState, now);
      nextState = syncAnimalCarePeriod(nextState, now);
      nextState = syncDeliOrdersPeriod(nextState, now);

      if (producedNow > 0) {
        nextState = grantFarmerXp(nextState, {
          txId: `prod:${nextState.lastTickAt}:${producedNow}`,
          actionType: 'collect_products',
          count: producedNow,
          timestamp: now,
        }).state;
      }

      if (nextState === prev) {
        return;
      }

      const evaluated = evaluateAchievements(nextState, now).state;
      stateRef.current = evaluated;
      setState(evaluated);
      scheduleDebouncedSave(evaluated);
    }, 1000);

    return () => {
      window.clearInterval(interval);
      if (debouncedSaveTimerRef.current) {
        window.clearTimeout(debouncedSaveTimerRef.current);
        debouncedSaveTimerRef.current = null;
      }
    };
  }, [pushFloatingFeedback, scheduleDebouncedSave]);

  useEffect(() => {
    void prepareRewardedAd().catch(() => {
      // Sessiz hazırlık hatası oyuncuyu bloklamaz
    });
  }, []);

  useEffect(() => {
    const flushState = () => {
      const now = Date.now();
      const { state: synced } = syncAndRewardSimulation(stateRef.current, now);
      const { state: evaluated } = evaluateAchievements(synced, now);
      stateRef.current = evaluated;
      commitImmediateSave(evaluated);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushState();
      } else if (document.visibilityState === 'visible') {
        const now = Date.now();
        setAdClockNow(now);
        const prev = stateRef.current;
        const { state: synced } = syncAndRewardSimulation(prev, now);
        const evaluated = evaluateAchievements(synced, now).state;
        const summary = buildOfflineCatchupSummary(prev, evaluated, now);
        stateRef.current = evaluated;
        setState(evaluated);
        commitImmediateSave(evaluated);
        if (summary) {
          setOfflineSummary(summary);
        }
      }
    };

    window.addEventListener('pagehide', flushState);
    window.addEventListener('beforeunload', flushState);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('pagehide', flushState);
      window.removeEventListener('beforeunload', flushState);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [commitImmediateSave]);

  const runAction = useCallback(
    (
      actionFn: (s: FarmGameState, now: number) => { state: FarmGameState; ok: boolean; message: string },
      toneKind: 'buy' | 'sell',
      options?: ActionMetaOptions,
    ): boolean => {
      const now = Date.now();
      const { state: baseSynced } = syncAndRewardSimulation(stateRef.current, now);

      const result = actionFn(baseSynced, now);
      if (!result.ok) {
        playTone('error', baseSynced.soundEnabled);
        showToast(result.message, 'error');
        return false;
      }

      let nextState = result.state;

      // Record exact gold movement in 7-day ledger
      const goldDelta = nextState.gold - baseSynced.gold;
      if (goldDelta !== 0 && options?.economyCategory) {
        const txId = `act-${now}-${txSeqRef.current++}`;
        nextState = recordGoldTransaction(nextState, {
          txId,
          amount: goldDelta,
          category: options.economyCategory,
          timestamp: now,
        });
      }

      // Advance Daily Quests progress
      let newlyCompletedCount = 0;
      if (options?.computeQuestDeltas) {
        const deltas = options.computeQuestDeltas(baseSynced, nextState);
        const questRes = advanceQuestsProgress(nextState, deltas, now);
        nextState = questRes.state;
        newlyCompletedCount = questRes.newlyCompleted.length;
      }

      // Grant Farmer Level XP for real actions
      if (options?.farmerXp) {
        const explicitXp = options.farmerXp.computeExplicitXp
          ? options.farmerXp.computeExplicitXp(baseSynced, nextState)
          : undefined;
        const xpCount = options.farmerXp.computeCount
          ? options.farmerXp.computeCount(baseSynced, nextState)
          : (options.farmerXp.count ?? 1);
        if ((explicitXp !== undefined && explicitXp > 0) || (explicitXp === undefined && xpCount > 0)) {
          const xpTxId = options.farmerXp.txId || `xp-${now}-${xpSeqRef.current++}`;
          nextState = grantFarmerXp(nextState, {
            txId: xpTxId,
            actionType: options.farmerXp.actionType,
            count: xpCount,
            explicitXp,
            timestamp: now,
          }).state;
        }
      }

      const { state: finalState } = evaluateAchievements(
        nextState,
        now,
        options?.achievementDeltas,
      );

      stateRef.current = finalState;
      setState(finalState);
      commitImmediateSave(finalState);
      playTone(toneKind, finalState.soundEnabled);

      const finalGoldDelta = finalState.gold - baseSynced.gold;
      if (finalGoldDelta > 0) {
        pushFloatingFeedback(`+${finalGoldDelta.toLocaleString('tr-TR')} Altın`, 'gold');
      }

      const toastMsg =
        newlyCompletedCount > 0
          ? `${result.message} (Günlük görev tamamlandı!)`
          : result.message;
      showToast(toastMsg, 'success');
      return true;
    },
    [commitImmediateSave, pushFloatingFeedback, showToast],
  );

  const buyAnimal = useCallback(
    (animalId: AnimalId, quantity: number) =>
      runAction((s, now) => engineBuyAnimal(s, animalId, quantity, now), 'buy', {
        economyCategory: 'animal_purchases',
        farmerXp: {
          actionType: 'buy_animal',
          count: Math.max(0, Math.floor(quantity)),
        },
      }),
    [runAction],
  );

  const upgradeAnimalInstance = useCallback(
    (speciesId: AnimalId, instanceId: string) =>
      runAction((s, now) => engineUpgradeAnimal(s, speciesId, instanceId, now), 'buy', {
        economyCategory: 'animal_care_breeding',
        computeQuestDeltas: () => ({ upgrade_animal: 1 }),
        farmerXp: {
          actionType: 'upgrade_animal',
          count: 1,
        },
      }),
    [runAction],
  );

  const buyFeed = useCallback(
    (units: number, quality: FeedQuality = 'standard') =>
      runAction((s, now) => engineBuyFeed(s, units, quality, now), 'buy', {
        economyCategory: 'feed_purchases',
        computeQuestDeltas: (prev, next) => ({
          buy_feed: Math.max(0, Math.round(getTotalFeedStock(next) - getTotalFeedStock(prev))),
        }),
      }),
    [runAction],
  );

  const setFeedPreference = useCallback(
    (preference: FeedQuality) =>
      runAction((s, now) => engineSetFeedPreference(s, preference, now), 'buy'),
    [runAction],
  );

  const sellProduct = useCallback(
    (productId: ProductId, quantity: number, quality: ProductQuality = 'standard') =>
      runAction((s, now) => engineSellProduct(s, productId, quantity, quality, now), 'sell', {
        economyCategory: 'product_sales',
        computeQuestDeltas: (prev, next) => ({
          sell_products: Math.max(0, next.totalProductsSold - prev.totalProductsSold),
        }),
        farmerXp: {
          actionType: 'sell_products',
          computeCount: (prev, next) => Math.max(0, next.totalProductsSold - prev.totalProductsSold),
        },
      }),
    [runAction],
  );

  const sellAllProducts = useCallback(
    () =>
      runAction((s, now) => engineSellAllProducts(s, now), 'sell', {
        economyCategory: 'product_sales',
        computeQuestDeltas: (prev, next) => ({
          sell_products: Math.max(0, next.totalProductsSold - prev.totalProductsSold),
        }),
        farmerXp: {
          actionType: 'sell_products',
          computeCount: (prev, next) => Math.max(0, next.totalProductsSold - prev.totalProductsSold),
        },
      }),
    [runAction],
  );

  const craftDeliProduct = useCallback(
    (recipeId: DeliProductId, batches: number, quality: ProductQuality = 'standard') =>
      runAction((s, now) => engineCraftDeli(s, recipeId, batches, quality, now), 'buy', {
        achievementDeltas: { deliCrafted: Math.max(0, Math.floor(batches)) },
        computeQuestDeltas: () => ({ craft_deli: Math.max(0, Math.floor(batches)) }),
        farmerXp: {
          actionType: 'craft_deli',
          count: Math.max(0, Math.floor(batches)),
        },
      }),
    [runAction],
  );

  const craftDeliBatch = useCallback(
    (items: DeliBatchCraftInput[]) => {
      const totalBatches = items.reduce(
        (sum, item) => sum + Math.max(0, Math.floor(item.batches)),
        0,
      );
      return runAction((s, now) => engineCraftDeliBatch(s, items, now), 'buy', {
        achievementDeltas: { deliCrafted: totalBatches },
        computeQuestDeltas: () => ({ craft_deli: totalBatches }),
        farmerXp: {
          actionType: 'craft_deli',
          count: totalBatches,
        },
      });
    },
    [runAction],
  );

  const sellDeliProduct = useCallback(
    (recipeId: DeliProductId, quantity: number, quality: ProductQuality = 'standard') =>
      runAction((s, now) => engineSellDeli(s, recipeId, quantity, quality, now), 'sell', {
        economyCategory: 'deli_sales',
        computeQuestDeltas: (prev, next) => ({
          sell_products: Math.max(0, countTotalDeliItems(prev) - countTotalDeliItems(next)),
        }),
        farmerXp: {
          actionType: 'sell_products',
          computeCount: (prev, next) =>
            Math.max(0, countTotalDeliItems(prev) - countTotalDeliItems(next)),
        },
      }),
    [runAction],
  );

  const sellAllDeliProducts = useCallback(
    () =>
      runAction((s, now) => engineSellAllDeli(s, now), 'sell', {
        economyCategory: 'deli_sales',
        computeQuestDeltas: (prev, next) => ({
          sell_products: Math.max(0, countTotalDeliItems(prev) - countTotalDeliItems(next)),
        }),
        farmerXp: {
          actionType: 'sell_products',
          computeCount: (prev, next) =>
            Math.max(0, countTotalDeliItems(prev) - countTotalDeliItems(next)),
        },
      }),
    [runAction],
  );

  const purchaseUpgrade = useCallback(
    (upgradeId: UpgradeId) =>
      runAction((s, now) => enginePurchaseUpgrade(s, upgradeId, now), 'buy', {
        economyCategory: 'facility_expansion',
        computeQuestDeltas: () => ({ upgrade_building: 1 }),
        farmerXp: {
          actionType: 'upgrade_building',
          count: 1,
        },
      }),
    [runAction],
  );

  const startBreeding = useCallback(
    (speciesId: AnimalId) =>
      runAction((s, now) => engineStartBreeding(s, speciesId, now), 'buy', {
        economyCategory: 'animal_care_breeding',
        achievementDeltas: { breedingStarted: 1 },
        computeQuestDeltas: () => ({ start_breeding: 1 }),
        farmerXp: {
          actionType: 'breed_animal',
          count: 1,
        },
      }),
    [runAction],
  );

  const collectOffspring = useCallback(
    (offspringId: string) =>
      runAction((s, now) => engineCollectOffspring(s, offspringId, now), 'buy', {
        computeQuestDeltas: () => ({ start_breeding: 1 }),
        farmerXp: {
          actionType: 'breed_animal',
          count: 1,
        },
      }),
    [runAction],
  );

  const expandFarm = useCallback(
    () =>
      runAction((s, now) => engineExpandFarm(s, now), 'buy', {
        economyCategory: 'facility_expansion',
        computeQuestDeltas: () => ({ upgrade_building: 1 }),
        farmerXp: {
          actionType: 'expand_farm',
          count: 1,
        },
      }),
    [runAction],
  );

  const claimQuestReward = useCallback(
    (templateId: string) => {
      let claimedRewardXp = 25;
      return runAction(
        (s, now) => {
          const q = s.quests?.daily.quests.find((item) => item.templateId === templateId);
          claimedRewardXp = q?.rewardXp ?? 25;
          return engineClaimQuestReward(s, templateId, now);
        },
        'sell',
        {
          farmerXp: {
            actionType: 'complete_daily_quest',
            count: 1,
            computeExplicitXp: () => claimedRewardXp,
            txId: `farmer-xp:quest:${stateRef.current.quests?.daily.periodKey || 'today'}:${templateId}`,
          },
        },
      );
    },
    [runAction],
  );

  const claimDailyBonus = useCallback(
    () =>
      runAction((s, now) => engineClaimDailyBonus(s, now), 'sell', {
        farmerXp: {
          actionType: 'complete_daily_bonus',
          count: 1,
          txId: `farmer-xp:quest-bonus:${stateRef.current.quests?.daily.periodKey || 'today'}`,
        },
      }),
    [runAction],
  );

  const claimStarterReward = useCallback(
    (stepId: StarterStepId) =>
      runAction((s, now) => claimStarterStepReward(s, stepId, now), 'sell'),
    [runAction],
  );

  const dismissStarter = useCallback(() => {
    setState((prev) => {
      const next = dismissStarterGuide(prev);
      stateRef.current = next;
      commitImmediateSave(next);
      return next;
    });
  }, [commitImmediateSave]);

  const claimFarmMilestone = useCallback(
    (milestoneId: FarmMilestoneId) =>
      runAction((s, now) => engineClaimFarmMilestone(s, milestoneId, now), 'sell'),
    [runAction],
  );

  const careForAnimal = useCallback(
    (animalId: AnimalId): boolean => {
      let immediateProduced = 0;
      const ok = runAction(
        (s, now) => {
          const res = engineCareForSpecies(s, animalId, now);
          immediateProduced = res.producedNow;
          if (res.ok && res.producedNow > 0) {
            let updated = advanceQuestsProgress(
              res.state,
              { collect_products: res.producedNow },
              now,
            ).state;
            updated = grantFarmerXp(updated, {
              txId: `care-prod:${now}:${animalId}:${res.producedNow}`,
              actionType: 'collect_products',
              count: res.producedNow,
              timestamp: now,
            }).state;
            return { ...res, state: updated };
          }
          return res;
        },
        'buy',
        {
          farmerXp: {
            actionType: 'animal_care',
            count: 1,
          },
        },
      );
      if (ok) {
        setAdClockNow(Date.now());
        if (immediateProduced > 0) {
          pushFloatingFeedback(`+${immediateProduced} Ürün`, 'product');
        }
      }
      return ok;
    },
    [pushFloatingFeedback, runAction],
  );

  const fulfillDeliOrder = useCallback(
    (slotIndex: 0 | 1, quality: ProductQuality = 'standard'): boolean => {
      let grantedXp = 0;
      const ok = runAction(
        (s, now) => {
          const res = engineFulfillDeliOrder(s, slotIndex, quality, now);
          grantedXp = res.rewardXpAdded;
          return res;
        },
        'sell',
        {
          economyCategory: 'deli_sales',
          computeQuestDeltas: (prev, next) => ({
            sell_products: Math.max(0, next.totalProductsSold - prev.totalProductsSold),
          }),
          farmerXp: {
            actionType: 'deli_order',
            computeCount: () => grantedXp,
          },
        },
      );
      if (ok) {
        setAdClockNow(Date.now());
      }
      return ok;
    },
    [runAction],
  );

  const rerollDeliOrders = useCallback(() => {
    const ok = runAction((s, now) => engineRerollDeliOrders(s, now), 'buy');
    if (ok) {
      setAdClockNow(Date.now());
    }
    return ok;
  }, [runAction]);

  const equipCosmetic = useCallback(
    (cosmeticId: string) => runAction((s) => equipFarmerCosmetic(s, cosmeticId), 'buy'),
    [runAction],
  );

  const unequipCosmetic = useCallback(
    (kindOrId: FarmerCosmeticKind | string) =>
      runAction((s) => unequipFarmerCosmetic(s, kindOrId), 'buy'),
    [runAction],
  );

  const equipAdArtifact = useCallback(
    (artifactId: AdArtifactId) => {
      if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV) {
        const currentSandbox = devSandboxRef.current;
        if (currentSandbox?.active) {
          const res = equipInDevArtifactSandbox(currentSandbox, artifactId);
          if (!res.ok) {
            playTone('error', stateRef.current.soundEnabled);
            showToast(res.message, 'error');
            return false;
          }
          setDevArtifactSandbox(res.sandbox);
          playTone('buy', stateRef.current.soundEnabled);
          showToast(res.message, 'success');
          return true;
        }
      }
      return runAction((s) => engineEquipAdArtifact(s, artifactId), 'buy');
    },
    [runAction, showToast],
  );

  const unequipAdArtifact = useCallback(
    (target: AdArtifactSlot | AdArtifactId = 'estate') => {
      if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV) {
        const currentSandbox = devSandboxRef.current;
        if (currentSandbox?.active) {
          const res = unequipInDevArtifactSandbox(currentSandbox, target);
          setDevArtifactSandbox(res.sandbox);
          playTone('buy', stateRef.current.soundEnabled);
          showToast(res.message, 'success');
          return true;
        }
      }
      return runAction((s) => engineUnequipAdArtifact(s, target), 'buy');
    },
    [runAction, showToast],
  );

  const toggleDevArtifactSandbox = useCallback((enabled?: boolean) => {
    if (!(typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV)) {
      return;
    }
    setDevArtifactSandbox((prev) => {
      const nextActive = typeof enabled === 'boolean' ? enabled : !prev?.active;
      if (!nextActive) {
        return null;
      }
      if (prev?.active) {
        return prev;
      }
      return createDevArtifactSandboxState(stateRef.current);
    });
  }, []);

  const setDevArtifactSandboxAds = useCallback((count: number) => {
    if (!(typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV)) {
      return;
    }
    setDevArtifactSandbox((prev) => {
      const base = prev?.active ? prev : createDevArtifactSandboxState(stateRef.current);
      return setDevSandboxAdsCount(base, count);
    });
  }, []);

  const toggleSound = useCallback(() => {
    setState((prev) => {
      const next = { ...prev, soundEnabled: !prev.soundEnabled };
      stateRef.current = next;
      commitImmediateSave(next);
      return next;
    });
  }, [commitImmediateSave]);

  const playAnimalTapSound = useCallback(() => {
    playTone('tap', stateRef.current.soundEnabled);
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => {
      const nextTheme: ThemeMode = prev.themeMode === 'night' ? 'day' : 'night';
      const next = { ...prev, themeMode: nextTheme };
      stateRef.current = next;
      commitImmediateSave(next);
      return next;
    });
  }, [commitImmediateSave]);

  const resetGame = useCallback(() => {
    const currentTheme: ThemeMode = stateRef.current.themeMode === 'night' ? 'night' : 'day';
    const freshBase = clearGameState();
    const fresh: FarmGameState = { ...freshBase, themeMode: currentTheme };
    stateRef.current = fresh;
    commitImmediateSave(fresh);
    announcedIdsRef.current = new Set();
    prevTotalXpRef.current = 0;
    prevLevelRef.current = 1;
    setAchievementQueue([]);
    setLevelUpQueue([]);
    setXpPopup(null);
    setOfflineSummary(null);
    setFloatingFeedbacks([]);
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV) {
      setDevArtifactSandbox(null);
    }
    setState(fresh);
    setHousingFilterTarget('all');
    setActiveTabState(TabId.HOME);
    showToast('Çiftlik sıfırlandı, yeni oyun başlatıldı.', 'success');
  }, [commitImmediateSave, showToast]);

  const exportSaveJson = useCallback(() => {
    return exportGameStateJson(stateRef.current);
  }, []);

  const importSaveJson = useCallback(
    (rawJson: string): boolean => {
      const now = Date.now();
      const res = importGameStateJson(rawJson, now);
      if (!res.ok || !res.state) {
        playTone('error', stateRef.current.soundEnabled);
        showToast(res.message, 'error');
        return false;
      }

      const { state: synced } = syncAndRewardSimulation(res.state, now);
      const { state: evaluated } = evaluateAchievements(synced, now);
      stateRef.current = evaluated;
      commitImmediateSave(evaluated);
      announcedIdsRef.current = new Set(
        Object.keys(evaluated.achievements || {}) as AchievementId[],
      );
      const nextXp = evaluated.farmer?.totalXp ?? 0;
      prevTotalXpRef.current = nextXp;
      prevLevelRef.current = computeFarmerLevelProgress(nextXp).level;
      setAchievementQueue([]);
      setLevelUpQueue([]);
      setXpPopup(null);
      setOfflineSummary(null);
      setFloatingFeedbacks([]);
      setState(evaluated);
      setAdClockNow(now);
      playTone('sell', evaluated.soundEnabled);
      showToast(res.message, 'success');
      return true;
    },
    [commitImmediateSave, showToast],
  );

  const watchRewardedAd = useCallback(async (): Promise<boolean> => {
    if (adInFlightRef.current) {
      return false;
    }

    const now = Date.now();
    const preStatus = getRewardedAdStatus(stateRef.current, now);
    if (!preStatus.canWatch) {
      const reasonMsg =
        preStatus.blockReason === 'daily_limit'
          ? 'Bugünkü 3 ücretsiz altın hakkın doldu. Yarın 00:00’da yenilenir.'
          : 'Sonraki ödüllü reklam için bekleme süresi henüz dolmadı.';
      playTone('error', stateRef.current.soundEnabled);
      showToast(reasonMsg, 'error');
      return false;
    }

    const availability = getRewardedAdAvailability();
    if (!availability.ready) {
      playTone('error', stateRef.current.soundEnabled);
      showToast(availability.reason || 'Reklam şu anda hazır değil.', 'error');
      return false;
    }

    adInFlightRef.current = true;
    setAdBusy(true);

    try {
      const adResult = await showRewardedAd({
        farmerLevel: preStatus.farmerLevel,
        expectedGold: preStatus.nextRewardGold,
      });

      if (adResult.status !== 'rewarded') {
        playTone('error', stateRef.current.soundEnabled);
        showToast(
          adResult.errorMessage ||
            (adResult.status === 'dismissed'
              ? 'Reklam tamamlanmadan kapatıldığı için ödül verilmedi.'
              : 'Reklam yüklenemedi, hakkın kullanılmadı.'),
          'error',
        );
        return false;
      }

      if (!adResult.callbackId) {
        playTone('error', stateRef.current.soundEnabled);
        showToast('Reklam ödül doğrulaması alınamadı, hakkın kullanılmadı.', 'error');
        return false;
      }

      const claimNow = Date.now();
      const { state: baseSynced } = syncAndRewardSimulation(stateRef.current, claimNow);

      const claimRes = claimRewardedAdReward(baseSynced, {
        callbackId: adResult.callbackId,
        timestamp: claimNow,
      });

      if (!claimRes.ok) {
        playTone('error', baseSynced.soundEnabled);
        showToast(claimRes.message, 'error');
        return false;
      }

      const { state: finalState } = evaluateAchievements(claimRes.state, claimNow);
      stateRef.current = finalState;
      setState(finalState);
      setAdClockNow(claimNow);
      commitImmediateSave(finalState);
      playTone('sell', finalState.soundEnabled);
      const rewardDelta = finalState.gold - baseSynced.gold;
      if (rewardDelta > 0) {
        pushFloatingFeedback(`+${rewardDelta.toLocaleString('tr-TR')} Altın`, 'gold');
      }
      showToast(claimRes.message, 'success');
      return true;
    } finally {
      adInFlightRef.current = false;
      setAdBusy(false);
    }
  }, [commitImmediateSave, pushFloatingFeedback, showToast]);

  const metrics = useMemo(() => computeEconomyMetrics(state), [state]);
  const achievements = useMemo(() => getAchievementViewModels(state), [state]);
  const unlockedAchievementCount = useMemo(
    () => achievements.filter((item) => item.unlocked).length,
    [achievements],
  );
  const totalAchievementCount = ACHIEVEMENT_LIST.length;
  const claimableQuestCount = useMemo(
    () => getClaimableQuestBadgeCount(state.quests),
    [state.quests],
  );
  const economySummary = useMemo(() => compute7DayEconomySummary(state), [state]);
  const farmerProgress = useMemo(
    () => computeFarmerLevelProgress(state.farmer?.totalXp ?? 0),
    [state.farmer?.totalXp],
  );
  const equippedTitle = useMemo(
    () => getCosmeticById(state.farmer?.equippedTitleId, farmerProgress.level),
    [state.farmer?.equippedTitleId, farmerProgress.level],
  );
  const equippedBadge = useMemo(
    () => getCosmeticById(state.farmer?.equippedBadgeId, farmerProgress.level),
    [state.farmer?.equippedBadgeId, farmerProgress.level],
  );
  const equippedSign = useMemo(
    () => getCosmeticById(state.farmer?.equippedSignId, farmerProgress.level),
    [state.farmer?.equippedSignId, farmerProgress.level],
  );
  const equippedDecorations = useMemo(
    () =>
      getEquippedDecorationIds(state.farmer)
        .map((id) => getCosmeticById(id, farmerProgress.level))
        .filter((item): item is FarmerCosmeticItem => Boolean(item)),
    [state.farmer, farmerProgress.level],
  );
  const equippedDecoration = equippedDecorations[0] ?? null;
  const starterSteps = useMemo(() => getStarterStepViewModels(state), [state]);
  const showStarterGuide = Boolean(state.starter?.enabled && !state.starter.dismissed);
  const farmMilestones = useMemo(() => getFarmMilestoneViewModels(state), [state]);
  const showFarmMilestones = useMemo(() => isStarterGuideCompletedOrClosed(state), [state]);
  const claimableMilestoneCount = useMemo(() => getClaimableMilestoneCount(state), [state]);
  const deliOrderStatus = useMemo(
    () => getDeliOrderStatus(state, adClockNow),
    [state, adClockNow],
  );
  const getAnimalCareStatus = useCallback(
    (animalId: AnimalId) => getAnimalCareSpeciesStatus(state, animalId, adClockNow),
    [state, adClockNow],
  );

  const hasActiveCareCooldown = useMemo(() => {
    const map = state.care?.lastCareAtBySpecies;
    if (!map) return false;
    return Object.values(map).some(
      (ts) => typeof ts === 'number' && ts + 900_000 > adClockNow,
    );
  }, [state.care?.lastCareAtBySpecies, adClockNow]);

  const hasActiveOrderCooldown = useMemo(() => {
    if (deliOrderStatus.rerollCooldownRemainingSeconds > 0) return true;
    return (state.deliOrders?.slots || []).some(
      (slot) => slot.cooldownUntil !== null && slot.cooldownUntil > adClockNow,
    );
  }, [state.deliOrders?.slots, deliOrderStatus.rerollCooldownRemainingSeconds, adClockNow]);

  const rewardedAdStatus = useMemo(
    () => getRewardedAdStatus(state, adClockNow),
    [state, adClockNow],
  );
  const adAvailability = useMemo(() => getRewardedAdAvailability(), [state.adRewards?.watchedToday, adBusy]);
  const effectiveDevSandbox =
    typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV
      ? devArtifactSandbox
      : null;
  const effectiveTotalAdWatched = effectiveDevSandbox?.active
    ? effectiveDevSandbox.simulatedTotalWatched
    : Math.max(0, Math.floor(state.adRewards?.totalWatched ?? 0));
  const effectiveAdCollection = effectiveDevSandbox?.active
    ? effectiveDevSandbox.collection
    : state.adRewards?.collection;

  const adArtifacts = useMemo(
    () => buildAdCollectionViewModels(effectiveAdCollection, effectiveTotalAdWatched),
    [effectiveAdCollection, effectiveTotalAdWatched],
  );
  const nextAdArtifact = useMemo(
    () => findNextLockedAdArtifact(effectiveAdCollection, effectiveTotalAdWatched),
    [effectiveAdCollection, effectiveTotalAdWatched],
  );
  const equippedAdEstate = useMemo(
    () => getAdArtifactById(effectiveAdCollection?.equippedEstateId),
    [effectiveAdCollection?.equippedEstateId],
  );
  const placedSceneItems = useMemo(
    () => getPlacedSceneItems(state, effectiveAdCollection),
    [state, effectiveAdCollection],
  );
  const unlockedPlaceableIds = useMemo(
    () => getUnlockedPlaceableItemIds(state),
    [state],
  );

  const needsUiClockTick =
    rewardedAdStatus.cooldownRemainingSeconds > 0 ||
    hasActiveCareCooldown ||
    hasActiveOrderCooldown;

  useEffect(() => {
    if (!needsUiClockTick) {
      return;
    }
    const timer = window.setInterval(() => {
      setAdClockNow(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [needsUiClockTick]);

  const achievementBanner = achievementQueue[0] ?? null;
  const levelUpBanner = levelUpQueue[0] ?? null;

  const value = useMemo(
    () => ({
      state,
      metrics,
      achievements,
      unlockedAchievementCount,
      totalAchievementCount,
      claimableQuestCount,
      economySummary,
      farmerProgress,
      equippedTitle,
      equippedBadge,
      equippedSign,
      equippedDecoration,
      equippedDecorations,
      themeMode,
      toggleTheme,
      activeTab,
      setActiveTab,
      housingFilterTarget,
      housingSectionTarget,
      navigateToHousing,
      buyAnimal,
      upgradeAnimalInstance,
      buyFeed,
      setFeedPreference,
      sellProduct,
      sellAllProducts,
      craftDeliProduct,
      craftDeliBatch,
      sellDeliProduct,
      sellAllDeliProducts,
      purchaseUpgrade,
      startBreeding,
      collectOffspring,
      expandFarm,
      claimQuestReward,
      claimDailyBonus,
      starterSteps,
      showStarterGuide,
      claimStarterReward,
      dismissStarter,
      equipCosmetic,
      unequipCosmetic,
      toggleSound,
      playAnimalTapSound,
      resetGame,
      toast,
      dismissToast,
      floatingFeedbacks,
      offlineSummary,
      dismissOfflineSummary,
      achievementBanner,
      dismissAchievementBanner,
      xpPopup,
      levelUpBanner,
      dismissLevelUpBanner,
      rewardedAdStatus,
      adAvailability,
      adBusy,
      watchRewardedAd,
      adArtifacts,
      nextAdArtifact,
      equippedAdEstate,
      equipAdArtifact,
      unequipAdArtifact,
      placedSceneItems,
      unlockedPlaceableIds,
      effectiveTotalAdWatched,
      devArtifactSandbox: effectiveDevSandbox,
      toggleDevArtifactSandbox,
      setDevArtifactSandboxAds,
      farmMilestones,
      showFarmMilestones,
      claimableMilestoneCount,
      claimFarmMilestone,
      careForAnimal,
      getAnimalCareStatus,
      deliOrderStatus,
      fulfillDeliOrder,
      rerollDeliOrders,
      exportSaveJson,
      importSaveJson,
      uiClockNow: adClockNow,
    }),
    [
      state,
      metrics,
      achievements,
      unlockedAchievementCount,
      totalAchievementCount,
      claimableQuestCount,
      economySummary,
      farmerProgress,
      equippedTitle,
      equippedBadge,
      equippedSign,
      equippedDecoration,
      equippedDecorations,
      themeMode,
      toggleTheme,
      activeTab,
      setActiveTab,
      housingFilterTarget,
      housingSectionTarget,
      navigateToHousing,
      buyAnimal,
      upgradeAnimalInstance,
      buyFeed,
      setFeedPreference,
      sellProduct,
      sellAllProducts,
      craftDeliProduct,
      craftDeliBatch,
      sellDeliProduct,
      sellAllDeliProducts,
      purchaseUpgrade,
      startBreeding,
      collectOffspring,
      expandFarm,
      claimQuestReward,
      claimDailyBonus,
      starterSteps,
      showStarterGuide,
      claimStarterReward,
      dismissStarter,
      equipCosmetic,
      unequipCosmetic,
      toggleSound,
      playAnimalTapSound,
      resetGame,
      toast,
      dismissToast,
      floatingFeedbacks,
      offlineSummary,
      dismissOfflineSummary,
      achievementBanner,
      dismissAchievementBanner,
      xpPopup,
      levelUpBanner,
      dismissLevelUpBanner,
      rewardedAdStatus,
      adAvailability,
      adBusy,
      watchRewardedAd,
      adArtifacts,
      nextAdArtifact,
      equippedAdEstate,
      equipAdArtifact,
      unequipAdArtifact,
      placedSceneItems,
      unlockedPlaceableIds,
      effectiveTotalAdWatched,
      effectiveDevSandbox,
      toggleDevArtifactSandbox,
      setDevArtifactSandboxAds,
      farmMilestones,
      showFarmMilestones,
      claimableMilestoneCount,
      claimFarmMilestone,
      careForAnimal,
      getAnimalCareStatus,
      deliOrderStatus,
      fulfillDeliOrder,
      rerollDeliOrders,
      exportSaveJson,
      importSaveJson,
      adClockNow,
    ],
  );

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
};

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGame must be used inside GameProvider');
  }
  return ctx;
}
