import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { ArtifactCollectionModal } from '../components/ArtifactCollectionModal';
import { FarmHomeView } from '../components/FarmHomeView';
import { FarmerProfileView } from '../components/FarmerProfileView';
import { FreeGoldAdCard } from '../components/FreeGoldAdCard';
import { TopBar } from '../components/TopBar';
import { GameProvider } from '../context/GameContext';
import {
  AD_ARTIFACT_LIST,
  buildAdCollectionViewModels,
  equipAdArtifact,
  getAdCollectionViewModels,
  getNextLockedAdArtifact,
  MAX_AD_ARTIFACT_THRESHOLD,
  unequipAdArtifact,
} from './adCollection';
import {
  createDevArtifactSandboxState,
  DEV_ARTIFACT_TEST_THRESHOLDS,
  equipInDevArtifactSandbox,
  setDevSandboxAdsCount,
  unequipInDevArtifactSandbox,
} from './devArtifactSandbox';
import { FARM_ASSETS, GAME_STATE_VERSION, STORAGE_KEY } from './config';
import { advanceSimulation, buyAnimal, computeEconomyMetrics, createInitialGameState } from './engine';
import { AD_REWARD_CONFIG, claimRewardedAdReward } from './rewardedAds';
import { loadGameState, saveGameState } from '../services/storage';
import { AdArtifactId, AnimalId } from '../types/game';

const BASE_TIME = new Date(2026, 5, 1, 9, 0, 0).getTime();

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

function advanceAndWatchVerifiedAds(
  initialState: ReturnType<typeof createInitialGameState>,
  count: number,
) {
  let state = initialState;
  let dayOffset = 0;
  let inDayIndex = 0;

  for (let i = 1; i <= count; i++) {
    const ts =
      BASE_TIME +
      dayOffset * 86_400_000 +
      inDayIndex * (AD_REWARD_CONFIG.cooldownSeconds + 60) * 1000;
    const res = claimRewardedAdReward(state, {
      callbackId: `verified-ad-${i}`,
      timestamp: ts,
    });
    assert.equal(res.ok, true, `Reklam #${i} başarısız olmamalıydı: ${res.message}`);
    state = res.state;

    inDayIndex += 1;
    if (inDayIndex >= AD_REWARD_CONFIG.maxDailyAds) {
      dayOffset += 1;
      inDayIndex = 0;
    }
  }

  return state;
}

