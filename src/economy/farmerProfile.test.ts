import assert from 'node:assert/strict';
import test from 'node:test';
import { STORAGE_KEY } from './config';
import { advanceSimulation, createInitialGameState } from './engine';
import {
  FARMER_XP_RATES,
  computeFarmerLevelProgress,
  equipFarmerCosmetic,
  getRewardForLevel,
  getXpRequiredForLevelUp,
  grantFarmerXp,
  unequipFarmerCosmetic,
} from './farmerProfile';
import { loadGameState } from '../services/storage';
import { FarmerXpActionType } from '../types/game';

const NOW = new Date(2026, 4, 15, 14, 0, 0).getTime();

test('F1. XP eğrisi sonsuza kadar artar ve seviye ilerlemesi doğru hesaplanır', () => {
  const start = computeFarmerLevelProgress(0);
  assert.equal(start.level, 1);
  assert.equal(start.currentLevelXp, 0);
  assert.equal(start.xpForNextLevel, getXpRequiredForLevelUp(1));
  assert.equal(start.percent, 0);

  let prevNeeded = 0;
  for (let lvl = 1; lvl <= 30; lvl++) {
    const needed = getXpRequiredForLevelUp(lvl);
    assert.ok(needed > prevNeeded, `Seviye ${lvl} XP gereksinimi önceki seviyeden büyük olmalı`);
    prevNeeded = needed;
  }

  // Çok yüksek XP ile sonsuz prestij seviyeleri (20+) desteklenmeli
  let cumulativeFor20 = 0;
  for (let lvl = 1; lvl < 20; lvl++) {
    cumulativeFor20 += getXpRequiredForLevelUp(lvl);
  }
  const level20Progress = computeFarmerLevelProgress(cumulativeFor20);
  assert.equal(level20Progress.level, 20);
  assert.ok(computeFarmerLevelProgress(cumulativeFor20 + 50000).level > 20);
  const prestigeReward = getRewardForLevel(20);
  assert.ok(prestigeReward.gold > 0);
  assert.equal(prestigeReward.cosmetics.length, 2);
});

test('F2. Gerçek işlemlerden XP kazanılır, mükerrer txId engellenir ve seviye ödülü yalnızca bir kez verilir', () => {
  let state = createInitialGameState(NOW);
  const initialGold = state.gold;
  const initialQuestXp = state.quests?.xp ?? 0;

  // Tüm aksiyon tiplerinin pozitif XP tanımları mevcut
  const actionTypes: FarmerXpActionType[] = [
    'collect_products',
    'sell_products',
    'complete_daily_quest',
    'complete_daily_bonus',
    'buy_animal',
    'breed_animal',
    'upgrade_animal',
    'upgrade_building',
    'expand_farm',
    'craft_deli',
  ];
  for (const act of actionTypes) {
    assert.ok(FARMER_XP_RATES[act] > 0);
  }

  // Seviye 1 -> Seviye 2 için gereken XP'yi tek işlemle aş (expand_farm = 80 XP x 2 = 160 XP)
  const r1 = grantFarmerXp(state, {
    txId: 'tx-expand-1',
    actionType: 'expand_farm',
    count: 2,
    timestamp: NOW,
  });
  assert.equal(r1.xpAdded, 160);
  assert.equal(r1.previousLevel, 1);
  assert.equal(r1.newLevel, 2);
  assert.equal(r1.unlockedRewards.length, 1);
  assert.equal(r1.unlockedRewards[0].level, 2);
  const lv2Reward = getRewardForLevel(2);
  assert.equal(r1.state.gold, initialGold + lv2Reward.gold);
  assert.deepEqual(r1.state.farmer?.claimedRewards, [2]);
  assert.equal(r1.state.farmer?.unlockedCosmeticIds.includes('title_apprentice'), true);
  assert.equal(r1.state.farmer?.unlockedCosmeticIds.includes('badge_sprout'), true);
  // Günlük görev DP'si (quests.xp) karışmamalı
  assert.equal(r1.state.quests?.xp ?? 0, initialQuestXp);

  // Aynı txId tekrar gönderilirse XP veya altın verilmemeli
  const rDup = grantFarmerXp(r1.state, {
    txId: 'tx-expand-1',
    actionType: 'expand_farm',
    count: 2,
    timestamp: NOW + 1000,
  });
  assert.equal(rDup.xpAdded, 0);
  assert.equal(rDup.state.gold, r1.state.gold);
  assert.equal(rDup.unlockedRewards.length, 0);

  // Yeni bir işlemle aynı seviyede kalırken 2. seviye ödülü ikinci kez verilmemeli
  const rSameLevel = grantFarmerXp(rDup.state, {
    txId: 'tx-sell-1',
    actionType: 'sell_products',
    count: 1,
    timestamp: NOW + 2000,
  });
  assert.equal(rSameLevel.xpAdded, FARMER_XP_RATES.sell_products);
  assert.equal(rSameLevel.newLevel, 2);
  assert.equal(rSameLevel.unlockedRewards.length, 0);
  assert.equal(rSameLevel.state.gold, rDup.state.gold);
});

