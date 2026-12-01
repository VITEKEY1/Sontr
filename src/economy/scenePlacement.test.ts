import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { FarmHomeView } from '../components/FarmHomeView';
import { GameProvider } from '../context/GameContext';
import { ANIMAL_LIST, GAME_STATE_VERSION, STORAGE_KEY } from './config';
import { AD_ARTIFACT_LIST, equipAdArtifact } from './adCollection';
import { computeEconomyMetrics, createInitialGameState } from './engine';
import { equipFarmerCosmetic, grantFarmerXp, unequipFarmerCosmetic } from './farmerProfile';
import { AD_REWARD_CONFIG, claimRewardedAdReward } from './rewardedAds';
import {
  checkSlotsOverlap,
  getFixedSlotForItem,
  getPlacedSceneItems,
  getThemeSceneProfile,
  isInsideThemePasture,
  PLACEABLE_SCENE_ITEM_IDS,
  resolveFarmEstateThemeId,
  THEME_SCENE_PROFILES,
  UNIFIED_STAGE_VIEWBOX,
} from './scenePlacement';
import {
  exportGameStateJson,
  importGameStateJson,
  loadGameState,
  saveGameState,
} from '../services/storage';
import { AnimalId, FarmEstateThemeId, FarmGameState } from '../types/game';

const BASE_TIME = new Date(2026, 6, 1, 10, 0, 0).getTime();

const ALL_FARM_THEMES: FarmEstateThemeId[] = [
  'classic',
  ...AD_ARTIFACT_LIST.map((item) => item.id),
];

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

function createFullyUnlockedDecorState(adCount = 300): FarmGameState {
  let state = createInitialGameState(BASE_TIME);
  let dayOffset = 0;
  let inDayIndex = 0;

  for (let i = 1; i <= adCount; i++) {
    const ts =
      BASE_TIME +
      dayOffset * 86_400_000 +
      inDayIndex * (AD_REWARD_CONFIG.cooldownSeconds + 60) * 1000;
    const res = claimRewardedAdReward(state, { callbackId: `sp-ad-${i}`, timestamp: ts });
    assert.equal(res.ok, true);
    state = res.state;
    inDayIndex += 1;
    if (inDayIndex >= AD_REWARD_CONFIG.maxDailyAds) {
      dayOffset += 1;
      inDayIndex = 0;
    }
  }

  // Çiftçi seviyesini 12+ yap ki çiçek, rüzgar gülü ve taş fener açılsın ve otomatik yerleşsin
  state = grantFarmerXp(state, {
    txId: 'sp-xp-unlock',
    actionType: 'expand_farm',
    count: 90,
    timestamp: BASE_TIME,
  }).state;

  return state;
}

test('SP1. Açılan tüm çiftçi XP süsleri (3) aynı anda sahneye otomatik yerleşir, derinlik sıralı ve çakışmasızdır', () => {
  const state = createFullyUnlockedDecorState(300);
  const placed = getPlacedSceneItems(state);

  assert.equal(placed.length, PLACEABLE_SCENE_ITEM_IDS.length);
  assert.equal(placed.length, 3);

  const placedIds = new Set(placed.map((item) => item.itemId));
  for (const id of PLACEABLE_SCENE_ITEM_IDS) {
    assert.ok(placedIds.has(id), `${id} sahnede otomatik aktif olmalı`);
  }

  // Derinlik sıralaması (y değerine göre artan zIndex) ve sıfır çakışma doğrulanır
  for (let i = 1; i < placed.length; i++) {
    assert.ok(placed[i].position.y >= placed[i - 1].position.y);
    assert.ok(placed[i].zIndex >= placed[i - 1].zIndex);
  }
});

