import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { FeedDepotView } from '../components/FeedDepotView';
import { QuestsView } from '../components/QuestsView';
import { GameProvider } from '../context/GameContext';
import { evaluateAchievements, getAchievementRawProgress } from './achievements';
import { STORAGE_KEY } from './config';
import { compute7DayEconomySummary, getLocalDateKey } from './economyStats';
import { createInitialGameState } from './engine';
import { getXpRequiredForLevelUp } from './farmerProfile';
import {
  AD_REWARD_CONFIG,
  calculateRewardedAdGold,
  claimRewardedAdReward,
  getRewardedAdStatus,
  syncRewardedAdPeriod,
} from './rewardedAds';
import {
  CapacitorAdMobRewardedAdapter,
  DevMockRewardedAdAdapter,
  getRewardedAdAvailability,
  setRewardedAdAdapter,
  showRewardedAd,
} from '../services/ads';
import { loadGameState, saveGameState } from '../services/storage';
import { TransactionType } from '../types/game';

const DAY_1_10AM = new Date(2026, 4, 15, 10, 0, 0).getTime();
const DAY_1_2355 = new Date(2026, 4, 15, 23, 55, 0).getTime();
const DAY_2_0005 = new Date(2026, 4, 16, 0, 5, 0).getTime();
const DAY_2_0016 = new Date(2026, 4, 16, 0, 16, 0).getTime();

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

test('R1. Reklam ödülü çiftçi seviyesine göre hesaplanır ve 270 altın tavanında sınırlandırılır', () => {
  assert.equal(calculateRewardedAdGold(1), 60);
  assert.equal(calculateRewardedAdGold(2), 75);
  assert.equal(calculateRewardedAdGold(5), 120);
  assert.equal(calculateRewardedAdGold(14), 255);
  assert.equal(calculateRewardedAdGold(15), 270);
  assert.equal(calculateRewardedAdGold(16), 270);
  assert.equal(calculateRewardedAdGold(25), 270);
});

test('R2. Günlük 3 hak, 20 dakika bekleme süresi ve yerel 00:00 yenilemesi eksiksiz çalışır', () => {
  let state = createInitialGameState(DAY_1_10AM);
  const startGold = state.gold;

  // 1. Reklam (10:00)
  const c1 = claimRewardedAdReward(state, { callbackId: 'cb-1', timestamp: DAY_1_10AM });
  assert.equal(c1.ok, true);
  assert.equal(c1.goldGranted, 60);
  state = c1.state;
  assert.equal(state.gold, startGold + 60);

  let status = getRewardedAdStatus(state, DAY_1_10AM + 19 * 60_000 + 59_000);
  assert.equal(status.remainingDaily, 2);
  assert.equal(status.canWatch, false);
  assert.equal(status.blockReason, 'cooldown');
  assert.equal(status.cooldownRemainingSeconds, 1);

  // 20 dakika dolmadan çağrı reddedilir ve hak tüketilmez
  const earlyAttempt = claimRewardedAdReward(state, {
    callbackId: 'cb-early',
    timestamp: DAY_1_10AM + 10 * 60_000,
  });
  assert.equal(earlyAttempt.ok, false);
  assert.equal(earlyAttempt.goldGranted, 0);
  assert.equal(earlyAttempt.state.adRewards?.watchedToday, 1);

  // 2. Reklam (10:20)
  const t2 = DAY_1_10AM + AD_REWARD_CONFIG.cooldownSeconds * 1000;
  const c2 = claimRewardedAdReward(state, { callbackId: 'cb-2', timestamp: t2 });
  assert.equal(c2.ok, true);
  state = c2.state;
  assert.equal(state.adRewards?.watchedToday, 2);

  // 3. Reklam (10:40)
  const t3 = t2 + AD_REWARD_CONFIG.cooldownSeconds * 1000;
  const c3 = claimRewardedAdReward(state, { callbackId: 'cb-3', timestamp: t3 });
  assert.equal(c3.ok, true);
  state = c3.state;
  assert.equal(state.adRewards?.watchedToday, 3);

  // 20 dakika geçse bile 4. reklam günlük sınır nedeniyle engellenir
  const t4 = t3 + AD_REWARD_CONFIG.cooldownSeconds * 1000;
  status = getRewardedAdStatus(state, t4);
  assert.equal(status.remainingDaily, 0);
  assert.equal(status.canWatch, false);
  assert.equal(status.blockReason, 'daily_limit');

  const c4 = claimRewardedAdReward(state, { callbackId: 'cb-4', timestamp: t4 });
  assert.equal(c4.ok, false);
  assert.equal(c4.goldGranted, 0);
  assert.equal(c4.state.gold, startGold + 180);

  // Gece 23:55'te izlenen reklam sonrası 00:05'te gün yenilenir (hak 3 olur) ancak 20 dk bekleme korunur
  let nightState = createInitialGameState(DAY_1_2355);
  nightState = claimRewardedAdReward(nightState, {
    callbackId: 'cb-night',
    timestamp: DAY_1_2355,
  }).state;

  const syncedNextDay = syncRewardedAdPeriod(nightState, DAY_2_0005);
  assert.equal(syncedNextDay.adRewards?.dateKey, getLocalDateKey(DAY_2_0005));
  assert.equal(syncedNextDay.adRewards?.watchedToday, 0);

  const nextDayCooldownStatus = getRewardedAdStatus(syncedNextDay, DAY_2_0005);
  assert.equal(nextDayCooldownStatus.remainingDaily, 3);
  assert.equal(nextDayCooldownStatus.blockReason, 'cooldown');
  assert.equal(nextDayCooldownStatus.cooldownRemainingSeconds, 10 * 60);

  const nextDayReadyStatus = getRewardedAdStatus(syncedNextDay, DAY_2_0016);
  assert.equal(nextDayReadyStatus.canWatch, true);
  assert.equal(nextDayReadyStatus.blockReason, null);
});

