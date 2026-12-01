export enum TabId {
  HOME = 'home',
  MARKET = 'market',
  HOUSING = 'housing',
  FEED = 'feed',
  WAREHOUSE = 'warehouse',
  UPGRADES = 'upgrades',
  DELI = 'deli',
  ACHIEVEMENTS = 'achievements',
  QUESTS = 'quests',
  ECONOMY = 'economy',
  PROFILE = 'profile',
  ALBUM = 'album',
}

export enum HousingType {
  COOP = 'coop',
  FOLD = 'fold',
  APIARY = 'apiary',
  BARN = 'barn',
}

export enum AnimalId {
  MANISA_CHICKEN = 'manisa_chicken',
  ZIBRIT_CHICKEN = 'zibrit_chicken',
  DENIZLI_CHICKEN = 'denizli_chicken',
  ANDALUSIAN_CHICKEN = 'andalusian_chicken',
  SILKIE_CHICKEN = 'silkie_chicken',
  ROMANOV_SHEEP = 'romanov_sheep',
  MERINO_SHEEP = 'merino_sheep',
  SAANEN_GOAT = 'saanen_goat',
  ANGORA_GOAT = 'angora_goat',
  ITALIAN_BEE = 'italian_bee',
  CARNIOLAN_BEE = 'carniolan_bee',
  CAUCASIAN_BEE = 'caucasian_bee',
  JERSEY_COW = 'jersey_cow',
  ANATOLIAN_COW = 'anatolian_cow',
  HOLSTEIN_COW = 'holstein_cow',
  TOSUN_STEER = 'tosun_steer',
}

export enum ProductId {
  EGG = 'egg',
  SHEEP_MILK = 'sheep_milk',
  GOAT_MILK = 'goat_milk',
  HONEY = 'honey',
  COW_MILK = 'cow_milk',
  BEEF = 'beef',
}

export enum DeliProductId {
  EGG_CARTON = 'egg_carton',
  TULUM_CHEESE = 'tulum_cheese',
  GOAT_CHEESE = 'goat_cheese',
  CHURN_BUTTER = 'churn_butter',
  JAR_HONEY = 'jar_honey',
  HOMEMADE_SUCUK = 'homemade_sucuk',
}

export enum UpgradeId {
  COOP_CAPACITY = 'coop_capacity',
  FOLD_CAPACITY = 'fold_capacity',
  APIARY_CAPACITY = 'apiary_capacity',
  BARN_CAPACITY = 'barn_capacity',
  FEED_STORAGE = 'feed_storage',
  WAREHOUSE_STORAGE = 'warehouse_storage',
  NURSERY_CAPACITY = 'nursery_capacity',
}

export enum TransactionType {
  BUY_ANIMAL = 'buy_animal',
  BUY_FEED = 'buy_feed',
  SELL_PRODUCT = 'sell_product',
  CRAFT_DELI = 'craft_deli',
  SELL_DELI = 'sell_deli',
  UPGRADE_BUILDING = 'upgrade_building',
  UPGRADE_ANIMAL = 'upgrade_animal',
  BREED_ANIMAL = 'breed_animal',
  COLLECT_OFFSPRING = 'collect_offspring',
  EXPAND_FARM = 'expand_farm',
  PRODUCTION = 'production',
  AD_REWARD = 'ad_reward',
}

export type FeedQuality = 'standard' | 'premium';
export type ProductQuality = 'standard' | 'quality';
export type LifeStage = 'young' | 'adult' | 'prime' | 'senior';

export interface AnimalInstance {
  id: string;
  speciesId: AnimalId;
  level: number;
  acquiredAt: number;
}

export interface BreedingOffspring {
  id: string;
  speciesId: AnimalId;
  startedAt: number;
  durationSeconds: number;
  progress: number;
  inheritedLevel: number;
}

export interface FarmExpansionTier {
  level: number;
  name: string;
  description: string;
  costGold: number;
  maxUpgradeLevel: number;
  capacityMultiplier: number;
  breedingSpeedMultiplier: number;
}

export interface HousingDefinition {
  id: HousingType;
  name: string;
  subtitle: string;
  upgradeId: UpgradeId;
}

export interface ProductDefinition {
  id: ProductId;
  name: string;
  unit: string;
  priceGold: number;
}

export interface AnimalCatalogItem {
  id: AnimalId;
  name: string;
  origin: string;
  housingId: HousingType;
  housingSlots: number;
  priceGold: number;
  cycleSeconds: number;
  feedPerCycle: number;
  productId: ProductId;
  productAmountPerCycle: number;
  baseQualityChance?: number;
  traitSummary?: string;
  careInfo: string;
  imageUrl?: string;
}

export interface DeliRecipe {
  id: DeliProductId;
  name: string;
  description: string;
  inputProductId: ProductId;
  inputAmount: number;
  sellPriceGold: number;
}