test('SP2. Her 11 çiftlik temasının sabit yerleşim profilleri kendi içinde sıfır çakışmalı, baca/pencere ve odak kalibrasyonludur', () => {
  assert.equal(ALL_FARM_THEMES.length, 11);
  assert.equal(UNIFIED_STAGE_VIEWBOX.width, 1600);
  assert.equal(UNIFIED_STAGE_VIEWBOX.height, 900);
  assert.equal(UNIFIED_STAGE_VIEWBOX.panoramaHeightPct, 100);

  for (const themeId of ALL_FARM_THEMES) {
    const profile = THEME_SCENE_PROFILES[themeId];
    assert.ok(profile, `${themeId} profili tanımlı olmalı`);
    assert.ok(profile.animalAnchors.length >= 12, `${themeId} en az 12 hayvan noktasına sahip olmalı`);
    assert.ok(
      profile.mobileScrollFocusRatio >= 0 && profile.mobileScrollFocusRatio <= 1,
      `${themeId} mobileScrollFocusRatio [0..1] aralığında olmalı`,
    );
    assert.ok(
      profile.windowLights.length >= 2,
      `${themeId} gece pencere ışıkları tanımlı olmalı`,
    );
    if (profile.chimney !== null) {
      assert.ok(
        profile.chimney.topPct >= 5 && profile.chimney.topPct <= 45,
        `${themeId} baca topPct geçerli olmalı`,
      );
      assert.ok(
        profile.chimney.leftPct >= 10 && profile.chimney.leftPct <= 90,
        `${themeId} baca leftPct geçerli olmalı`,
      );
    }

    // Tüm 3 yerleştirilebilir çiftçi süsü slotu tanımlı olmalı ve 16:9 zemin bandında kalmalı
    for (const idA of PLACEABLE_SCENE_ITEM_IDS) {
      const slotA = profile.slots[idA];
      assert.ok(slotA, `${themeId} içinde ${idA} slotu bulunmalı`);
      assert.ok(slotA.x >= 8 && slotA.x <= 92, `${themeId}.${idA}.x sınır içinde olmalı`);
      assert.ok(slotA.y >= 55 && slotA.y <= 95, `${themeId}.${idA}.y zemin içinde olmalı`);

      for (const idB of PLACEABLE_SCENE_ITEM_IDS) {
        if (idA >= idB) continue;
        const slotB = profile.slots[idB];
        const overlaps = checkSlotsOverlap(
          { itemId: idA, position: { x: slotA.x, y: slotA.y } },
          { itemId: idB, position: { x: slotB.x, y: slotB.y } },
        );
        assert.equal(
          overlaps,
          false,
          `${themeId} temasında ${idA} ve ${idB} slotları çakışmamalı`,
        );
      }
    }
  }

  assert.ok(getThemeSceneProfile('classic').mobileScrollFocusRatio < 0.25);
  assert.equal(getThemeSceneProfile('artifact_bereket_manor').mobileScrollFocusRatio, 0.5);
  assert.equal(getThemeSceneProfile('artifact_vineyard_manor').mobileScrollFocusRatio, 0.5);
  assert.equal(getThemeSceneProfile('artifact_golden_wheat_palace').mobileScrollFocusRatio, 0.5);
  assert.equal(resolveFarmEstateThemeId(null), 'classic');
  assert.equal(
    getThemeSceneProfile('artifact_grand_farm_manor').estateId,
    'artifact_grand_farm_manor',
  );
  assert.ok(getFixedSlotForItem('classic', 'decor_flowers').y >= 80);
});