test('AC1. Reklam eşikleri (5..300) tamamen 10 çiftlik evi/konağı için doğru sırada açılır', () => {
  const expectedThresholds = [5, 15, 30, 55, 85, 120, 160, 205, 255, 300];
  assert.equal(AD_ARTIFACT_LIST.length, 10);
  assert.deepEqual(
    AD_ARTIFACT_LIST.map((item) => item.requiredAds),
    expectedThresholds,
  );
  assert.equal(
    AD_ARTIFACT_LIST.every((item) => item.slot === 'estate'),
    true,
  );
  assert.equal(MAX_AD_ARTIFACT_THRESHOLD, 300);

  let state = createInitialGameState(BASE_TIME);
  assert.equal(getNextLockedAdArtifact(state)?.artifact.id, 'artifact_wooden_village_house');

  // 4 reklamda henüz hiç ev açılmaz
  state = advanceAndWatchVerifiedAds(state, 4);
  assert.deepEqual(state.adRewards?.collection?.unlockedIds, []);

  // 5. reklamda Ahşap Köy Evi açılır
  const fifth = claimRewardedAdReward(state, {
    callbackId: 'verified-ad-5',
    timestamp: BASE_TIME + 1 * 86_400_000 + (AD_REWARD_CONFIG.cooldownSeconds + 60) * 1000,
  });
  assert.equal(fifth.ok, true);
  assert.ok(fifth.message.includes('Ahşap Köy Evi'));
  state = fifth.state;
  assert.deepEqual(state.adRewards?.collection?.unlockedIds, ['artifact_wooden_village_house']);
  assert.equal(getNextLockedAdArtifact(state)?.artifact.id, 'artifact_anatolian_adobe_house');

  // 85 reklamda ilk 5 ev (Bereket Konağı dahil) sırayla açılır
  state = advanceAndWatchVerifiedAds(createInitialGameState(BASE_TIME), 85);
  assert.deepEqual(state.adRewards?.collection?.unlockedIds, [
    'artifact_wooden_village_house',
    'artifact_anatolian_adobe_house',
    'artifact_blacksea_highland_house',
    'artifact_aegean_stone_house',
    'artifact_bereket_manor',
  ]);
  assert.equal(getNextLockedAdArtifact(state)?.artifact.id, 'artifact_vineyard_manor');

  // 205 reklamda Yel Değirmenli Çiftlik Evi dahil 8 ev açılır
  state = advanceAndWatchVerifiedAds(createInitialGameState(BASE_TIME), 205);
  assert.equal(state.adRewards?.collection?.unlockedIds.length, 8);
  assert.ok(state.adRewards?.collection?.unlockedIds.includes('artifact_cappadocia_stone_house'));
  assert.ok(state.adRewards?.collection?.unlockedIds.includes('artifact_windmill_farmhouse'));
  assert.equal(getNextLockedAdArtifact(state)?.artifact.id, 'artifact_golden_wheat_palace');

  // 300 reklamda tüm 10 ev (Büyük Çiftlik Konağı dahil) eksiksiz açılır
  state = advanceAndWatchVerifiedAds(createInitialGameState(BASE_TIME), 300);
  assert.equal(state.adRewards?.collection?.unlockedIds.length, 10);
  assert.deepEqual(
    state.adRewards?.collection?.unlockedIds,
    AD_ARTIFACT_LIST.map((item) => item.id),
  );
  assert.equal(getNextLockedAdArtifact(state), null);
});

test('AC2. Çiftlik evi seçimi, kilit kontrolü ve Klasik Çiftliğe dönüş bağımsız çalışır', () => {
  let state = advanceAndWatchVerifiedAds(createInitialGameState(BASE_TIME), 55);

  // Kilitli ev seçimi reddedilir
  const lockedAttempt = equipAdArtifact(state, 'artifact_bereket_manor');
  assert.equal(lockedAttempt.ok, false);

  // İlk açılan ev otomatik kuşanılmış olur
  assert.equal(state.adRewards?.collection?.equippedEstateId, 'artifact_wooden_village_house');

  // Açık evler arasında geçiş yapılır
  state = equipAdArtifact(state, 'artifact_aegean_stone_house').state;
  assert.equal(state.adRewards?.collection?.equippedEstateId, 'artifact_aegean_stone_house');

  const models = getAdCollectionViewModels(state);
  assert.equal(models.filter((m) => m.unlocked).length, 4);
  assert.equal(models.filter((m) => m.equipped).length, 1);
  assert.equal(models.find((m) => m.equipped)?.definition.id, 'artifact_aegean_stone_house');

  // Klasik Çiftliğe dönüş
  state = unequipAdArtifact(state, 'estate').state;
  assert.equal(state.adRewards?.collection?.equippedEstateId, null);
  assert.ok(state.adRewards?.collection?.dismissedSlots?.includes('estate'));

  // Yeniden ev seçilince dismissedSlots temizlenir
  state = equipAdArtifact(state, 'artifact_blacksea_highland_house').state;
  assert.equal(state.adRewards?.collection?.equippedEstateId, 'artifact_blacksea_highland_house');
  assert.equal(state.adRewards?.collection?.dismissedSlots?.includes('estate'), false);
});