export interface UpgradeDefinition {
  id: UpgradeId;
  name: string;
  description: string;
  baseCapacity: number;
  capacityStep: number;
  baseCostGold: number;
  costMultiplier: number;
  maxLevel: number;
  startsLocked?: boolean;
}

export interface FeedPack {
  id: string;
  label: string;
  units: number;
}

export interface TransactionLogItem {
  id: string;
  type: TransactionType;
  title: string;
  detail: string;
  goldDelta: number;
  timestamp: number;
}

export type ThemeMode = 'day' | 'night';

export type QuestCadence = 'daily' | 'weekly';

export type QuestActionType =
  | 'collect_products'
  | 'sell_products'
  | 'buy_feed'
  | 'upgrade_animal'
  | 'craft_deli'
  | 'start_breeding'
  | 'upgrade_building';

export interface QuestTemplate {
  id: string;
  cadence: QuestCadence;
  title: string;
  description: string;
  actionType: QuestActionType;
  target: number;
  unitLabel: string;
  rewardGold: number;
  rewardXp: number;
  iconKey:
    | 'egg'
    | 'coins'
    | 'wheat'
    | 'sparkles'
    | 'store'
    | 'heart'
    | 'arrow_up';
}

export interface ActiveQuestItem {
  templateId: string;
  cadence: QuestCadence;
  title: string;
  description: string;
  actionType: QuestActionType;
  progress: number;
  target: number;
  unitLabel: string;
  rewardGold: number;
  rewardXp: number;
  completed: boolean;
  rewardClaimed: boolean;
  iconKey: QuestTemplate['iconKey'];
}

export interface QuestPeriodState {
  periodKey: string;
  quests: ActiveQuestItem[];
  bonusClaimed: boolean;
  bonusRewardGold: number;
  bonusRewardXp: number;
}

export interface FarmQuestsState {
  daily: QuestPeriodState;
  weekly?: QuestPeriodState;
  totalQuestsCompleted: number;
  totalDailyBonusesClaimed: number;
  xp: number;
}

export type EconomyCategory =
  | 'product_sales'
  | 'deli_sales'
  | 'quest_achievement_rewards'
  | 'animal_purchases'
  | 'feed_purchases'
  | 'facility_expansion'
  | 'animal_care_breeding'
  | 'ad_rewards';

export interface DailyEconomyRecord {
  dateKey: string;
  income: number;
  expense: number;
  txCount: number;
  incomeByCategory: Partial<Record<EconomyCategory, number>>;
  expenseByCategory: Partial<Record<EconomyCategory, number>>;
}

export interface DailyEconomyChartPoint {
  dateKey: string;
  shortLabel: string;
  fullLabel: string;
  income: number;
  expense: number;
  net: number;
  hasData: boolean;
}

export interface EconomyCategoryTotal {
  category: EconomyCategory;
  label: string;
  amount: number;
  sharePercent: number;
}

export interface EconomyStatsSummary {
  days: DailyEconomyChartPoint[];
  totalIncome: number;
  totalExpense: number;
  totalNet: number;
  topIncomeCategories: EconomyCategoryTotal[];
  topExpenseCategories: EconomyCategoryTotal[];
  hasAnyData: boolean;
}

export type AchievementCategory = 'economy' | 'animals' | 'production' | 'expansion';

export type AchievementId =
  | 'first_1000_gold'
  | 'wealth_10000'
  | 'sales_500_products'
  | 'ten_animals'
  | 'first_breeding'
  | 'species_diversity'
  | 'produce_100'
  | 'produce_1000'
  | 'first_deli'
  | 'first_land_expansion'
  | 'facility_upgrade_3'
  | 'nursery_unlock'
  | 'daily_quest_3'
  | 'daily_bonus_1';

export interface AchievementUnlockRecord {
  unlockedAt: number;
  rewardClaimed: boolean;
}

export interface AchievementStats {
  peakGold: number;
  peakAnimals: number;
  peakSpeciesCount: number;
  totalDeliCrafted: number;
  totalBred: number;
}

export interface AchievementDefinition {
  id: AchievementId;
  category: AchievementCategory;
  title: string;
  description: string;
  target: number;
  unitLabel: string;
  rewardGold: number;
  iconKey:
    | 'coins'
    | 'crown'
    | 'shopping_bag'
    | 'warehouse'
    | 'heart'
    | 'sparkles'
    | 'egg'
    | 'package'
    | 'store'
    | 'map_pin'
    | 'arrow_up'
    | 'sprout';
  showProgressBar: boolean;
}

export interface AchievementViewModel {
  definition: AchievementDefinition;
  progress: number;
  target: number;
  percent: number;
  unlocked: boolean;
  unlockedAt: number | null;
}

