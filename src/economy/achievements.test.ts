import assert from 'node:assert/strict';
import test from 'node:test';
import {
  advanceSimulation,
  buyAnimal,
  craftDeliProduct,
  createInitialGameState,
  expandFarm,
  purchaseUpgrade,
  sellAllProducts,
  startBreeding,
} from './engine';
import {
  evaluateAchievements,
  getAchievementViewModels,
} from './achievements';
import { LEGACY_STORAGE_KEY_V1, STORAGE_KEY } from './config';
import { loadGameState } from '../services/storage';
import {
  AnimalId,
  DeliProductId,
  ProductId,
  TransactionType,
  UpgradeId,
} from '../types/game';

const T0 = 1_700_000_000_000;

test('A1. Gerçek oyun hareketleri başarımları doğru ilerletir ve ödülleri bir kez verir', () => {
  let state = createInitialGameState(T0);
  state = {
    ...state,
    gold: 25000,
    feedStock: 150,
    upgrades: {
      ...state.upgrades,
      [UpgradeId.COOP_CAPACITY]: 2, // 20 kapasite
      [UpgradeId.WAREHOUSE_STORAGE]: 2, // 240 kapasite
    },
  };

  // 10 hayvan satın al (4 farklı tür -> ten_animals + species_diversity)
  const r1 = buyAnimal(state, AnimalId.MANISA_CHICKEN, 4, T0 + 1000);
  assert.equal(r1.ok, true);
  const r2 = buyAnimal(r1.state, AnimalId.ZIBRIT_CHICKEN, 2, T0 + 2000);
  assert.equal(r2.ok, true);
  const r3 = buyAnimal(r2.state, AnimalId.DENIZLI_CHICKEN, 2, T0 + 3000);
  assert.equal(r3.ok, true);
  const r4 = buyAnimal(r3.state, AnimalId.ANDALUSIAN_CHICKEN, 2, T0 + 4000);
  assert.equal(r4.ok, true);

  const goldBeforeEval = r4.state.gold;
  const eval1 = evaluateAchievements(r4.state, T0 + 4000);
  const unlockedIds1 = new Set(eval1.newlyUnlocked.map((a) => a.id));

  assert.equal(unlockedIds1.has('first_1000_gold'), true);
  assert.equal(unlockedIds1.has('wealth_10000'), true);
  assert.equal(unlockedIds1.has('ten_animals'), true);
  assert.equal(unlockedIds1.has('species_diversity'), true);

  const expectedReward1 = eval1.newlyUnlocked.reduce((sum, a) => sum + a.rewardGold, 0);
  assert.equal(eval1.state.gold, goldBeforeEval + expectedReward1);

  // Aynı state tekrar değerlendirildiğinde hiçbir başarım ikinci kez açılmaz ve ikinci ödül verilmez
  const evalRepeat = evaluateAchievements(eval1.state, T0 + 5000);
  assert.equal(evalRepeat.newlyUnlocked.length, 0);
  assert.equal(evalRepeat.state.gold, eval1.state.gold);

  // Yetiştiricilik alanını aç + seviye 3 barınak yükseltmesi + arazi genişletme + yetiştiricilik
  const upNursery = purchaseUpgrade(evalRepeat.state, UpgradeId.NURSERY_CAPACITY, T0 + 6000);
  assert.equal(upNursery.ok, true);
  const upCoop3 = purchaseUpgrade(upNursery.state, UpgradeId.COOP_CAPACITY, T0 + 7000);
  assert.equal(upCoop3.ok, true);
  const exp = expandFarm(upCoop3.state, T0 + 8000);
  assert.equal(exp.ok, true);

  // Hayvanları yetişkinliğe getir (30 dk) ve yetiştiricilik başlat
  const aged = advanceSimulation(exp.state, T0 + 40 * 60 * 1000);
  const breed = startBreeding(aged.state, AnimalId.MANISA_CHICKEN, T0 + 40 * 60 * 1000 + 100);
  assert.equal(breed.ok, true);

  const eval2 = evaluateAchievements(breed.state, T0 + 40 * 60 * 1000 + 100, {
    breedingStarted: 1,
  });
  const unlockedIds2 = new Set(eval2.newlyUnlocked.map((a) => a.id));
  assert.equal(unlockedIds2.has('nursery_unlock'), true);
  assert.equal(unlockedIds2.has('facility_upgrade_3'), true);
  assert.equal(unlockedIds2.has('first_land_expansion'), true);
  assert.equal(unlockedIds2.has('first_breeding'), true);

  // Şarküteri ürünü üret
  const withEggs = {
    ...eval2.state,
    products: { ...eval2.state.products, [ProductId.EGG]: 12 },
  };
  const crafted = craftDeliProduct(withEggs, DeliProductId.EGG_CARTON, 1, T0 + 41 * 60 * 1000);
  assert.equal(crafted.ok, true);

  const eval3 = evaluateAchievements(crafted.state, T0 + 41 * 60 * 1000, { deliCrafted: 1 });
  assert.equal(eval3.newlyUnlocked.some((a) => a.id === 'first_deli'), true);

  // 100 ürün üretimi & 500 satış kontrolü
  const withProduction = {
    ...eval3.state,
    totalProductsProduced: 120,
    products: { ...eval3.state.products, [ProductId.EGG]: 500 },
  };
  const sold = sellAllProducts(withProduction, T0 + 42 * 60 * 1000);
  assert.equal(sold.ok, true);

  const eval4 = evaluateAchievements(sold.state, T0 + 42 * 60 * 1000);
  const unlockedIds4 = new Set(eval4.newlyUnlocked.map((a) => a.id));
  assert.equal(unlockedIds4.has('produce_100'), true);
  assert.equal(unlockedIds4.has('sales_500_products'), true);

  // Tekrar değerlendirmede altın ve kilit listesi birebir aynı kalmalı
  const goldBeforeNoop = eval4.state.gold;
  const eval5 = evaluateAchievements(eval4.state, T0 + 43 * 60 * 1000);
  assert.equal(eval5.newlyUnlocked.length, 0);
  assert.equal(eval5.state.gold, goldBeforeNoop);
});

