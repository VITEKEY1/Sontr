import assert from 'node:assert/strict';
import test from 'node:test';
import { getAnimalCareSpeciesStatus, syncAnimalCarePeriod } from './animalCare';
import {
  ANIMAL_CARE_CONFIG,
  ANIMAL_CATALOG,
  DELI_ORDER_CONFIG,
  DELI_RECIPES,
  GAME_BALANCE_CONFIG,
  LEGACY_STORAGE_KEY_V1,
  STARTER_CONFIG,
  STORAGE_KEY,
} from './config';
import {
  canFulfillDeliOrderWithQuality,
  createInitialDeliOrdersState,
  fulfillDeliOrder,
  getDeliOrderPayoutGold,
  getDeliOrderStatus,
  getEligibleDeliRecipes,
  rerollDeliOrders,
  syncDeliOrdersPeriod,
} from './deliOrders';
import {
  advanceSimulation,
  buyAnimal,
  buyFeed,
  careForSpecies,
  createInitialGameState,
  getUpgradeCapacity,
  purchaseUpgrade,
  setFeedPreference,
  startBreeding,
} from './engine';
import {
  claimFarmMilestone,
  FARM_MILESTONES,
  getClaimableMilestoneCount,
  getFarmMilestoneViewModels,
  isStarterGuideCompletedOrClosed,
} from './milestones';
import { getEffectiveAnimalCycleSeconds, getStarterTierDurationSeconds } from './starter';
import { loadGameState } from '../services/storage';
import {
  AnimalId,
  DeliProductId,
  ProductId,
  UpgradeId,
} from '../types/game';

const T0 = new Date(2026, 5, 10, 10, 0, 0).getTime();

test('N1. Kademeli 12 başlangıç döngüsü: 180s -> 480s -> 1080s -> normal ve 6 saat offline sınırı', () => {
  assert.equal(getStarterTierDurationSeconds(12), 180);
  assert.equal(getStarterTierDurationSeconds(9), 180);
  assert.equal(getStarterTierDurationSeconds(8), 480);
  assert.equal(getStarterTierDurationSeconds(5), 480);
  assert.equal(getStarterTierDurationSeconds(4), 1080);
  assert.equal(getStarterTierDurationSeconds(1), 1080);
  assert.equal(getStarterTierDurationSeconds(0), 0);

  let state = createInitialGameState(T0);
  state = buyAnimal(state, AnimalId.MANISA_CHICKEN, 1, T0).state;
  assert.equal(state.starter?.fastCyclesRemaining, 12);

  // 4x 180s = 720s -> 8 hak kalır
  state = advanceSimulation(state, T0 + 720_000).state;
  assert.equal(state.starter?.fastCyclesRemaining, 8);
  assert.equal(state.products[ProductId.EGG], 4);

  // 4x 480s = 1920s -> 4 hak kalır
  state = advanceSimulation(state, state.lastTickAt + 1920_000).state;
  assert.equal(state.starter?.fastCyclesRemaining, 4);
  assert.equal(state.products[ProductId.EGG], 8);

  // 4x 1080s = 4320s -> 0 hak kalır
  state = advanceSimulation(state, state.lastTickAt + 4320_000).state;
  assert.equal(state.starter?.fastCyclesRemaining, 0);
  assert.equal(state.products[ProductId.EGG], 12);
  assert.equal(
    getEffectiveAnimalCycleSeconds(state, AnimalId.MANISA_CHICKEN),
    ANIMAL_CATALOG[AnimalId.MANISA_CHICKEN].cycleSeconds,
  );

  // Ambar doluyken hızlı döngü hakkı düşmez
  let fullWarehouseState = createInitialGameState(T0);
  fullWarehouseState = buyAnimal(fullWarehouseState, AnimalId.MANISA_CHICKEN, 1, T0).state;
  fullWarehouseState.products[ProductId.EGG] = getUpgradeCapacity(
    UpgradeId.WAREHOUSE_STORAGE,
    fullWarehouseState.upgrades[UpgradeId.WAREHOUSE_STORAGE] || 1,
    fullWarehouseState.farmExpansionLevel || 1,
  );
  const fullSim = advanceSimulation(fullWarehouseState, T0 + 180_000);
  assert.equal(fullSim.producedNow, 0);
  assert.equal(fullSim.state.starter?.fastCyclesRemaining, 12);

  // 6 saatlik offline sınırı korunur: 10 saat geçse de en fazla 6 saatlik (21600s) üretim yapılır
  // 12 hızlı döngü (6960s) + kalan 14640s / 3600s = 4 normal döngü -> toplam 16 yumurta (10 saatte 20 olurdu)
  let offlineState = createInitialGameState(T0);
  offlineState = buyAnimal(offlineState, AnimalId.MANISA_CHICKEN, 1, T0).state;
  offlineState = buyFeed(offlineState, 40, 'standard', T0).state;
  const sim10h = advanceSimulation(offlineState, T0 + 10 * 3_600_000);
  assert.equal(sim10h.producedNow, 16);
  assert.equal(sim10h.state.starter?.fastCyclesRemaining, 0);
});

