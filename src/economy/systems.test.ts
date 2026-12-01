import assert from 'node:assert/strict';
import test from 'node:test';
import { evaluateAchievements } from './achievements';
import { STORAGE_KEY } from './config';
import { fulfillDeliOrder, createInitialDeliOrdersState } from './deliOrders';
import {
  compute7DayEconomySummary,
  getLocalDateKey,
  pruneEconomyLedger,
  recordGoldTransaction,
} from './economyStats';
import {
  buyAnimal,
  buyFeed,
  craftDeliBatch,
  craftDeliProduct,
  createInitialGameState,
  sellAllDeliProducts,
  sellDeliProduct,
} from './engine';
import { FARMER_XP_RATES, grantFarmerXp } from './farmerProfile';
import {
  DAILY_ALL_COMPLETE_BONUS,
  DAILY_QUEST_COUNT,
  QUEST_TEMPLATES,
  advanceQuestsProgress,
  claimDailyBonus,
  claimQuestReward,
  createInitialQuestsState,
  syncQuestsPeriod,
} from './quests';
import {
  clearGameState,
  exportGameStateJson,
  importGameStateJson,
  loadGameState,
} from '../services/storage';
import { AnimalId, DeliProductId, ProductId } from '../types/game';

const DAY_1_NOON = new Date(2026, 4, 10, 12, 0, 0).getTime();
const DAY_2_MIDNIGHT_PLUS = new Date(2026, 4, 11, 0, 5, 0).getTime();

test('S1. Günlük görevler üretilir, gerçek işlemlerle ilerler, tek seferlik ödül verir ve 00:00 sonrası yenilenir', () => {
  let state = createInitialGameState(DAY_1_NOON);
  state = { ...state, quests: createInitialQuestsState(DAY_1_NOON) };

  const initialQuests = state.quests!.daily.quests;
  assert.ok(initialQuests.length >= 3 && initialQuests.length <= 5);
  assert.equal(initialQuests.length, DAILY_QUEST_COUNT);
  assert.equal(state.quests!.daily.periodKey, getLocalDateKey(DAY_1_NOON));

  // Tüm 7 aksiyon tipinden mevcut görevlere ilerleme uygula
  const deltaAll = {
    collect_products: 50,
    sell_products: 50,
    buy_feed: 50,
    upgrade_animal: 5,
    craft_deli: 5,
    start_breeding: 5,
    upgrade_building: 5,
  };
  const prog = advanceQuestsProgress(state, deltaAll, DAY_1_NOON + 1000);
  assert.equal(prog.newlyCompleted.length, DAILY_QUEST_COUNT);
  state = prog.state;

  // Tüm görevler tamamlanmadan önce bonus verilmemeliydi; şimdi hepsi tamamlandı
  // Tek seferlik ödül alma testi
  const firstQuest = state.quests!.daily.quests[0];
  const goldBefore = state.gold;
  const claim1 = claimQuestReward(state, firstQuest.templateId, DAY_1_NOON + 2000);
  assert.equal(claim1.ok, true);
  assert.equal(claim1.state.gold, goldBefore + firstQuest.rewardGold);
  assert.equal(claim1.state.quests!.xp, firstQuest.rewardXp);
  assert.equal(claim1.state.quests!.totalQuestsCompleted, 1);

  // Aynı görevin ödülü ikinci kez verilememeli
  const claimRepeat = claimQuestReward(claim1.state, firstQuest.templateId, DAY_1_NOON + 3000);
  assert.equal(claimRepeat.ok, false);
  assert.equal(claimRepeat.state.gold, claim1.state.gold);
  assert.equal(claimRepeat.state.quests!.xp, claim1.state.quests!.xp);

  // Günlük bonus alma + tekrar alamama kontrolü
  const bonus1 = claimDailyBonus(claimRepeat.state, DAY_1_NOON + 4000);
  assert.equal(bonus1.ok, true);
  assert.equal(bonus1.state.gold, claimRepeat.state.gold + DAILY_ALL_COMPLETE_BONUS.gold);
  assert.equal(
    bonus1.state.quests!.xp,
    firstQuest.rewardXp + DAILY_ALL_COMPLETE_BONUS.xp,
  );
  assert.equal(bonus1.state.quests!.totalDailyBonusesClaimed, 1);

  const bonusRepeat = claimDailyBonus(bonus1.state, DAY_1_NOON + 5000);
  assert.equal(bonusRepeat.ok, false);
  assert.equal(bonusRepeat.state.gold, bonus1.state.gold);

  // Başarımlarla entegrasyon: günlük bonus & 3 günlük görev kontrolü
  let withThreeCompleted = {
    ...bonusRepeat.state,
    quests: {
      ...bonusRepeat.state.quests!,
      totalQuestsCompleted: 3,
    },
  };
  const evalAch = evaluateAchievements(withThreeCompleted, DAY_1_NOON + 6000);
  const unlockedIds = new Set(evalAch.newlyUnlocked.map((a) => a.id));
  assert.equal(unlockedIds.has('daily_quest_3'), true);
  assert.equal(unlockedIds.has('daily_bonus_1'), true);

  // Saat 00:00 geçince yeni güne görevler sıfırlanır, XP ve toplamlar korunur, ceza uygulanmaz
  const rolledOver = syncQuestsPeriod(evalAch.state, DAY_2_MIDNIGHT_PLUS);
  assert.equal(rolledOver.quests!.daily.periodKey, getLocalDateKey(DAY_2_MIDNIGHT_PLUS));
  assert.equal(rolledOver.quests!.daily.bonusClaimed, false);
  assert.equal(rolledOver.quests!.daily.quests.every((q) => q.progress === 0 && !q.completed), true);
  assert.equal(rolledOver.quests!.xp, evalAch.state.quests!.xp);
  assert.equal(rolledOver.quests!.totalDailyBonusesClaimed, 1);
  assert.equal(rolledOver.gold, evalAch.state.gold);
  assert.equal(QUEST_TEMPLATES.some((t) => t.cadence === 'daily'), true);
});