test('R3. Aynı callbackId tekrar kullanıldığında ikinci kez ödül verilmez ve XP/görev/başarım ilerlemesi olmaz', () => {
  let xpForLv5 = 0;
  for (let lvl = 1; lvl < 5; lvl++) {
    xpForLv5 += getXpRequiredForLevelUp(lvl);
  }
  let state = createInitialGameState(DAY_1_10AM);
  state = {
    ...state,
    gold: 960,
    farmer: {
      ...state.farmer!,
      totalXp: xpForLv5, // Seviye 5 => 120 Altın reklam ödülü
      level: 5,
    },
  };
  const xpBefore = state.farmer!.totalXp;
  const totalGoldEarnedBefore = state.totalGoldEarned;
  const questProgressBefore = state.quests!.daily.quests.map((q) => q.progress);

  const first = claimRewardedAdReward(state, { callbackId: 'unique-cb-1', timestamp: DAY_1_10AM });
  assert.equal(first.ok, true);
  assert.equal(first.goldGranted, 120);
  assert.equal(first.state.gold, 1080);

  // XP, görevler ve doğal satış toplamı değişmemeli
  assert.equal(first.state.farmer!.totalXp, xpBefore);
  assert.equal(first.state.totalGoldEarned, totalGoldEarnedBefore);
  assert.deepEqual(
    first.state.quests!.daily.quests.map((q) => q.progress),
    questProgressBefore,
  );

  // Reklam altını ile 1000 altın sınırı geçilse bile first_1000_gold başarımı açılmamalı
  assert.equal(getAchievementRawProgress(first.state, 'first_1000_gold'), 960);
  const achEval = evaluateAchievements(first.state, DAY_1_10AM + 1000);
  assert.equal(achEval.newlyUnlocked.length, 0);
  assert.equal(achEval.state.achievements?.first_1000_gold, undefined);

  // Aynı callbackId ile tekrar ödeme engellenmeli (cooldown geçmiş olsa bile)
  const replay = claimRewardedAdReward(achEval.state, {
    callbackId: 'unique-cb-1',
    timestamp: DAY_1_10AM + 30 * 60_000,
  });
  assert.equal(replay.ok, false);
  assert.equal(replay.goldGranted, 0);
  assert.equal(replay.state.gold, 1080);
  assert.equal(replay.state.adRewards?.watchedToday, 1);

  // Ekonomi raporunda ayrı ad_rewards kalemi görünmeli
  const summary = compute7DayEconomySummary(achEval.state, DAY_1_10AM);
  assert.equal(summary.totalIncome, 120);
  assert.equal(summary.topIncomeCategories[0]?.category, 'ad_rewards');
  assert.equal(summary.topIncomeCategories[0]?.amount, 120);
  assert.equal(achEval.state.history[0]?.type, TransactionType.AD_REWARD);
});