export type FarmerCosmeticKind = 'title' | 'badge' | 'sign' | 'decoration';

export interface FarmerCosmeticItem {
  id: string;
  kind: FarmerCosmeticKind;
  name: string;
  description: string;
  unlockLevel: number;
  iconKey: 'sprout' | 'award' | 'crown' | 'sign' | 'flower' | 'windmill' | 'lantern' | 'star';
}

export interface FarmerLevelReward {
  level: number;
  gold: number;
  cosmetics: FarmerCosmeticItem[];
  summary: string;
}

export interface FarmerLevelProgress {
  level: number;
  totalXp: number;
  currentLevelXp: number;
  xpForNextLevel: number;
  xpRemaining: number;
  percent: number;
}

export type FarmerXpActionType =
  | 'collect_products'
  | 'sell_products'
  | 'complete_daily_quest'
  | 'complete_daily_bonus'
  | 'buy_animal'
  | 'breed_animal'
  | 'upgrade_animal'
  | 'upgrade_building'
  | 'expand_farm'
  | 'craft_deli'
  | 'starter_milestone'
  | 'animal_care'
  | 'farm_milestone'
  | 'deli_order';

export type StarterStepId =
  | 'buy_first_chickens'
  | 'buy_starter_feed'
  | 'first_harvest'
  | 'first_sale_or_deli'
  | 'first_animal_upgrade'
  | 'expand_starter_flock';

export interface StarterProgressState {
  enabled: boolean;
  fastBoostActivated: boolean;
  fastCyclesRemaining: number;
  feedBoughtUnits: number;
  upgradedAnimalCount: number;
  claimedStepIds: StarterStepId[];
  dismissed: boolean;
}

export interface StarterStepDefinition {
  id: StarterStepId;
  order: number;
  title: string;
  description: string;
  target: number;
  unitLabel: string;
  rewardGold: number;
  rewardXp: number;
  actionLabel: string;
  targetTab: TabId;
}

export interface StarterStepViewModel {
  definition: StarterStepDefinition;
  progress: number;
  target: number;
  percent: number;
  completed: boolean;
  claimed: boolean;
}

export type FarmMilestoneId =
  | 'milestone_coop_6'
  | 'milestone_storage_lv2'
  | 'milestone_deli_5'
  | 'milestone_species_2'
  | 'milestone_nursery_unlock'
  | 'milestone_fold_1'
  | 'milestone_breeding_1'
  | 'milestone_deli_15'
  | 'milestone_expand_2'
  | 'milestone_apiary_or_barn_1';

export interface FarmMilestoneDefinition {
  id: FarmMilestoneId;
  order: number;
  title: string;
  description: string;
  target: number;
  unitLabel: string;
  rewardGold: number;
  rewardXp: number;
  actionLabel: string;
  targetTab: TabId;
}

export interface FarmMilestoneViewModel {
  definition: FarmMilestoneDefinition;
  progress: number;
  target: number;
  percent: number;
  unlocked: boolean;
  completed: boolean;
  claimed: boolean;
}

export interface FarmMilestonesState {
  claimedIds: FarmMilestoneId[];
}

export interface AnimalCareState {
  dateKey: string;
  dailyCount: number;
  lastCareAtBySpecies: Partial<Record<AnimalId, number>>;
  cycleCareCountBySpecies: Partial<Record<AnimalId, number>>;
}

export interface DeliOrderRequirement {
  recipeId: DeliProductId;
  amount: number;
}

export interface DeliOrderItem {
  id: string;
  customerTitle: string;
  requirements: DeliOrderRequirement[];
  rewardXp: number;
  rewardFeed: number;
  bonusMultiplier: number;
}

export interface DeliOrderSlotState {
  slotIndex: 0 | 1;
  order: DeliOrderItem | null;
  cooldownUntil: number | null;
}

export interface DeliOrdersState {
  dateKey: string;
  completedToday: number;
  slots: DeliOrderSlotState[];
  lastFreeRerollAt: number | null;
  orderSequence: number;
}

export type PlaceableSceneItemId =
  | 'decor_flowers'
  | 'decor_windmill'
  | 'decor_lantern';

export type FarmEstateThemeId =
  | 'classic'
  | 'artifact_wooden_village_house'
  | 'artifact_anatolian_adobe_house'
  | 'artifact_blacksea_highland_house'
  | 'artifact_aegean_stone_house'
  | 'artifact_bereket_manor'
  | 'artifact_vineyard_manor'
  | 'artifact_cappadocia_stone_house'
  | 'artifact_windmill_farmhouse'
  | 'artifact_golden_wheat_palace'
  | 'artifact_grand_farm_manor';

export type SceneZoneId = 'courtyard' | 'road_yard' | 'garden_meadow';