test('S2. 7 günlük ekonomi istatistikleri gerçek hareketleri kaydeder, yinelenen işlemleri engeller ve eksik günleri sıfır tutar', () => {
  const dayMs = 24 * 60 * 60 * 1000;
  const tToday = DAY_1_NOON;
  const tTwoDaysAgo = DAY_1_NOON - 2 * dayMs;
  const tTwentyDaysAgo = DAY_1_NOON - 20 * dayMs;

  let state = createInitialGameState(tToday);

  // 20 gün önceki kayıt pruneEconomyLedger tarafından elenmeli
  state = recordGoldTransaction(state, {
    txId: 'tx-old',
    amount: 500,
    category: 'product_sales',
    timestamp: tTwentyDaysAgo,
  });

  // 2 gün önce gelir ve gider
  state = recordGoldTransaction(state, {
    txId: 'tx-2d-inc',
    amount: 400,
    category: 'deli_sales',
    timestamp: tTwoDaysAgo,
  });
  state = recordGoldTransaction(state, {
    txId: 'tx-2d-exp',
    amount: -150,
    category: 'feed_purchases',
    timestamp: tTwoDaysAgo + 1000,
  });

  // Bugün gelir, yinelenen işlem koruması, ve gider
  state = recordGoldTransaction(state, {
    txId: 'tx-today-1',
    amount: 600,
    category: 'product_sales',
    timestamp: tToday,
  });
  // Aynı txId ikinci kez eklenirse dikkate alınmamalı
  state = recordGoldTransaction(state, {
    txId: 'tx-today-1',
    amount: 600,
    category: 'product_sales',
    timestamp: tToday,
  });
  state = recordGoldTransaction(state, {
    txId: 'tx-today-2',
    amount: -200,
    category: 'animal_purchases',
    timestamp: tToday + 1000,
  });

  // Eski 20 günlük kayıt budanmış olmalı
  const pruned = pruneEconomyLedger(state.economyLedger || {}, tToday);
  assert.equal(pruned[getLocalDateKey(tTwentyDaysAgo)], undefined);

  const summary = compute7DayEconomySummary(state, tToday);
  assert.equal(summary.days.length, 7);
  assert.equal(summary.hasAnyData, true);
  assert.equal(summary.totalIncome, 1000);
  assert.equal(summary.totalExpense, 350);
  assert.equal(summary.totalNet, 650);

  // Kaydı olmayan aradaki günler (örneğin 1 gün önce) sıfır ve hasData: false olmalı
  const yesterdayKey = getLocalDateKey(tToday - dayMs);
  const yesterdayPoint = summary.days.find((d) => d.dateKey === yesterdayKey);
  assert.ok(yesterdayPoint);
  assert.equal(yesterdayPoint.hasData, false);
  assert.equal(yesterdayPoint.income, 0);
  assert.equal(yesterdayPoint.expense, 0);
  assert.equal(yesterdayPoint.net, 0);

  // En yüksek gelir ve gider faaliyetleri doğru sıralanmalı
  assert.equal(summary.topIncomeCategories[0].category, 'product_sales');
  assert.equal(summary.topIncomeCategories[0].amount, 600);
  assert.equal(summary.topExpenseCategories[0].category, 'animal_purchases');
  assert.equal(summary.topExpenseCategories[0].amount, 200);
});