test('F3. Çevrimdışı ilerleme hesaplaması XP vermez ve kozmetik kuşanma kilidi korunur', () => {
  const state = createInitialGameState(NOW);
  const sixHoursLater = NOW + 6 * 60 * 60 * 1000;

  // advanceSimulation tek başına farmer XP'sini artırmamalı
  const sim = advanceSimulation(state, sixHoursLater);
  assert.equal(sim.state.farmer?.totalXp ?? 0, 0);
  assert.equal(sim.state.farmer?.level ?? 1, 1);

  // Kilitli kozmetik kuşanılamaz
  const lockedEquip = equipFarmerCosmetic(state, 'title_legend');
  assert.equal(lockedEquip.ok, false);

  // Seviye 2'ye çıkıp açılan unvan & rozeti kuşan ve kaldır
  const leveled = grantFarmerXp(state, {
    txId: 'tx-levelup-2',
    actionType: 'complete_daily_bonus',
    count: 2,
    timestamp: NOW,
  }).state;

  const eqTitle = equipFarmerCosmetic(leveled, 'title_apprentice');
  assert.equal(eqTitle.ok, true);
  assert.equal(eqTitle.state.farmer?.equippedTitleId, 'title_apprentice');

  const eqBadge = equipFarmerCosmetic(eqTitle.state, 'badge_sprout');
  assert.equal(eqBadge.ok, true);
  assert.equal(eqBadge.state.farmer?.equippedBadgeId, 'badge_sprout');

  const uneqBadge = unequipFarmerCosmetic(eqBadge.state, 'badge');
  assert.equal(uneqBadge.ok, true);
  assert.equal(uneqBadge.state.farmer?.equippedBadgeId, null);

  const uneqTitle = unequipFarmerCosmetic(uneqBadge.state, 'title');
  assert.equal(uneqTitle.ok, true);
  assert.equal(uneqTitle.state.farmer?.equippedTitleId, 'title_new_farmer');
});

test('F4. Eski v3 localStorage kaydı veri kaybı olmadan göç edilir ve sahte XP üretilmez', () => {
  const legacyV3 = {
    version: 3,
    gold: 1250,
    feedStock: 42,
    totalGoldEarned: 5600,
    themeMode: 'night',
    lastTickAt: NOW,
    history: [],
  };

  (globalThis as Record<string, unknown>).window = {
    localStorage: {
      getItem: (k: string) => (k === STORAGE_KEY ? JSON.stringify(legacyV3) : null),
      setItem: () => {},
    },
  };

  const loaded = loadGameState();
  assert.equal(loaded.gold, 1250);
  assert.equal(loaded.feedStock, 42);
  assert.equal(loaded.themeMode, 'night');
  assert.equal(loaded.farmer?.level, 1);
  assert.equal(loaded.farmer?.totalXp, 0);
  assert.deepEqual(loaded.farmer?.claimedRewards, []);
});

test('F5. TopBar, FarmHomeView, ProgressSubNav ve FarmerProfileView SSR hatasız render edilir', async () => {
  const React = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { GameProvider } = await import('../context/GameContext');
  const { TopBar } = await import('../components/TopBar');
  const { FarmHomeView } = await import('../components/FarmHomeView');
  const { FarmerProfileView } = await import('../components/FarmerProfileView');
  const { ProgressSubNav } = await import('../components/ProgressSubNav');

  let sample = createInitialGameState(Date.now());
  sample = grantFarmerXp(sample, {
    txId: 'ssr-xp-1',
    actionType: 'expand_farm',
    count: 4,
    timestamp: Date.now(),
  }).state;
  sample = equipFarmerCosmetic(sample, 'sign_wood').state;

  for (const mode of ['day', 'night'] as const) {
    sample.themeMode = mode;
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
        React.createElement(TopBar, { onOpenReset: () => {} }),
        React.createElement(ProgressSubNav),
        React.createElement(FarmHomeView),
        React.createElement(FarmerProfileView),
      ),
    );

    assert.ok(html.includes('Çiftçi Profili'));
    assert.ok(html.includes('Seviye '));
    assert.ok(html.includes('Neşeli Çiftlik'));
    assert.ok(html.includes('Seviye Ödülleri Yolculuğu'));
  }
});