export interface ScenePosition {
  x: number; // 0..100 (% horizontal within unified farm stage)
  y: number; // 0..100 (% vertical within unified farm stage)
}

export interface FarmSceneLayoutState {
  positions: Partial<Record<PlaceableSceneItemId, ScenePosition>>;
}

export interface FarmerState {
  totalXp: number;
  level: number;
  claimedRewards: number[];
  unlockedCosmeticIds: string[];
  equippedTitleId: string;
  equippedBadgeId: string | null;
  equippedSignId: string;
  equippedDecorationId: string | null;
  equippedDecorationIds?: string[];
  hiddenDecorationIds?: string[];
  recordedXpTxIds: string[];
}

export type AdArtifactId =
  | 'artifact_wooden_village_house'
  | 'artifact_anatolian_adobe_house'
  | 'artifact_blacksea_highland_house'
  | 'artifact_aegean_stone_house'
  | 'artifact_bereket_manor'
  | 'artifact_vineyard_manor'
  | 'artifact_cappadocia_stone_house'
  | 'artifact_windmill_farmhouse'
  | 'artifact_golden_wheat_palace'
  | 'artifact_grand_farm_manor';

export type AdArtifactSlot = 'estate';

export interface AdArtifactDefinition {
  id: AdArtifactId;
  slot: AdArtifactSlot;
  name: string;
  description: string;
  requiredAds: number;
  slotLabel: string;
  architectureRegion: string;
}

export interface AdCollectionState {
  unlockedIds: AdArtifactId[];
  equippedEstateId: AdArtifactId | null;
  dismissedSlots?: AdArtifactSlot[];
}

export interface AdArtifactViewModel {
  definition: AdArtifactDefinition;
  unlocked: boolean;
  equipped: boolean;
  progress: number;
  remaining: number;
  percent: number;
}

export interface RewardedAdState {
  dateKey: string;
  watchedToday: number;
  lastWatchedAt: number | null;
  totalWatched: number;
  totalGoldEarned: number;
  claimedCallbackIds: string[];
  collection?: AdCollectionState;
}

export interface FarmGameState {
  version: number;
  gold: number;
  feedStock: number;
  premiumFeedStock: number;
  feedPreference: FeedQuality;
  animals: Record<AnimalId, number>;
  animalRoster: Record<AnimalId, AnimalInstance[]>;
  animalProgress: Record<AnimalId, number>;
  animalPremiumProgress: Record<AnimalId, number>;
  productCarry: Record<AnimalId, number>;
  qualityCarry: Record<AnimalId, number>;
  products: Record<ProductId, number>;
  qualityProducts: Record<ProductId, number>;
  deliStock: Record<DeliProductId, number>;
  qualityDeliStock: Record<DeliProductId, number>;
  offspring: BreedingOffspring[];
  upgrades: Record<UpgradeId, number>;
  farmExpansionLevel: number;
  totalGoldEarned: number;
  totalProductsProduced: number;
  totalProductsSold: number;
  soundEnabled: boolean;
  lastTickAt: number;
  history: TransactionLogItem[];
  achievements?: Partial<Record<AchievementId, AchievementUnlockRecord>>;
  achievementStats?: AchievementStats;
  quests?: FarmQuestsState;
  economyLedger?: Record<string, DailyEconomyRecord>;
  recordedTxIds?: string[];
  themeMode?: ThemeMode;
  farmer?: FarmerState;
  starter?: StarterProgressState;
  adRewards?: RewardedAdState;
  sceneLayout?: FarmSceneLayoutState;
  milestones?: FarmMilestonesState;
  care?: AnimalCareState;
  deliOrders?: DeliOrdersState;
  discoveredAnimals?: AnimalId[];
  discoveredDeli?: DeliProductId[];
}

export interface EconomyActionResult {
  state: FarmGameState;
  ok: boolean;
  message: string;
}

export interface HousingUsage {
  used: number;
  capacity: number;
}

export interface EconomyMetrics {
  totalAnimals: number;
  isProducing: boolean;
  pauseReason: 'no_animals' | 'no_feed' | 'warehouse_full' | null;
  activeFeedType: FeedQuality;
  usableFeedStock: number;
  totalFeedStock: number;
  feedPerHour: number;
  feedCapacity: number;
  warehouseUsed: number;
  warehouseCapacity: number;
  warehouseTotalValueGold: number;
  deliTotalValueGold: number;
  estimatedFeedSecondsLeft: number | null;
  housingUsage: Record<HousingType, HousingUsage>;
  nurseryUsed: number;
  nurseryCapacity: number;
  readyOffspringCount: number;
  effectiveMaxUpgradeLevel: number;
  farmExpansionMultiplier: number;
  grossGoldPerHour: number;
  netGoldPerHour: number;
}