test('A2. Eski kayıtlar (v2/v3 ve v1) korunur; anlaşılamayan geçmiş işlemler varsayılmaz', () => {
  // achievements alanı olmayan eski bir kayıt simülasyonu:
  // - totalProductsProduced = 150 (doğrudan biliniyor -> produce_100 açılmalı)
  // - gold = 420 (şu an 420 -> first_1000_gold açılmamalı, geçmişte 1000 biriktirdiği varsayılmamalı)
  // - nursery_capacity = 1, ancak offspring=[] ve history=[] -> nursery_unlock açılır, first_breeding AÇILMAZ!
  // - deliStock=0 ve history=[] -> first_deli AÇILMAZ!
  const legacyV3WithoutAchievements = {
    version: 3,
    gold: 420,
    feedStock: 45,
    premiumFeedStock: 5,
    feedPreference: 'standard',
    animals: { [AnimalId.MANISA_CHICKEN]: 3 },
    animalRoster: {
      [AnimalId.MANISA_CHICKEN]: [
        { id: 'old-1', speciesId: AnimalId.MANISA_CHICKEN, level: 2, acquiredAt: T0 - 50000 },
        { id: 'old-2', speciesId: AnimalId.MANISA_CHICKEN, level: 1, acquiredAt: T0 - 50000 },
        { id: 'old-3', speciesId: AnimalId.MANISA_CHICKEN, level: 1, acquiredAt: T0 - 50000 },
      ],
    },
    products: { [ProductId.EGG]: 8 },
    upgrades: {
      [UpgradeId.COOP_CAPACITY]: 1,
      [UpgradeId.FOLD_CAPACITY]: 1,
      [UpgradeId.APIARY_CAPACITY]: 1,
      [UpgradeId.BARN_CAPACITY]: 1,
      [UpgradeId.FEED_STORAGE]: 1,
      [UpgradeId.WAREHOUSE_STORAGE]: 1,
      [UpgradeId.NURSERY_CAPACITY]: 1,
    },
    farmExpansionLevel: 1,
    totalGoldEarned: 600,
    totalProductsProduced: 150,
    totalProductsSold: 120,
    soundEnabled: false,
    lastTickAt: T0,
    history: [],
  };

  let savedRaw = '';
  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) =>
        k === STORAGE_KEY ? JSON.stringify(legacyV3WithoutAchievements) : null,
      setItem: (_k: string, val: string) => {
        savedRaw = val;
      },
    },
  };

  const loaded = loadGameState();
  assert.equal(loaded.gold, 420);
  assert.equal(loaded.animals[AnimalId.MANISA_CHICKEN], 3);
  assert.equal(loaded.animalRoster[AnimalId.MANISA_CHICKEN].length, 3);
  assert.equal(loaded.animalRoster[AnimalId.MANISA_CHICKEN][0].level, 2);
  assert.equal(loaded.soundEnabled, false);

  const evaluated = evaluateAchievements(loaded, T0 + 1000);
  const viewModels = getAchievementViewModels(evaluated.state);
  const byId = new Map(viewModels.map((vm) => [vm.definition.id, vm]));

  assert.equal(byId.get('produce_100')?.unlocked, true);
  assert.equal(byId.get('nursery_unlock')?.unlocked, true);

  // Geçmişten anlaşılamayan işlemler gerçekleşmiş varsayılmaz:
  assert.equal(byId.get('first_1000_gold')?.unlocked, false);
  assert.equal(byId.get('first_1000_gold')?.progress, 620); // 420 + 80 (produce_100 ödülü) + 120 (nursery_unlock ödülü) = 620
  assert.equal(byId.get('first_breeding')?.unlocked, false);
  assert.equal(byId.get('first_deli')?.unlocked, false);
  assert.equal(byId.get('first_land_expansion')?.unlocked, false);

  // Eğer kayıtlı işlem geçmişinde şarküteri üretimi varsa bunu algılamalı
  const withHistoryDeli = {
    ...loaded,
    history: [
      {
        id: 'h-1',
        type: TransactionType.CRAFT_DELI,
        title: '1x Koli',
        detail: '6 yumurta işlendi',
        goldDelta: 0,
        timestamp: T0 - 1000,
      },
    ],
  };
  const evalHistory = evaluateAchievements(withHistoryDeli, T0 + 2000);
  assert.equal(Boolean(evalHistory.state.achievements?.first_deli), true);

  // v1 kaydı da sorunsuz aktarılır
  const legacyV1 = {
    gold: 1250,
    feedStock: 20,
    chickens: { [AnimalId.MANISA_CHICKEN]: 4 },
    eggStock: 10,
    cycleProgress: 0.5,
    totalEggsProduced: 110,
    totalEggsSold: 90,
    totalGoldEarned: 450,
    soundEnabled: true,
    lastTickAt: T0,
  };
  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => (k === LEGACY_STORAGE_KEY_V1 ? JSON.stringify(legacyV1) : null),
      setItem: (_k: string, val: string) => {
        savedRaw = val;
      },
    },
  };
  const migratedV1 = loadGameState();
  assert.equal(migratedV1.gold, 1250);
  assert.equal(migratedV1.animals[AnimalId.MANISA_CHICKEN], 4);
  assert.equal(migratedV1.totalProductsProduced, 110);
  assert.ok(savedRaw.length > 0);
  const evalV1 = evaluateAchievements(migratedV1, T0 + 1000);
  assert.equal(Boolean(evalV1.state.achievements?.first_1000_gold), true);
  assert.equal(Boolean(evalV1.state.achievements?.produce_100), true);
});

test('A3. Başarımlar ekranı ve ilgili bileşenler hatasız render edilir', async () => {
  const React = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { GameProvider } = await import('../context/GameContext');
  const { AchievementsView } = await import('../components/AchievementsView');
  const { TopBar } = await import('../components/TopBar');
  const { PastoralBackdrop } = await import('../components/PastoralBackdrop');

  const sample = createInitialGameState(T0);
  sample.gold = 1500;
  sample.totalProductsProduced = 120;

  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => (k === STORAGE_KEY ? JSON.stringify(sample) : null),
      setItem: () => {},
    },
  };

  const html = renderToStaticMarkup(
    React.createElement(
      GameProvider,
      null,
      React.createElement(PastoralBackdrop),
      React.createElement(TopBar, { onOpenReset: () => {} }),
      React.createElement(AchievementsView),
    ),
  );

  assert.match(html, /Çiftlik Başarımları/);
  assert.match(html, /Ekonomi/);
  assert.match(html, /Hayvanlar/);
  assert.match(html, /Üretim/);
  assert.match(html, /Çiftlik Gelişimi/);
  assert.match(html, /İlk Birikim/);
  assert.match(html, /Tamamlandı/);
  assert.match(html, /Kilitli/);
});