test('AC3. Tekrar callback (replay) ve reddedilen reklamlar koleksiyon ilerlemesini artırmaz', () => {
  const state = advanceAndWatchVerifiedAds(createInitialGameState(BASE_TIME), 4);
  const ts5 = BASE_TIME + 1 * 86_400_000 + (AD_REWARD_CONFIG.cooldownSeconds + 60) * 1000;

  // Tekrarlanan callbackId reddedilir
  const replay = claimRewardedAdReward(state, {
    callbackId: 'verified-ad-4',
    timestamp: ts5,
  });
  assert.equal(replay.ok, false);
  assert.equal(replay.state.adRewards?.totalWatched, 4);
  assert.deepEqual(replay.state.adRewards?.collection?.unlockedIds, []);

  // Geçersiz boş callbackId reddedilir
  const invalid = claimRewardedAdReward(state, {
    callbackId: '   ',
    timestamp: ts5,
  });
  assert.equal(invalid.ok, false);
  assert.equal(invalid.state.adRewards?.totalWatched, 4);
  assert.deepEqual(invalid.state.adRewards?.collection?.unlockedIds, []);

  // Cooldown dolmadan gelen çağrı reddedilir
  const early = claimRewardedAdReward(state, {
    callbackId: 'early-cb',
    timestamp: BASE_TIME + 1 * 86_400_000 + 30 * 1000,
  });
  assert.equal(early.ok, false);
  assert.equal(early.state.adRewards?.totalWatched, 4);
  assert.deepEqual(early.state.adRewards?.collection?.unlockedIds, []);
});

test('AC4. Çiftlik evi değiştirmek oyun ekonomisini, üretimi, XP’yi, görevleri ve başarımları etkilemez', () => {
  let base = advanceAndWatchVerifiedAds(createInitialGameState(BASE_TIME), 300);
  base = buyAnimal(base, AnimalId.MANISA_CHICKEN, 2, BASE_TIME + 200 * 86_400_000).state;

  const metricsBefore = computeEconomyMetrics(base);
  const simBefore = advanceSimulation(base, base.lastTickAt + 3600_000);

  let equipped = equipAdArtifact(base, 'artifact_windmill_farmhouse').state;
  equipped = equipAdArtifact(equipped, 'artifact_grand_farm_manor').state;

  assert.equal(equipped.gold, base.gold);
  assert.equal(equipped.totalGoldEarned, base.totalGoldEarned);
  assert.equal(equipped.farmer?.totalXp, base.farmer?.totalXp);
  assert.deepEqual(equipped.quests, base.quests);
  assert.deepEqual(equipped.achievements, base.achievements);
  assert.deepEqual(equipped.economyLedger, base.economyLedger);

  const metricsAfter = computeEconomyMetrics(equipped);
  assert.deepEqual(metricsAfter, metricsBefore);

  const simAfter = advanceSimulation(equipped, equipped.lastTickAt + 3600_000);
  assert.equal(simAfter.producedNow, simBefore.producedNow);
  assert.deepEqual(simAfter.state.products, simBefore.state.products);
  assert.deepEqual(simAfter.state.qualityProducts, simBefore.state.qualityProducts);
  assert.equal(simAfter.state.feedStock, simBefore.state.feedStock);
});