test('N2. Kalıcı Çiftlik Hedefleri: 10 aşama, toplam 1375 altın + 555 XP, sıralı kilit ve Aşama 10 hayvan kontrolü', () => {
  const totalGold = FARM_MILESTONES.reduce((sum, m) => sum + m.rewardGold, 0);
  const totalXp = FARM_MILESTONES.reduce((sum, m) => sum + m.rewardXp, 0);
  assert.equal(FARM_MILESTONES.length, 10);
  assert.equal(totalGold, 1375);
  assert.equal(totalXp, 555);

  let state = createInitialGameState(T0);
  assert.equal(isStarterGuideCompletedOrClosed(state), false);
  assert.equal(getClaimableMilestoneCount(state), 0);

  // Starter rehberi kapandığında 1. aşama açılır
  state.starter = { ...state.starter!, dismissed: true };
  assert.equal(isStarterGuideCompletedOrClosed(state), true);

  // Hedefleri tamamla ama 1. alınmadan 2. alınamaz
  state.animals[AnimalId.MANISA_CHICKEN] = 6;
  state.upgrades[UpgradeId.FEED_STORAGE] = 2;
  const outOfOrder = claimFarmMilestone(state, 'milestone_storage_lv2', T0);
  assert.equal(outOfOrder.ok, false);

  // Sıralı olarak 1..9 al
  state.achievementStats = {
    ...(state.achievementStats || {
      peakGold: 0,
      peakAnimals: 0,
      totalDeliCrafted: 0,
      totalBred: 0,
      peakSpeciesCount: 0,
    }),
    totalDeliCrafted: 15,
    totalBred: 1,
    peakSpeciesCount: 2,
  };
  state.upgrades[UpgradeId.NURSERY_CAPACITY] = 1;
  state.animals[AnimalId.ROMANOV_SHEEP] = 1;
  state.farmExpansionLevel = 2;

  // Aşama 10 kontrolü: APIARY_CAPACITY veya BARN_CAPACITY Lv.2 bile olsa hayvan yoksa tamamlanmaz!
  state.upgrades[UpgradeId.APIARY_CAPACITY] = 2;
  state.upgrades[UpgradeId.BARN_CAPACITY] = 2;
  const vmsBeforeAnimal = getFarmMilestoneViewModels(state);
  const stage10Before = vmsBeforeAnimal.find((m) => m.definition.id === 'milestone_apiary_or_barn_1')!;
  assert.equal(stage10Before.completed, false);
  assert.equal(stage10Before.progress, 0);

  for (const m of FARM_MILESTONES.slice(0, 9)) {
    const res = claimFarmMilestone(state, m.id, T0 + m.order * 1000);
    assert.equal(res.ok, true, `${m.id} alınabilmeli: ${res.message}`);
    state = res.state;
  }

  // Aşama 10: arılık veya ahır hayvanı yokken claim edilemez
  const failStage10 = claimFarmMilestone(state, 'milestone_apiary_or_barn_1', T0 + 20_000);
  assert.equal(failStage10.ok, false);

  // 1 Bal Arısı eklenince Aşama 10 açılır ve tek seferlik alınır
  state.animals[AnimalId.ITALIAN_BEE] = 1;
  assert.equal(getClaimableMilestoneCount(state), 1);
  const okStage10 = claimFarmMilestone(state, 'milestone_apiary_or_barn_1', T0 + 21_000);
  assert.equal(okStage10.ok, true);
  assert.equal(claimFarmMilestone(okStage10.state, 'milestone_apiary_or_barn_1', T0 + 22_000).ok, false);
  assert.equal(getClaimableMilestoneCount(okStage10.state), 0);
});