test('S3. Eski kayıtta uydurma ekonomi verisi üretilmez ve gece modu localStorage üzerinden korunur', () => {
  const legacySave = {
    version: 3,
    gold: 850,
    feedStock: 30,
    totalGoldEarned: 2400,
    themeMode: 'night',
    lastTickAt: DAY_1_NOON,
    history: [],
  };

  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => (k === STORAGE_KEY ? JSON.stringify(legacySave) : null),
      setItem: () => {},
    },
  };

  const loaded = loadGameState();
  assert.equal(loaded.gold, 850);
  assert.equal(loaded.themeMode, 'night');
  assert.deepEqual(loaded.economyLedger, {});

  const summary = compute7DayEconomySummary(loaded, DAY_1_NOON);
  assert.equal(summary.hasAnyData, false);
  assert.equal(summary.totalIncome, 0);
  assert.equal(summary.totalExpense, 0);
  assert.equal(summary.totalNet, 0);
});

test('S4. Günlük Görevler, Ekonomi İstatistikleri ve Gece Modu bileşenleri SSR render hatası vermez', async () => {
  const React = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { GameProvider } = await import('../context/GameContext');
  const { TopBar } = await import('../components/TopBar');
  const { PastoralBackdrop } = await import('../components/PastoralBackdrop');
  const { QuestsView } = await import('../components/QuestsView');
  const { EconomyStatsView } = await import('../components/EconomyStatsView');
  const { FarmHomeView } = await import('../components/FarmHomeView');
  const { HousingView } = await import('../components/HousingView');

  let sample = createInitialGameState(Date.now());
  sample.themeMode = 'night';
  sample = recordGoldTransaction(sample, {
    txId: 'ssr-1',
    amount: 320,
    category: 'product_sales',
    timestamp: Date.now(),
  });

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
      React.createElement(FarmHomeView),
      React.createElement(HousingView),
      React.createElement(QuestsView),
      React.createElement(EconomyStatsView),
    ),
  );

  assert.match(html, /Gündüz moduna geç/);
  assert.match(html, /Günlük Çiftlik Görevleri/);
  assert.match(html, /Günlük Tamamlama Bonusu/);
  assert.match(html, /Ekonomi İstatistikleri \(Son 7 Gün\)/);
  assert.match(html, /7 Günlük Toplam Gelir/);
  assert.match(html, /En Fazla Gelir Sağlayan Faaliyetler/);
  assert.match(html, /nightMoonGlow/);
});