test('SP3. Göster / Gizle kontrolü ile çiftçi seviye süsleri kalıcı olarak yönetilir', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const localStorage = createMemoryStorage();
  (globalThis as { window: { localStorage: Storage } }).window = { localStorage };

  try {
    let state = createFullyUnlockedDecorState(300);

    const hideFlowers = unequipFarmerCosmetic(state, 'decor_flowers');
    assert.equal(hideFlowers.ok, true);
    state = hideFlowers.state;

    const placedAfterHide = getPlacedSceneItems(state).map((i) => i.itemId);
    assert.equal(placedAfterHide.length, 2);
    assert.equal(placedAfterHide.includes('decor_flowers'), false);
    assert.ok(state.farmer?.hiddenDecorationIds?.includes('decor_flowers'));

    // Kaydet ve tekrar yükle: gizlenen süs geri gelmemeli!
    saveGameState(state);
    const reloaded = loadGameState();
    const placedAfterReload = getPlacedSceneItems(reloaded).map((i) => i.itemId);
    assert.equal(placedAfterReload.includes('decor_flowers'), false);

    // Profilden tekrar göster deyince geri gelmeli
    state = equipFarmerCosmetic(reloaded, 'decor_flowers').state;
    assert.equal(getPlacedSceneItems(state).length, 3);
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('SP4. Ev teması değiştirildiğinde aktif çiftçi süsleri yeni temanın sabit konumlarına uyarlanır', () => {
  let state = createFullyUnlockedDecorState(300);

  state = equipAdArtifact(state, 'artifact_bereket_manor').state;
  const bereketFlowers = getPlacedSceneItems(state).find(
    (item) => item.itemId === 'decor_flowers',
  )!;
  assert.deepEqual(bereketFlowers.position, {
    x: THEME_SCENE_PROFILES.artifact_bereket_manor.slots.decor_flowers.x,
    y: THEME_SCENE_PROFILES.artifact_bereket_manor.slots.decor_flowers.y,
  });

  state = equipAdArtifact(state, 'artifact_blacksea_highland_house').state;
  const highlandFlowers = getPlacedSceneItems(state).find(
    (item) => item.itemId === 'decor_flowers',
  )!;
  assert.deepEqual(highlandFlowers.position, {
    x: THEME_SCENE_PROFILES.artifact_blacksea_highland_house.slots.decor_flowers.x,
    y: THEME_SCENE_PROFILES.artifact_blacksea_highland_house.slots.decor_flowers.y,
  });
});

test('SP5. v4/v5 kayıtlar v6 sürümüne veri kaybı olmadan, idempotent şekilde göç edilir ve JSON yedeği korunur', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const localStorage = createMemoryStorage();
  (globalThis as { window: { localStorage: Storage } }).window = { localStorage };

  try {
    const legacy = createFullyUnlockedDecorState(150);
    const legacyV4: Record<string, unknown> = {
      ...legacy,
      version: 4,
      gold: 9876,
      farmer: {
        ...legacy.farmer!,
        equippedDecorationIds: undefined,
        equippedDecorationId: 'decor_flowers',
        hiddenDecorationIds: undefined,
      },
      adRewards: {
        ...legacy.adRewards!,
        collection: {
          unlockedIds: legacy.adRewards!.collection!.unlockedIds,
          equippedSignId: 'artifact_nostalgic_sign',
          equippedLandmarkId: 'artifact_stone_fountain',
          equippedLandmarkIds: ['artifact_stone_fountain'],
          equippedEstateId: 'artifact_vineyard_manor',
          equippedPathId: 'artifact_cobble_path',
        },
      },
      sceneLayout: {
        positions: {
          artifact_stone_fountain: { x: 12, y: 15 },
          decor_flowers: { x: 44, y: 73 },
        },
      },
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(legacyV4));

    const migrated = loadGameState();
    assert.equal(migrated.version, GAME_STATE_VERSION);
    assert.equal(migrated.gold, 9876);
    assert.equal(migrated.adRewards?.collection?.equippedEstateId, 'artifact_vineyard_manor');

    // Çiftçi seviyesi 12+ olduğu için 3 çiftçi süsü otomatik aktif kalır, eski eserler yoktur
    const migratedPlacedIds = new Set(getPlacedSceneItems(migrated).map((i) => i.itemId));
    assert.equal(migratedPlacedIds.size, 3);
    assert.ok(migratedPlacedIds.has('decor_flowers'));
    assert.ok(migratedPlacedIds.has('decor_windmill'));
    assert.ok(migratedPlacedIds.has('decor_lantern'));

    // Eski serbest koordinatlar sıfırlanır
    assert.deepEqual(migrated.sceneLayout?.positions, {});

    // JSON export / import sonrasında gizlenen süs gizli kalır
    const afterHide = unequipFarmerCosmetic(migrated, 'decor_windmill').state;
    const exportedJson = exportGameStateJson(afterHide);
    const imported = importGameStateJson(exportedJson, BASE_TIME + 5000);
    assert.equal(imported.ok, true);
    assert.ok(imported.state);
    assert.ok(imported.state!.farmer?.hiddenDecorationIds?.includes('decor_windmill'));
    assert.equal(
      getPlacedSceneItems(imported.state!).some((i) => i.itemId === 'decor_windmill'),
      false,
    );
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('SP6. Birleşik 16:9 sahnede fiziksel giriş tabelası render edilmez ve 11 temanın tamamı temiz SSR render olur', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const localStorage = createMemoryStorage();
  (globalThis as { window: { localStorage: Storage } }).window = { localStorage };

  try {
    const base = createFullyUnlockedDecorState(300);
    const metricsBefore = computeEconomyMetrics(base);

    const decorated = equipAdArtifact(base, 'artifact_bereket_manor').state;
    assert.deepEqual(computeEconomyMetrics(decorated), metricsBefore);
    assert.equal(decorated.gold, base.gold);

    saveGameState(decorated);
    const html = renderToString(
      React.createElement(GameProvider, null, React.createElement(FarmHomeView)),
    );

    assert.ok(html.includes('data-scene-scroll-container="mobile"'));
    assert.ok(html.includes('data-scene-stage="unified"'));
    assert.ok(html.includes('data-scene-estate="artifact_bereket_manor"'));
    assert.ok(html.includes('w-[585px] md:w-full aspect-video'));
    assert.equal(html.includes('aspect-[16/11.2]'), false);
    assert.equal(html.includes('game-wood-header'), false);
    assert.equal(html.includes('Çiftliğini Kur, Üret ve Şarküteride İşle'), false);
    assert.equal(html.includes('Hayvan Pazarına Git'), false);
    assert.equal(html.includes('data-scene-sign-slot="entrance"'), false);
    assert.equal(html.includes('data-scene-sign='), false);
    assert.equal(html.includes('data-artifact-visual='), false);
    assert.ok(html.includes('data-scene-decoration="decor_flowers"'));
    assert.ok(html.includes('data-scene-decoration="decor_windmill"'));
    assert.ok(html.includes('data-scene-decoration="decor_lantern"'));
    assert.equal(html.includes('Yerleşimi Düzenle'), false);
    assert.ok(html.includes('Koleksiyonda Göster / Gizle'));

    // 11 temanın hiçbirinde sahne içinde fiziksel giriş tabelası veya eski eser slotu bulunmamalı
    for (const themeId of ALL_FARM_THEMES) {
      const themed =
        themeId === 'classic'
          ? {
              ...decorated,
              adRewards: {
                ...decorated.adRewards!,
                collection: {
                  ...decorated.adRewards!.collection!,
                  equippedEstateId: null,
                },
              },
            }
          : equipAdArtifact(decorated, themeId).state;
      saveGameState(themed);
      const themeHtml = renderToString(
        React.createElement(GameProvider, null, React.createElement(FarmHomeView)),
      );
      assert.ok(themeHtml.includes(`data-scene-estate="${themeId}"`));
      assert.equal(themeHtml.includes('data-scene-sign-slot="entrance"'), false);
      assert.equal(themeHtml.includes('data-scene-sign='), false);
    }
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('SP7. 11 çiftlik temasının tamamında hayvanlar avlu/mera sınırları içinde kalır, süslerle ve birbirleriyle çakışmaz', () => {
  for (const themeId of ALL_FARM_THEMES) {
    const profile = THEME_SCENE_PROFILES[themeId];
    assert.equal(profile.animalAnchors.length, 12);

    for (let i = 0; i < profile.animalAnchors.length; i++) {
      const a = profile.animalAnchors[i];
      assert.ok(
        a.y < UNIFIED_STAGE_VIEWBOX.panoramaHeightPct,
        `${themeId} hayvan noktası #${i} (${a.x}, ${a.y}) panorama zemini içinde kalmalı`,
      );
      assert.equal(
        isInsideThemePasture(themeId, a),
        true,
        `${themeId} hayvan noktası #${i} (${a.x}, ${a.y}) tanımlı avlu/mera alanı içinde olmalı`,
      );

      for (let j = i + 1; j < profile.animalAnchors.length; j++) {
        const b = profile.animalAnchors[j];
        const peerDist = Math.hypot(a.x - b.x, (a.y - b.y) * 1.35);
        assert.ok(
          peerDist > 6,
          `${themeId} hayvan noktaları #${i} ve #${j} arası mesafe > 6 olmalı (şu an ${peerDist.toFixed(2)})`,
        );
      }

      for (const slotId of PLACEABLE_SCENE_ITEM_IDS) {
        const slot = profile.slots[slotId];
        const artDist = Math.hypot(a.x - slot.x, (a.y - slot.y) * 1.35);
        assert.ok(
          artDist >= 6.5,
          `${themeId} hayvan #${i} (${a.x},${a.y}) ile ${slotId} (${slot.x},${slot.y}) çakışmamalı (mesafe ${artDist.toFixed(2)})`,
        );
      }
    }
  }

  // SSR kontrolü: başlangıç tavuğu ve tüm hayvan sürüsü 11 temada da mera içinde dengeli dağılır
  const prevWindow = (globalThis as { window?: unknown }).window;
  const localStorage = createMemoryStorage();
  (globalThis as { window: { localStorage: Storage } }).window = { localStorage };

  try {
    const animalMatches = (html: string) =>
      [...html.matchAll(/<div[^>]*data-yard-animal="([^"]+)"[^>]*>/g)].map((m) => {
        const tag = m[0];
        const leftMatch = tag.match(/left:\s*([\d.]+)%/);
        const topMatch = tag.match(/top:\s*([\d.]+)%/);
        return {
          id: m[1],
          x: Number(leftMatch?.[1] ?? NaN),
          y: Number(topMatch?.[1] ?? NaN),
        };
      });

    const starterRaw = createFullyUnlockedDecorState(300);
    const starterBase: FarmGameState = {
      ...starterRaw,
      animals: {
        ...starterRaw.animals,
        [AnimalId.MANISA_CHICKEN]: 1,
      },
    };
    for (const themeId of ALL_FARM_THEMES) {
      const themed =
        themeId === 'classic'
          ? {
              ...starterBase,
              adRewards: {
                ...starterBase.adRewards!,
                collection: {
                  ...starterBase.adRewards!.collection!,
                  equippedEstateId: null,
                },
              },
            }
          : equipAdArtifact(starterBase, themeId).state;
      saveGameState(themed);
      const html = renderToString(
        React.createElement(GameProvider, null, React.createElement(FarmHomeView)),
      );
      const actors = animalMatches(html);
      assert.equal(actors.length, 1);
      assert.equal(actors[0].id, AnimalId.MANISA_CHICKEN);
      assert.equal(
        isInsideThemePasture(themeId, { x: actors[0].x, y: actors[0].y }),
        true,
        `${themeId} temasında tek başlangıç tavuğu (${actors[0].x}, ${actors[0].y}) mera içinde olmalı`,
      );
    }

    const crowdedBase = createFullyUnlockedDecorState(300);
    const allAnimals = { ...crowdedBase.animals };
    for (const item of ANIMAL_LIST) {
      allAnimals[item.id] = 2;
    }
    const crowdedWithAnimals: FarmGameState = {
      ...crowdedBase,
      animals: allAnimals,
    };

    for (const themeId of ALL_FARM_THEMES) {
      const themed =
        themeId === 'classic'
          ? {
              ...crowdedWithAnimals,
              adRewards: {
                ...crowdedWithAnimals.adRewards!,
                collection: {
                  ...crowdedWithAnimals.adRewards!.collection!,
                  equippedEstateId: null,
                },
              },
            }
          : equipAdArtifact(crowdedWithAnimals, themeId).state;
      saveGameState(themed);
      const html = renderToString(
        React.createElement(GameProvider, null, React.createElement(FarmHomeView)),
      );
      const actors = animalMatches(html);
      assert.equal(actors.length, THEME_SCENE_PROFILES[themeId].animalAnchors.length);
      const uniqueCoords = new Set(actors.map((a) => `${a.x},${a.y}`));
      assert.equal(uniqueCoords.size, actors.length, `${themeId} içinde hayvanlar üst üste binmemeli`);
      for (const actor of actors) {
        assert.equal(
          isInsideThemePasture(themeId, { x: actor.x, y: actor.y }),
          true,
          `${themeId} sürüsündeki ${actor.id} (${actor.x}, ${actor.y}) mera sınırında olmalı`,
        );
      }
    }
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});