test('N3. Hayvan Bakımı: yem kesintisi, standard tercih koruması, premium sync, 15dk cooldown, 2/döngü ve 16/gün limiti', () => {
  // 1) Normal yem tercihinde kaliteli yem korunur
  let state = createInitialGameState(T0);
  state.feedStock = 0.1;
  state.premiumFeedStock = 20;
  state = setFeedPreference(state, 'standard').state;
  state = buyAnimal(state, AnimalId.MANISA_CHICKEN, 1, T0).state; // feedPerCycle = 1, %12 = 0.12 yem gerekir

  const noStdFeed = careForSpecies(state, AnimalId.MANISA_CHICKEN, T0 + 1000);
  assert.equal(noStdFeed.ok, false);
  assert.equal(noStdFeed.state.premiumFeedStock, 20);

  // 2) Normal yem yeterli -> +%12 ilerleme, 0.12 kesinti, 15 dk cooldown, döngü sayısı 1/2
  state.feedStock = 10;
  const care1 = careForSpecies(state, AnimalId.MANISA_CHICKEN, T0 + 2000);
  assert.equal(care1.ok, true);
  assert.ok(Math.abs((care1.state.animalProgress[AnimalId.MANISA_CHICKEN] || 0) - 0.12) < 1e-6);
  assert.equal(care1.state.feedStock, 9.88);
  assert.equal(care1.state.premiumFeedStock, 20);
  assert.equal(care1.state.care?.cycleCareCountBySpecies[AnimalId.MANISA_CHICKEN], 1);
  assert.equal(care1.state.care?.dailyCount, 1);

  // Cooldown aktifken reddedilir
  const tooSoon = careForSpecies(care1.state, AnimalId.MANISA_CHICKEN, T0 + 300_000);
  assert.equal(tooSoon.ok, false);

  // 15 dk (900s) sonra 2. bakım -> 2/2 döngü limiti
  const care2 = careForSpecies(care1.state, AnimalId.MANISA_CHICKEN, T0 + 2000 + 900_000);
  assert.equal(care2.ok, true);
  assert.equal(care2.state.care?.cycleCareCountBySpecies[AnimalId.MANISA_CHICKEN], 2);

  // 15 dk sonra bile aynı döngüde 3. bakım yapılamaz
  const thirdSameCycle = careForSpecies(care2.state, AnimalId.MANISA_CHICKEN, T0 + 2000 + 1_800_000);
  assert.equal(thirdSameCycle.ok, false);

  // 3) Ambar doluyken veya kısmi teslimatta cycleCareCount sıfırlanmaz; yalnızca tam teslimatta sıfırlanır
  let partialState = { ...care2.state };
  const cap = getUpgradeCapacity(
    UpgradeId.WAREHOUSE_STORAGE,
    partialState.upgrades[UpgradeId.WAREHOUSE_STORAGE] || 1,
    partialState.farmExpansionLevel || 1,
  );
  partialState.animals[AnimalId.MANISA_CHICKEN] = 2;
  partialState.animalProgress[AnimalId.MANISA_CHICKEN] = 0.99;
  partialState.products[ProductId.EGG] = cap - 1; // 2 yerine 1 sığar (kısmi teslimat)
  const partialSim = advanceSimulation(partialState, partialState.lastTickAt + 10_000);
  assert.equal(partialSim.producedNow, 1);
  assert.equal(partialSim.state.care?.cycleCareCountBySpecies[AnimalId.MANISA_CHICKEN], 2);

  // Tam teslimat olunca cycleCareCount 0'lanır
  partialState.products[ProductId.EGG] = 0;
  const fullSim = advanceSimulation(partialState, partialState.lastTickAt + 10_000);
  assert.equal(fullSim.producedNow, 2);
  assert.equal(fullSim.state.care?.cycleCareCountBySpecies[AnimalId.MANISA_CHICKEN], 0);

  // 4) Bakım ile %100'e ulaşma anında teslimat yapar ve starter fastCyclesRemaining'i 1 azaltır
  let finishState = createInitialGameState(T0);
  finishState = buyAnimal(finishState, AnimalId.MANISA_CHICKEN, 1, T0).state;
  finishState.animalProgress[AnimalId.MANISA_CHICKEN] = 0.92; // effectiveGain = 0.08
  finishState = setFeedPreference(finishState, 'premium').state;
  finishState.premiumFeedStock = 5;
  finishState.animalPremiumProgress[AnimalId.MANISA_CHICKEN] = 0.92;
  const finishRes = careForSpecies(finishState, AnimalId.MANISA_CHICKEN, T0 + 1000);
  assert.equal(finishRes.ok, true);
  assert.equal(finishRes.producedNow, 1);
  assert.equal(finishRes.state.starter?.fastCyclesRemaining, 11);
  assert.equal(finishRes.state.care?.cycleCareCountBySpecies[AnimalId.MANISA_CHICKEN], 0);
  assert.equal(
    (finishRes.state.products[ProductId.EGG] || 0) +
      (finishRes.state.qualityProducts[ProductId.EGG] || 0),
    1,
  );

  // 5) Günlük 16 bakım limiti ve ertesi gün sıfırlanması
  let dailyState = createInitialGameState(T0);
  dailyState = buyAnimal(dailyState, AnimalId.MANISA_CHICKEN, 1, T0).state;
  dailyState.care = {
    dateKey: dailyState.care!.dateKey,
    dailyCount: ANIMAL_CARE_CONFIG.maxDailyCares,
    lastCareAtBySpecies: {},
    cycleCareCountBySpecies: {},
  };
  const blockedDaily = careForSpecies(dailyState, AnimalId.MANISA_CHICKEN, T0 + 1000);
  assert.equal(blockedDaily.ok, false);
  const statusBlocked = getAnimalCareSpeciesStatus(dailyState, AnimalId.MANISA_CHICKEN, T0 + 1000);
  assert.equal(statusBlocked.blockReason, 'daily_limit');

  const nextDay = T0 + 24 * 3_600_000;
  const syncedNextDay = syncAnimalCarePeriod(dailyState, nextDay);
  assert.equal(syncedNextDay.care?.dailyCount, 0);
  const okNextDay = careForSpecies(syncedNextDay, AnimalId.MANISA_CHICKEN, nextDay);
  assert.equal(okNextDay.ok, true);
});