test('S5. Sekme geçişi için resetViewportScroll hem modern hem WebView geri dönüşünde en üste sıfırlar ve App SSR render edilir', async () => {
  const React = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { default: App, resetViewportScroll } = await import('../App');

  const prevWindow = (globalThis as { window?: unknown }).window;
  const prevDocument = (globalThis as { document?: unknown }).document;

  try {
    let scrollArgs: unknown[] = [];
    const container = { scrollTop: 320, scrollLeft: 12 } as unknown as HTMLElement;
    const docEl = { scrollTop: 640, scrollLeft: 0 };
    const bodyEl = { scrollTop: 480, scrollLeft: 0 };

    // 1) Standart modern tarayıcı davranışı
    (globalThis as unknown as { window: Record<string, unknown> }).window = {
      scrollTo: (...args: unknown[]) => {
        scrollArgs = args;
      },
    };
    (globalThis as unknown as { document: Record<string, unknown> }).document = {
      documentElement: docEl,
      body: bodyEl,
    };

    resetViewportScroll(container);
    assert.equal(container.scrollTop, 0);
    assert.equal(docEl.scrollTop, 0);
    assert.equal(bodyEl.scrollTop, 0);
    assert.deepEqual(scrollArgs, [{ top: 0, left: 0, behavior: 'auto' }]);

    // 2) Eski Android WebView geri dönüşü (scrollTo options nesnesi desteklenmiyorsa)
    docEl.scrollTop = 250;
    bodyEl.scrollTop = 190;
    scrollArgs = [];
    (globalThis as unknown as { window: Record<string, unknown> }).window = {
      scrollTo: (...args: unknown[]) => {
        if (typeof args[0] === 'object') {
          throw new Error('ScrollToOptions not supported');
        }
        scrollArgs = args;
      },
    };

    resetViewportScroll();
    assert.equal(docEl.scrollTop, 0);
    assert.equal(bodyEl.scrollTop, 0);
    assert.deepEqual(scrollArgs, [0, 0]);

    // 3) SSR ortamında App kabuğu hatasız render olmalı
    (globalThis as { window?: unknown }).window = undefined;
    (globalThis as { document?: unknown }).document = undefined;
    const appHtml = renderToStaticMarkup(React.createElement(App));
    assert.match(appHtml, /Neşeli Çiftlik/);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
    (globalThis as { document?: unknown }).document = prevDocument;
  }
});