test('AC5. Eski v4/v5 kayıt göçü: altın/hayvan/XP/reklam sayısı korunur, eski eser alanları temizlenir ve eşikler doğru eşlenir', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const localStorage = createMemoryStorage();
  (globalThis as { window: { localStorage: Storage } }).window = { localStorage };

  try {
    // 1) collection alanı olmayan v4 kaydı (22 reklam, 1234 altın)
    const legacyV4 = createInitialGameState(BASE_TIME);
    legacyV4.version = 4;
    legacyV4.gold = 1234;
    legacyV4.animals[AnimalId.MANISA_CHICKEN] = 2;
    legacyV4.adRewards = {
      dateKey: '2026-05-01',
      watchedToday: 2,
      lastWatchedAt: null,
      totalWatched: 22,
      totalGoldEarned: 1320,
      claimedCallbackIds: ['old-1'],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(legacyV4));

    const loaded = loadGameState();
    assert.equal(loaded.version, GAME_STATE_VERSION);
    assert.equal(loaded.gold, 1234);
    assert.equal(loaded.animals[AnimalId.MANISA_CHICKEN], 2);
    assert.equal(loaded.adRewards?.totalWatched, 22);
    assert.deepEqual(loaded.adRewards?.collection?.unlockedIds, [
      'artifact_wooden_village_house',
      'artifact_anatolian_adobe_house',
    ]);
    assert.equal(loaded.adRewards?.collection?.equippedEstateId, null);

    // 2) Kuşanılan ev save/load sonrası kalıcı saklanır
    const updated = equipAdArtifact(loaded, 'artifact_anatolian_adobe_house').state;
    saveGameState(updated);
    const reloaded = loadGameState();
    assert.equal(
      reloaded.adRewards?.collection?.equippedEstateId,
      'artifact_anatolian_adobe_house',
    );

    // 3) v5 kaydı: totalWatched=85 + eski tabela/yol/avlu + geçerli Bereket Konağı
    const legacyV5Valid = {
      ...reloaded,
      version: 5,
      gold: 4567,
      adRewards: {
        ...reloaded.adRewards!,
        totalWatched: 85,
        collection: {
          unlockedIds: ['artifact_nostalgic_sign', 'artifact_bereket_manor'],
          equippedSignId: 'artifact_nostalgic_sign',
          equippedPathId: 'artifact_cobble_path',
          equippedLandmarkIds: ['artifact_stone_fountain', 'artifact_red_tractor'],
          equippedEstateId: 'artifact_bereket_manor',
        },
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(legacyV5Valid));

    const migratedValid = loadGameState();
    assert.equal(migratedValid.version, GAME_STATE_VERSION);
    assert.equal(migratedValid.gold, 4567);
    assert.equal(migratedValid.adRewards?.collection?.equippedEstateId, 'artifact_bereket_manor');
    assert.deepEqual(migratedValid.adRewards?.collection?.unlockedIds, [
      'artifact_wooden_village_house',
      'artifact_anatolian_adobe_house',
      'artifact_blacksea_highland_house',
      'artifact_aegean_stone_house',
      'artifact_bereket_manor',
    ]);
    assert.equal(
      'equippedSignId' in (migratedValid.adRewards?.collection ?? {}),
      false,
    );
    assert.equal(
      'equippedLandmarkIds' in (migratedValid.adRewards?.collection ?? {}),
      false,
    );

    // 4) v5 kaydı: totalWatched=60 ve eski threshold'da kalmış Bereket Konağı (artık 85 istiyor) -> Classic'e düşer
    const legacyV5UnderThreshold = {
      ...reloaded,
      version: 5,
      adRewards: {
        ...reloaded.adRewards!,
        totalWatched: 60,
        collection: {
          unlockedIds: ['artifact_bereket_manor'],
          equippedEstateId: 'artifact_bereket_manor',
        },
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(legacyV5UnderThreshold));

    const migratedFallback = loadGameState();
    assert.equal(migratedFallback.adRewards?.collection?.equippedEstateId, null);
    assert.deepEqual(migratedFallback.adRewards?.collection?.unlockedIds, [
      'artifact_wooden_village_house',
      'artifact_anatolian_adobe_house',
      'artifact_blacksea_highland_house',
      'artifact_aegean_stone_house',
    ]);

    // 5) Kaldırılmış eseri veya manipüle edilmiş ev ID'sini takmaya çalışan bozuk kayıt temizlenir
    const tampered = {
      ...reloaded,
      version: 5,
      adRewards: {
        ...reloaded.adRewards!,
        totalWatched: 10,
        collection: {
          unlockedIds: ['artifact_wooden_village_house', 'artifact_grand_farm_manor'],
          equippedEstateId: 'artifact_stone_fountain',
        },
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tampered));

    const sanitized = loadGameState();
    assert.deepEqual(sanitized.adRewards?.collection?.unlockedIds, ['artifact_wooden_village_house']);
    assert.equal(sanitized.adRewards?.collection?.equippedEstateId, null);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('AC6. Ev koleksiyonu UI, Ücretsiz Altın kartı ve Çiftlik sahnesi (raster + SVG yel değirmenli ev, gece/gündüz) SSR render olur', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const localStorage = createMemoryStorage();
  (globalThis as { window: { localStorage: Storage } }).window = { localStorage };

  try {
    let state = advanceAndWatchVerifiedAds(createInitialGameState(BASE_TIME), 205);
    state = equipAdArtifact(state, 'artifact_bereket_manor').state;
    state.themeMode = 'night';
    saveGameState(state);

    const profileHtml = renderToString(
      React.createElement(GameProvider, null, React.createElement(FarmerProfileView)),
    );
    assert.ok(profileHtml.includes('Çiftlik Evleri Koleksiyonu'));
    assert.ok(profileHtml.includes('Ahşap Köy Evi'));
    assert.ok(profileHtml.includes('Anadolu Kerpiç Evi'));
    assert.ok(profileHtml.includes('Karadeniz Yayla Evi'));
    assert.ok(profileHtml.includes('Ege Taş Evi'));
    assert.ok(profileHtml.includes('Bereket Konağı'));
    assert.ok(profileHtml.includes('Bağ ve Zeytinlik Konağı'));
    assert.ok(profileHtml.includes('Kapadokya Taş Evi'));
    assert.ok(profileHtml.includes('Yel Değirmenli Çiftlik Evi'));
    assert.ok(profileHtml.includes('Altın Başak Sarayı'));
    assert.ok(profileHtml.includes('Büyük Çiftlik Konağı'));
    assert.ok(profileHtml.includes('8 / 10 Ev Açıldı'));

    const homeHtml = renderToString(
      React.createElement(GameProvider, null, React.createElement(FarmHomeView)),
    );
    assert.ok(homeHtml.includes(FARM_ASSETS.bereketManorPanorama));
    assert.ok(homeHtml.includes('Aktif Çiftlik Evi &amp; Süsleri'));
    assert.ok(homeHtml.includes('data-night-fx="true"'));

    // Yel Değirmenli Çiftlik Evi özel 1600x900 SVG sahnesini render eder
    state = equipAdArtifact(state, 'artifact_windmill_farmhouse').state;
    saveGameState(state);
    const windmillHomeHtml = renderToString(
      React.createElement(GameProvider, null, React.createElement(FarmHomeView)),
    );
    assert.ok(windmillHomeHtml.includes('Yel Değirmenli Çiftlik Evi panoraması'));
    assert.ok(windmillHomeHtml.includes('animate-farm-windmill-spin'));

    // Yeni oyuncuda FreeGoldAdCard sonraki ev ilerlemesini gösterir
    localStorage.clear();
    const adCardHtml = renderToString(
      React.createElement(GameProvider, null, React.createElement(FreeGoldAdCard)),
    );
    assert.ok(adCardHtml.includes('Ahşap Köy Evi'));
    assert.ok(adCardHtml.includes('0 / 5'));
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('AC7. DevArtifactSandbox tüm ev eşiklerinde (0..300) çalışır ve gerçek kaydı/ekonomiyi kesinlikle değiştirmez', () => {
  assert.deepEqual(
    [...DEV_ARTIFACT_TEST_THRESHOLDS],
    [0, 5, 15, 30, 55, 85, 120, 160, 205, 255, 300],
  );

  const prevWindow = (globalThis as { window?: unknown }).window;
  const localStorage = createMemoryStorage();
  (globalThis as { window: { localStorage: Storage } }).window = { localStorage };

  try {
    let realState = advanceAndWatchVerifiedAds(createInitialGameState(BASE_TIME), 2);
    realState = buyAnimal(realState, AnimalId.MANISA_CHICKEN, 1, BASE_TIME + 5 * 86_400_000).state;
    saveGameState(realState);
    const savedJsonBefore = localStorage.getItem(STORAGE_KEY);
    const realSnapshot = structuredClone(realState);

    let sandbox = createDevArtifactSandboxState(realState);
    assert.equal(sandbox.active, true);
    assert.equal(sandbox.simulatedTotalWatched, 2);
    assert.deepEqual(sandbox.collection.unlockedIds, []);

    // Eşik 5: yalnızca Ahşap Köy Evi açılır
    sandbox = setDevSandboxAdsCount(sandbox, 5);
    assert.deepEqual(sandbox.collection.unlockedIds, ['artifact_wooden_village_house']);

    // Kilitli ev henüz kuşanılmaz
    const lockedRes = equipInDevArtifactSandbox(sandbox, 'artifact_anatolian_adobe_house');
    assert.equal(lockedRes.ok, false);

    // Eşik 300: tüm 10 ev geçici olarak açılır
    sandbox = setDevSandboxAdsCount(sandbox, 300);
    assert.equal(sandbox.collection.unlockedIds.length, 10);

    sandbox = equipInDevArtifactSandbox(sandbox, 'artifact_grand_farm_manor').sandbox;
    assert.equal(sandbox.collection.equippedEstateId, 'artifact_grand_farm_manor');

    const sandboxModels = buildAdCollectionViewModels(
      sandbox.collection,
      sandbox.simulatedTotalWatched,
    );
    assert.equal(sandboxModels.filter((m) => m.unlocked).length, 10);
    assert.equal(sandboxModels.filter((m) => m.equipped).length, 1);

    // Eşik 30'a düşürülünce üst eşik evi temizlenir ve ilk 3 ev açık kalır
    sandbox = setDevSandboxAdsCount(sandbox, 30);
    assert.deepEqual(sandbox.collection.unlockedIds, [
      'artifact_wooden_village_house',
      'artifact_anatolian_adobe_house',
      'artifact_blacksea_highland_house',
    ]);
    assert.equal(sandbox.collection.equippedEstateId, null);

    // Ev kuşanma + Klasik Çiftliğe dönüş + sıfırlama
    sandbox = equipInDevArtifactSandbox(sandbox, 'artifact_blacksea_highland_house').sandbox;
    assert.equal(sandbox.collection.equippedEstateId, 'artifact_blacksea_highland_house');
    sandbox = unequipInDevArtifactSandbox(sandbox, 'estate').sandbox;
    assert.equal(sandbox.collection.equippedEstateId, null);
    sandbox = setDevSandboxAdsCount(sandbox, 0);
    assert.deepEqual(sandbox.collection.unlockedIds, []);

    // Gerçek GameState ve localStorage %100 aynı kalır
    assert.deepEqual(realState, realSnapshot);
    assert.equal(localStorage.getItem(STORAGE_KEY), savedJsonBefore);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('AC8. Üretim ortamı koşullarında (DEV kapalıyken) DevArtifactTester bileşenleri render edilmez', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const localStorage = createMemoryStorage();
  (globalThis as { window: { localStorage: Storage } }).window = { localStorage };

  try {
    const profileHtml = renderToString(
      React.createElement(GameProvider, null, React.createElement(FarmerProfileView)),
    );
    const homeHtml = renderToString(
      React.createElement(GameProvider, null, React.createElement(FarmHomeView)),
    );

    assert.equal(profileHtml.includes('data-dev-artifact-tester'), false);
    assert.equal(profileHtml.includes('Test Modunu Aç'), false);
    assert.equal(homeHtml.includes('data-dev-artifact-banner'), false);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('AC9. Tüm 10 yeni ev teması FarmHomeView SSR içinde görünür ve TopBar + ArtifactCollectionModal render olur', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const localStorage = createMemoryStorage();
  (globalThis as { window: { localStorage: Storage } }).window = { localStorage };

  try {
    let state = advanceAndWatchVerifiedAds(createInitialGameState(BASE_TIME), 15);
    state = equipAdArtifact(state, 'artifact_wooden_village_house').state;
    saveGameState(state);

    const topBarHtml = renderToString(
      React.createElement(GameProvider, null, React.createElement(TopBar)),
    );
    assert.ok(topBarHtml.includes('data-testid="topbar-collection-btn"'));
    assert.ok(topBarHtml.includes('Çiftlik Evleri Koleksiyonu (2/10)'));
    assert.ok(topBarHtml.includes('Sıradaki: Karadeniz Yayla Evi'));

    const closedModalHtml = renderToString(
      React.createElement(
        GameProvider,
        null,
        React.createElement(ArtifactCollectionModal, { open: false, onClose: () => {} }),
      ),
    );
    assert.equal(closedModalHtml, '');

    const openModalHtml = renderToString(
      React.createElement(
        GameProvider,
        null,
        React.createElement(ArtifactCollectionModal, { open: true, onClose: () => {} }),
      ),
    );
    assert.ok(openModalHtml.includes('Çiftlik Evleri Koleksiyonu'));
    assert.ok(openModalHtml.includes('2 / 10 Ev Açıldı'));
    assert.ok(openModalHtml.includes('Sıradaki Çiftlik Evi'));
    assert.ok(openModalHtml.includes('Karadeniz Yayla Evi'));
    assert.ok(openModalHtml.includes('15 / 30 reklam'));
    assert.ok(openModalHtml.includes('Ücretsiz Altın'));
    assert.ok(openModalHtml.includes('Ahşap Köy Evi'));
    assert.ok(openModalHtml.includes('Anadolu Kerpiç Evi'));
    assert.ok(openModalHtml.includes('Klasik Çiftliğe Dön'));
    assert.ok(openModalHtml.includes('Çiftlikte Gör'));

    // 300 reklamda 10 evin tamamı FarmHomeView içinde doğru panorama ile render olur
    let full = advanceAndWatchVerifiedAds(createInitialGameState(BASE_TIME), 300);
    const houseChecks: Array<{ id: AdArtifactId; expectedSnippet: string }> = [
      { id: 'artifact_wooden_village_house', expectedSnippet: FARM_ASSETS.woodenVillageHousePanorama },
      { id: 'artifact_anatolian_adobe_house', expectedSnippet: FARM_ASSETS.anatolianAdobeHousePanorama },
      { id: 'artifact_blacksea_highland_house', expectedSnippet: FARM_ASSETS.blackseaHighlandHousePanorama },
      { id: 'artifact_aegean_stone_house', expectedSnippet: FARM_ASSETS.aegeanStoneHousePanorama },
      { id: 'artifact_bereket_manor', expectedSnippet: FARM_ASSETS.bereketManorPanorama },
      { id: 'artifact_vineyard_manor', expectedSnippet: FARM_ASSETS.vineyardManorPanorama },
      { id: 'artifact_cappadocia_stone_house', expectedSnippet: FARM_ASSETS.cappadociaStoneHousePanorama },
      { id: 'artifact_windmill_farmhouse', expectedSnippet: 'Yel Değirmenli Çiftlik Evi panoraması' },
      { id: 'artifact_golden_wheat_palace', expectedSnippet: FARM_ASSETS.goldenWheatPalacePanorama },
      { id: 'artifact_grand_farm_manor', expectedSnippet: FARM_ASSETS.grandFarmManorPanorama },
    ];
    for (const check of houseChecks) {
      const equipped = equipAdArtifact(full, check.id).state;
      saveGameState(equipped);
      const html = renderToString(
        React.createElement(GameProvider, null, React.createElement(FarmHomeView)),
      );
      assert.ok(
        html.includes(`data-scene-estate="${check.id}"`),
        `${check.id} data-scene-estate eksik`,
      );
      assert.ok(
        html.includes(check.expectedSnippet),
        `${check.id} için beklenen görsel/SVG bulunamadı`,
      );
    }
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});