test('N4. Şarküteri Köy Siparişleri: uygun havuz, +%15 bonus, yem sınırı, 30dk slot ve 60dk yenileme, 6/gün limiti', () => {
  let state = createInitialGameState(T0);
  // Başlangıçta hiç hayvan yokken güvenli yedek olarak EGG_CARTON gelir
  assert.deepEqual(
    getEligibleDeliRecipes(state).map((r) => r.id),
    [DeliProductId.EGG_CARTON],
  );

  state.deliOrders = createInitialDeliOrdersState(state, T0);
  assert.equal(state.deliOrders.slots.length, 2);
  assert.ok(state.deliOrders.slots[0].order && state.deliOrders.slots[1].order);

  // Slot 0 siparişi için stok hazırla ve +%15 ödemeyi doğrula
  const order0 = state.deliOrders.slots[0].order!;
  for (const req of order0.requirements) {
    state.deliStock[req.recipeId] = req.amount;
  }
  const payoutStd = getDeliOrderPayoutGold(order0, 'standard');
  const expectedBase = order0.requirements.reduce(
    (s, r) => s + r.amount * DELI_RECIPES[r.recipeId].sellPriceGold,
    0,
  );
  assert.equal(payoutStd.baseGold, expectedBase);
  assert.equal(payoutStd.finalGold, Math.round(expectedBase * DELI_ORDER_CONFIG.orderBonusMultiplier));

  const goldBefore = state.gold;
  const fulfillRes = fulfillDeliOrder(state, 0, 'standard', T0 + 5_000);
  assert.equal(fulfillRes.ok, true);
  state = fulfillRes.state;
  assert.equal(state.gold, goldBefore + payoutStd.finalGold);
  assert.equal(state.deliOrders!.completedToday, 1);
  assert.equal(state.deliOrders!.slots[0].order, null);
  assert.equal(
    state.deliOrders!.slots[0].cooldownUntil,
    T0 + 5_000 + DELI_ORDER_CONFIG.slotCooldownSeconds * 1000,
  );
  // Stok atomik düşer
  for (const req of order0.requirements) {
    assert.equal(state.deliStock[req.recipeId] || 0, 0);
  }

  // 30 dk geçmeden slot 0 yenilenmez, 30 dk sonra yeni sipariş gelir
  const before30m = syncDeliOrdersPeriod(state, T0 + 5_000 + 1799_000);
  assert.equal(before30m.deliOrders!.slots[0].order, null);
  const after30m = syncDeliOrdersPeriod(state, T0 + 5_000 + 1800_000);
  assert.ok(after30m.deliOrders!.slots[0].order);

  // Yem bonusu feedCapacity üzerine çıkmaz
  state = after30m;
  const feedCap = getUpgradeCapacity(
    UpgradeId.FEED_STORAGE,
    state.upgrades[UpgradeId.FEED_STORAGE] || 1,
    state.farmExpansionLevel || 1,
  );
  state.feedStock = feedCap - 1;
  const slot1Order = state.deliOrders!.slots[1].order!;
  slot1Order.rewardFeed = 5;
  for (const req of slot1Order.requirements) {
    state.qualityDeliStock[req.recipeId] = req.amount;
  }
  assert.equal(canFulfillDeliOrderWithQuality(state, slot1Order, 'quality'), true);
  const qualRes = fulfillDeliOrder(state, 1, 'quality', T0 + 2_000_000);
  assert.equal(qualRes.ok, true);
  assert.equal(qualRes.state.feedStock, feedCap);

  // Yenileme 60 dk cooldown kontrolü
  const reroll1 = rerollDeliOrders(qualRes.state, T0 + 2_100_000);
  assert.equal(reroll1.ok, true);
  const rerollSoon = rerollDeliOrders(reroll1.state, T0 + 2_200_000);
  assert.equal(rerollSoon.ok, false);
  const statusAfterReroll = getDeliOrderStatus(reroll1.state, T0 + 2_200_000);
  assert.equal(statusAfterReroll.canReroll, false);
  assert.ok(statusAfterReroll.rerollCooldownRemainingSeconds > 3400);

  // Günlük 6 sipariş limiti ve ertesi gün sıfırlanması
  let capState = reroll1.state;
  capState.deliOrders!.completedToday = DELI_ORDER_CONFIG.maxDailyOrders;
  const blockedCap = fulfillDeliOrder(capState, 0, 'standard', T0 + 2_200_000);
  assert.equal(blockedCap.ok, false);
  const tomorrow = T0 + 24 * 3_600_000;
  const resetNextDay = syncDeliOrdersPeriod(capState, tomorrow);
  assert.equal(resetNextDay.deliOrders!.completedToday, 0);
});