test('S6. Kalıcı albüm keşfi, şarküteri satış toplamları, clearGameState, yedekleme ve explicitXp doğru çalışır', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const mockStore = new Map<string, string>();
  (globalThis as unknown as { window: Record<string, unknown> }).window = {
    localStorage: {
      getItem: (k: string) => mockStore.get(k) ?? null,
      setItem: (k: string, v: string) => {
        mockStore.set(k, v);
      },
      removeItem: (k: string) => {
        mockStore.delete(k);
      },
    },
  };

  try {
    let state = createInitialGameState(DAY_1_NOON);
    state.gold = 2000;
    state.products[ProductId.EGG] = 24;

    // 1) Hayvan alımı ve şarküteri üretimi kalıcı keşif listelerine yazılır
    const bought = buyAnimal(state, AnimalId.ZIBRIT_CHICKEN, 1, DAY_1_NOON + 100);
    assert.equal(bought.ok, true);
    state = bought.state;
    assert.equal(state.discoveredAnimals?.includes(AnimalId.ZIBRIT_CHICKEN), true);

    const crafted = craftDeliProduct(state, DeliProductId.EGG_CARTON, 2, DAY_1_NOON + 200);
    assert.equal(crafted.ok, true);
    state = crafted.state;
    assert.equal(state.discoveredDeli?.includes(DeliProductId.EGG_CARTON), true);

    // 25+ işlem history'yi taşırsa bile kalıcı keşifler korunur
    for (let i = 0; i < 25; i++) {
      const fed = buyFeed(state, 1, DAY_1_NOON + 300 + i);
      if (fed.ok) {
        state = fed.state;
      }
    }
    assert.equal(state.history.length, 20);
    assert.equal(state.discoveredAnimals?.includes(AnimalId.ZIBRIT_CHICKEN), true);
    assert.equal(state.discoveredDeli?.includes(DeliProductId.EGG_CARTON), true);

    // 2) Şarküteri satışı ve köy siparişi teslimatı totalProductsSold değerini artırır
    const soldDeli = sellDeliProduct(state, DeliProductId.EGG_CARTON, 1, DAY_1_NOON + 1000);
    assert.equal(soldDeli.ok, true);
    assert.equal(soldDeli.state.totalProductsSold, 1);

    let orderState = soldDeli.state;
    orderState.deliOrders = createInitialDeliOrdersState(orderState, DAY_1_NOON + 1100);
    const slot0Order = orderState.deliOrders.slots[0].order!;
    const reqUnits = slot0Order.requirements.reduce((sum, r) => sum + r.amount, 0);
    for (const req of slot0Order.requirements) {
      orderState.deliStock[req.recipeId] = req.amount;
    }
    const prevSold = orderState.totalProductsSold;
    const fulfilled = fulfillDeliOrder(orderState, 0, 'standard', DAY_1_NOON + 1200);
    assert.equal(fulfilled.ok, true);
    assert.equal(fulfilled.state.totalProductsSold, prevSold + reqUnits);

    // 3) exportGameStateJson & importGameStateJson geçerli veriyi geri yükler, bozuk JSON'u reddeder
    const exported = exportGameStateJson(fulfilled.state);
    const imported = importGameStateJson(exported, DAY_1_NOON + 2000);
    assert.equal(imported.ok, true);
    if (imported.ok && imported.state) {
      assert.equal(imported.state.discoveredAnimals?.includes(AnimalId.ZIBRIT_CHICKEN), true);
      assert.equal(imported.state.totalProductsSold, fulfilled.state.totalProductsSold);
    }
    const badJson = importGameStateJson('{not-valid-json', DAY_1_NOON + 2000);
    assert.equal(badJson.ok, false);
    const badShape = importGameStateJson(JSON.stringify({ gold: 'oops' }), DAY_1_NOON + 2000);
    assert.equal(badShape.ok, false);

    // 4) clearGameState yeni çiftlikte deliOrders dahil tertemiz başlatır
    const resetFresh = clearGameState();
    assert.ok(resetFresh.deliOrders);
    assert.equal(resetFresh.deliOrders.slots.length, 2);

    // 5) grantFarmerXp explicitXp verilirse birebir o kadar XP ekler
    const xpRes = grantFarmerXp(resetFresh, {
      txId: 'explicit-xp-1',
      actionType: 'complete_daily_quest',
      explicitXp: 35,
      timestamp: DAY_1_NOON + 3000,
    });
    assert.equal(xpRes.xpAdded, 35);
    assert.equal(xpRes.state.farmer?.totalXp, 35);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('S7. Toplu şarküteri üretimi (craftDeliBatch) atomik doğrulama, stok düşüşü ve üretim sonrası satış akışını korur', () => {
  let state = createInitialGameState(DAY_1_NOON);
  state.products[ProductId.EGG] = 15; // 2x 6'lı Yumurta Kolisi (12 tüketir, 3 kalır)
  state.products[ProductId.COW_MILK] = 7; // 2x Yayık Tereyağı (6 tüketir, 1 kalır)
  state.qualityProducts[ProductId.HONEY] = 5; // 2x Kaliteli Bal (4 tüketir, 1 kalır)

  // 1) Üretim yapılmadan satış reddedilmeli
  const sellEmpty = sellAllDeliProducts(state, DAY_1_NOON + 50);
  assert.equal(sellEmpty.ok, false);
  const sellItemEmpty = sellDeliProduct(state, DeliProductId.EGG_CARTON, 1, 'standard', DAY_1_NOON + 60);
  assert.equal(sellItemEmpty.ok, false);

  // 2) Yetersiz malzeme varsa hiçbir tarif kısmen üretilmemeli (atomik koruma)
  const overBatch = craftDeliBatch(
    state,
    [
      { recipeId: DeliProductId.EGG_CARTON, batches: 2, quality: 'standard' },
      { recipeId: DeliProductId.CHURN_BUTTER, batches: 3, quality: 'standard' }, // 9 süt ister, 7 var
    ],
    DAY_1_NOON + 100,
  );
  assert.equal(overBatch.ok, false);
  assert.equal(overBatch.state.products[ProductId.EGG], 15);
  assert.equal(overBatch.state.deliStock[DeliProductId.EGG_CARTON], 0);

  // 3) Geçerli normal + kaliteli toplu üretim ham stokları düşer ve şarküteri stoklarına ekler
  const validBatch = craftDeliBatch(
    state,
    [
      { recipeId: DeliProductId.EGG_CARTON, batches: 2, quality: 'standard' },
      { recipeId: DeliProductId.CHURN_BUTTER, batches: 2, quality: 'standard' },
      { recipeId: DeliProductId.JAR_HONEY, batches: 2, quality: 'quality' },
    ],
    DAY_1_NOON + 200,
  );
  assert.equal(validBatch.ok, true);
  assert.equal(validBatch.craftedItems.length, 3);
  assert.equal(validBatch.state.products[ProductId.EGG], 3);
  assert.equal(validBatch.state.products[ProductId.COW_MILK], 1);
  assert.equal(validBatch.state.qualityProducts[ProductId.HONEY], 1);
  assert.equal(validBatch.state.deliStock[DeliProductId.EGG_CARTON], 2);
  assert.equal(validBatch.state.deliStock[DeliProductId.CHURN_BUTTER], 2);
  assert.equal(validBatch.state.qualityDeliStock[DeliProductId.JAR_HONEY], 2);

  // 4) Aynı miktar tekrar üretilmek istendiğinde yetersiz malzeme nedeniyle engellenir
  const repeatAttempt = craftDeliBatch(
    validBatch.state,
    [{ recipeId: DeliProductId.EGG_CARTON, batches: 2, quality: 'standard' }],
    DAY_1_NOON + 250,
  );
  assert.equal(repeatAttempt.ok, false);

  // 5) Görev, XP ve başarım entegrasyonu
  const questRes = advanceQuestsProgress(validBatch.state, { craft_deli: 6 }, DAY_1_NOON + 300);
  const xpRes = grantFarmerXp(questRes.state, {
    txId: 'batch-craft-xp',
    actionType: 'craft_deli',
    count: 6,
    timestamp: DAY_1_NOON + 300,
  });
  const achRes = evaluateAchievements(xpRes.state, DAY_1_NOON + 300, { deliCrafted: 6 });
  assert.equal(achRes.state.farmer?.totalXp, 6 * FARMER_XP_RATES.craft_deli);
  assert.equal(Boolean(achRes.state.achievements?.first_deli), true);

  // 6) Üretim sonrası ürün bazlı satış ve toplu satış altını/sayacı günceller, çift satışı engeller
  const goldBefore = achRes.state.gold;
  const soldOne = sellDeliProduct(
    achRes.state,
    DeliProductId.EGG_CARTON,
    2,
    'standard',
    DAY_1_NOON + 400,
  );
  assert.equal(soldOne.ok, true);
  assert.equal(soldOne.state.deliStock[DeliProductId.EGG_CARTON], 0);
  assert.ok(soldOne.state.gold > goldBefore);

  const doubleSell = sellDeliProduct(
    soldOne.state,
    DeliProductId.EGG_CARTON,
    1,
    'standard',
    DAY_1_NOON + 450,
  );
  assert.equal(doubleSell.ok, false);

  const soldRest = sellAllDeliProducts(soldOne.state, DAY_1_NOON + 500);
  assert.equal(soldRest.ok, true);
  assert.equal(soldRest.state.deliStock[DeliProductId.CHURN_BUTTER], 0);
  assert.equal(soldRest.state.qualityDeliStock[DeliProductId.JAR_HONEY], 0);
  assert.equal(soldRest.state.totalProductsSold, 6);
});