test('R4. Eski kayıtlar (adRewards alanı olmadan) sıfırlanmadan yüklenir ve reklam verisi kalıcı saklanır', () => {
  const prevWindow = (globalThis as { window?: unknown }).window;
  const localStorage = createMemoryStorage();
  (globalThis as { window: { localStorage: Storage } }).window = { localStorage };

  try {
    const legacyState = createInitialGameState(DAY_1_10AM);
    delete (legacyState as { adRewards?: unknown }).adRewards;
    legacyState.gold = 777;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(legacyState));

    const loadedLegacy = loadGameState();
    assert.equal(loadedLegacy.gold, 777);
    assert.equal(loadedLegacy.adRewards?.watchedToday, 0);
    assert.equal(loadedLegacy.adRewards?.totalWatched, 0);

    const claimed = claimRewardedAdReward(loadedLegacy, {
      callbackId: 'persist-cb-1',
      timestamp: Date.now(),
    });
    assert.equal(claimed.ok, true);
    saveGameState(claimed.state);

    const reloaded = loadGameState();
    assert.equal(reloaded.gold, 777 + 60);
    assert.equal(reloaded.adRewards?.watchedToday, 1);
    assert.equal(reloaded.adRewards?.totalWatched, 1);
    assert.equal(reloaded.adRewards?.totalGoldEarned, 60);
    assert.ok(reloaded.adRewards?.claimedCallbackIds.includes('persist-cb-1'));
  } finally {
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('R5. Web ortamında gerçek reklam yoksa sahte altın verilmez; Capacitor AdMob yalnızca reward callback ile ödül döndürür', async () => {
  setRewardedAdAdapter(null);
  const webAvail = getRewardedAdAvailability();
  assert.equal(webAvail.mode, 'unavailable');
  assert.equal(webAvail.ready, false);

  const webShow = await showRewardedAd({ farmerLevel: 1, expectedGold: 60 });
  assert.equal(webShow.status, 'not_ready');

  // Yarıda bırakılan veya başarısız test adaptörü ödül döndürmemeli
  setRewardedAdAdapter(new DevMockRewardedAdAdapter({ outcome: 'dismissed', delayMs: 0 }));
  const dismissedRes = await showRewardedAd({ farmerLevel: 1, expectedGold: 60 });
  assert.equal(dismissedRes.status, 'dismissed');

  setRewardedAdAdapter(new DevMockRewardedAdAdapter({ outcome: 'failed', delayMs: 0 }));
  const failedRes = await showRewardedAd({ farmerLevel: 1, expectedGold: 60 });
  assert.equal(failedRes.status, 'failed');

  // Capacitor AdMob köprüsü: callback tetiklenmeden kapatılırsa ödül yok, tetiklenirse callbackId döner
  const prevWindow = (globalThis as { window?: unknown }).window;
  const listeners = new Map<string, Array<(info?: unknown) => void>>();

  try {
    let shouldReward = false;
    (globalThis as unknown as { window: Record<string, unknown> }).window = {
      Capacitor: {
        isNativePlatform: () => true,
        Plugins: {
          AdMob: {
            prepareRewardVideoAd: async () => ({}),
            addListener: (evt: string, fn: (info?: unknown) => void) => {
              const arr = listeners.get(evt) || [];
              arr.push(fn);
              listeners.set(evt, arr);
              return { remove: () => {} };
            },
            showRewardVideoAd: async () => {
              if (shouldReward) {
                for (const fn of listeners.get('onRewardedVideoAdReward') || []) {
                  fn({ type: 'coins', amount: 1 });
                }
              }
              for (const fn of listeners.get('onRewardedVideoAdDismissed') || []) {
                fn({});
              }
            },
          },
        },
      },
    };

    const adapter = new CapacitorAdMobRewardedAdapter({
      adUnitId: 'ca-app-pub-test/rewarded',
    });
    setRewardedAdAdapter(adapter);
    assert.equal(adapter.getAvailability().ready, true);

    // Ödül callback'i olmadan kapatılırsa dismissed dönmeli
    shouldReward = false;
    const noRewardRes = await showRewardedAd({ farmerLevel: 1, expectedGold: 60 });
    assert.equal(noRewardRes.status, 'dismissed');

    // Gerçek reward callback'i tetiklendiğinde rewarded + callbackId dönmeli
    shouldReward = true;
    listeners.clear();
    const rewardRes = await showRewardedAd({ farmerLevel: 1, expectedGold: 60 });
    assert.equal(rewardRes.status, 'rewarded');
    if (rewardRes.status === 'rewarded') {
      assert.ok(rewardRes.callbackId.startsWith('admob_'));
    }
  } finally {
    setRewardedAdAdapter(null);
    (globalThis as { window?: unknown }).window = prevWindow;
  }
});

test('R6. Ücretsiz Altın kartı Görevler ve Yem Ambarı görünümlerinde hatasız SSR render olur', () => {
  setRewardedAdAdapter(null);
  const questsHtml = renderToString(
    React.createElement(GameProvider, null, React.createElement(QuestsView)),
  );
  assert.ok(questsHtml.includes('Ücretsiz Altın'));
  assert.ok(questsHtml.includes('3 / 3'));
  assert.ok(questsHtml.includes('Reklam Hazır Değil'));

  const feedHtml = renderToString(
    React.createElement(GameProvider, null, React.createElement(FeedDepotView)),
  );
  assert.ok(feedHtml.includes('Ücretsiz Altın'));
  assert.ok(feedHtml.includes('Kalan Günlük Hak'));
});