test('N5. v1/v2/v3/v4 save migration ve Gündüz/Gece SSR render uyumluluğu', async () => {
  // 1) v1 legacy save
  const legacyV1 = {
    gold: 210,
    feedStock: 19,
    chickens: { [AnimalId.MANISA_CHICKEN]: 3 },
    eggStock: 5,
    lastTickAt: T0 - 30_000,
  };
  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => (k === LEGACY_STORAGE_KEY_V1 ? JSON.stringify(legacyV1) : null),
      setItem: () => {},
    },
  };
  const v1 = loadGameState();
  assert.equal(v1.gold, 210);
  assert.equal(v1.starter?.fastCyclesRemaining, 0);
  assert.deepEqual(v1.milestones?.claimedIds, []);
  assert.equal(v1.care?.dailyCount, 0);
  assert.equal(v1.deliOrders?.slots.length, 2);

  // 2) v2/v3/v4 saves
  for (const version of [2, 3, 4]) {
    const legacy = {
      version,
      gold: 500,
      feedStock: 40,
      animals: { [AnimalId.MANISA_CHICKEN]: 4 },
      lastTickAt: T0 - 20_000,
      history: [],
    };
    (globalThis as Record<string, unknown>).window = {
      localStorage: {
        getItem: (k: string) => (k === STORAGE_KEY ? JSON.stringify(legacy) : null),
        setItem: () => {},
      },
    };
    const loaded = loadGameState();
    assert.equal(loaded.gold, 500);
    assert.equal(loaded.starter?.enabled, false);
    assert.equal(loaded.starter?.fastCyclesRemaining, 0);
    assert.deepEqual(loaded.milestones?.claimedIds, []);
    assert.ok(loaded.care);
    assert.equal(loaded.deliOrders?.slots.length, 2);
  }

  // 3) Gündüz ve Gece modlarında 4 yeni UI görünümü hatasız SSR render edilir
  const React = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { GameProvider } = await import('../context/GameContext');
  const { FarmHomeView } = await import('../components/FarmHomeView');
  const { HousingView } = await import('../components/HousingView');
  const { QuestsView } = await import('../components/QuestsView');
  const { DeliView } = await import('../components/DeliView');

  let uiSample = createInitialGameState(Date.now());
  uiSample = buyAnimal(uiSample, AnimalId.MANISA_CHICKEN, 2, Date.now()).state;
  uiSample.starter = { ...uiSample.starter!, dismissed: true };
  uiSample.deliOrders = createInitialDeliOrdersState(uiSample, Date.now());

  for (const mode of ['day', 'night'] as const) {
    uiSample.themeMode = mode;
    (globalThis as Record<string, unknown>).window = {
      localStorage: {
        getItem: (k: string) => (k === STORAGE_KEY ? JSON.stringify(uiSample) : null),
        setItem: () => {},
      },
    };

    const html = renderToStaticMarkup(
      React.createElement(
        GameProvider,
        null,
        React.createElement(FarmHomeView),
        React.createElement(HousingView),
        React.createElement(QuestsView),
        React.createElement(DeliView),
      ),
    );

    assert.ok(html.includes('Çiftlik Hedefleri'));
    assert.ok(html.includes('Hayvan Bakımı'));
    assert.ok(html.includes('Köy Siparişleri'));
    assert.ok(html.includes('Siparişleri Yenile'));
  }

  // Check breeding + upgrade imports didn't regress in starter config
  assert.equal(STARTER_CONFIG.fastCyclesCount, 12);
  let breedCheck = createInitialGameState(T0);
  breedCheck = purchaseUpgrade(
    { ...breedCheck, gold: 2000 },
    UpgradeId.NURSERY_CAPACITY,
    T0,
  ).state;
  assert.equal(startBreeding(breedCheck, AnimalId.MANISA_CHICKEN, T0).ok, false);
});
