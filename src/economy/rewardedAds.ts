import {
  EconomyActionResult,
  FarmGameState,
  RewardedAdState,
  TransactionLogItem,
  TransactionType,
} from '../types/game';
import {
  createInitialAdCollectionState,
  reconcileAdCollectionWithTotalWatched,
} from './adCollection';
import { getLocalDateKey, recordGoldTransaction } from './economyStats';
import { computeFarmerLevelProgress } from './farmerProfile';

export const AD_REWARD_CONFIG = {
  maxDailyAds: 3,
  cooldownSeconds: 20 * 60,
  baseGold: 60,
  goldPerLevel: 15,
  maxGold: 270,
  maxCallbackIds: 30,
} as const;

export type RewardedAdBlockReason = 'daily_limit' | 'cooldown' | null;

export interface RewardedAdStatus {
  dateKey: string;
  watchedToday: number;
  remainingDaily: number;
  maxDaily: number;
  cooldownRemainingSeconds: number;
  nextRewardGold: number;
  farmerLevel: number;
  canWatch: boolean;
  blockReason: RewardedAdBlockReason;
}

export interface ClaimRewardedAdResult extends EconomyActionResult {
  goldGranted: number;
}

export function createInitialRewardedAdState(now: number = Date.now()): RewardedAdState {
  return {
    dateKey: getLocalDateKey(now),
    watchedToday: 0,
    lastWatchedAt: null,
    totalWatched: 0,
    totalGoldEarned: 0,
    claimedCallbackIds: [],
    collection: createInitialAdCollectionState(),
  };
}

export function calculateRewardedAdGold(farmerLevel: number): number {
  const safeLevel = Math.max(1, Math.floor(Number.isFinite(farmerLevel) ? farmerLevel : 1));
  return Math.min(
    AD_REWARD_CONFIG.maxGold,
    AD_REWARD_CONFIG.baseGold + (safeLevel - 1) * AD_REWARD_CONFIG.goldPerLevel,
  );
}

export function syncRewardedAdPeriod(
  state: FarmGameState,
  now: number = Date.now(),
): FarmGameState {
  const currentDateKey = getLocalDateKey(now);
  const existing = state.adRewards;

  if (!existing) {
    return {
      ...state,
      adRewards: createInitialRewardedAdState(now),
    };
  }

  const reconciled = reconcileAdCollectionWithTotalWatched(
    existing.collection,
    existing.totalWatched,
  ).collection;
  const needsCollectionInit = !existing.collection;

  if (existing.dateKey === currentDateKey && !needsCollectionInit) {
    return state;
  }

  return {
    ...state,
    adRewards: {
      ...existing,
      dateKey: currentDateKey,
      watchedToday: existing.dateKey === currentDateKey ? existing.watchedToday : 0,
      collection: reconciled,
    },
  };
}

export function getRewardedAdStatus(
  state: FarmGameState,
  now: number = Date.now(),
): RewardedAdStatus {
  const currentDateKey = getLocalDateKey(now);
  const existing = state.adRewards;
  const watchedToday =
    existing && existing.dateKey === currentDateKey
      ? Math.min(AD_REWARD_CONFIG.maxDailyAds, Math.max(0, Math.floor(existing.watchedToday)))
      : 0;
  const remainingDaily = Math.max(0, AD_REWARD_CONFIG.maxDailyAds - watchedToday);

  const lastWatchedAt =
    existing && typeof existing.lastWatchedAt === 'number' && Number.isFinite(existing.lastWatchedAt)
      ? existing.lastWatchedAt
      : null;

  let cooldownRemainingSeconds = 0;
  if (lastWatchedAt !== null && lastWatchedAt <= now) {
    const readyAt = lastWatchedAt + AD_REWARD_CONFIG.cooldownSeconds * 1000;
    if (readyAt > now) {
      cooldownRemainingSeconds = Math.ceil((readyAt - now) / 1000);
    }
  }

  const farmerLevel = computeFarmerLevelProgress(state.farmer?.totalXp ?? 0).level;
  const nextRewardGold = calculateRewardedAdGold(farmerLevel);

  let blockReason: RewardedAdBlockReason = null;
  if (remainingDaily <= 0) {
    blockReason = 'daily_limit';
  } else if (cooldownRemainingSeconds > 0) {
    blockReason = 'cooldown';
  }

  return {
    dateKey: currentDateKey,
    watchedToday,
    remainingDaily,
    maxDaily: AD_REWARD_CONFIG.maxDailyAds,
    cooldownRemainingSeconds,
    nextRewardGold,
    farmerLevel,
    canWatch: blockReason === null,
    blockReason,
  };
}

export function formatAdCooldown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  if (minutes > 0 && seconds > 0) {
    return `${minutes} dk ${String(seconds).padStart(2, '0')} sn`;
  }
  if (minutes > 0) {
    return `${minutes} dk`;
  }
  return `${seconds} sn`;
}

function appendHistoryItem(
  history: TransactionLogItem[],
  entry: TransactionLogItem,
): TransactionLogItem[] {
  return [entry, ...history].slice(0, 20);
}

/**
 * Yalnızca doğrulanmış reklam tamamlama callback'i sonrasında çağrılır.
 * - Günlük 3 reklam sınırı (yerel tarih) ve 20 dakika bekleme süresi denetlenir.
 * - Aynı callbackId ile ikinci kez ödül verilmez.
 * - XP, görev veya başarım ilerlemesi sağlamaz.
 * - Toplam başarılı reklam sayısıyla Çiftlik Eserleri eşiklerini açar.
 */
export function claimRewardedAdReward(
  state: FarmGameState,
  input: { callbackId: string; timestamp?: number },
): ClaimRewardedAdResult {
  const callbackId = typeof input.callbackId === 'string' ? input.callbackId.trim() : '';
  if (!callbackId) {
    return {
      state,
      ok: false,
      message: 'Reklam ödül doğrulaması geçersiz, hak tüketilmedi.',
      goldGranted: 0,
    };
  }

  const now = input.timestamp ?? Date.now();
  const synced = syncRewardedAdPeriod(state, now);
  const adState = synced.adRewards!;

  if (adState.claimedCallbackIds.includes(callbackId)) {
    return {
      state: synced,
      ok: false,
      message: 'Bu reklam ödülü zaten hesaba tanımlanmış.',
      goldGranted: 0,
    };
  }

  const status = getRewardedAdStatus(synced, now);
  if (status.blockReason === 'daily_limit') {
    return {
      state: synced,
      ok: false,
      message: 'Bugünkü 3 ücretsiz altın hakkın doldu. Yarın 00:00’da yenilenir.',
      goldGranted: 0,
    };
  }

  if (status.blockReason === 'cooldown') {
    return {
      state: synced,
      ok: false,
      message: `Sonraki ödüllü reklam için ${formatAdCooldown(status.cooldownRemainingSeconds)} beklemelisin.`,
      goldGranted: 0,
    };
  }

  const goldGranted = status.nextRewardGold;
  const nextTotalWatched = adState.totalWatched + 1;
  const { collection: nextCollection, newlyUnlocked } = reconcileAdCollectionWithTotalWatched(
    adState.collection,
    nextTotalWatched,
  );

  const nextAdState: RewardedAdState = {
    dateKey: status.dateKey,
    watchedToday: status.watchedToday + 1,
    lastWatchedAt: now,
    totalWatched: nextTotalWatched,
    totalGoldEarned: adState.totalGoldEarned + goldGranted,
    claimedCallbackIds: [...adState.claimedCallbackIds, callbackId].slice(
      -AD_REWARD_CONFIG.maxCallbackIds,
    ),
    collection: nextCollection,
  };

  let nextState: FarmGameState = {
    ...synced,
    gold: synced.gold + goldGranted,
    adRewards: nextAdState,
    history: appendHistoryItem(synced.history, {
      id: `${now}-ad-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: now,
      type: TransactionType.AD_REWARD,
      title: 'Ücretsiz Altın (Ödüllü Reklam)',
      detail: `Çiftçi Sv.${status.farmerLevel} reklam desteği`,
      goldDelta: goldGranted,
    }),
  };

  nextState = recordGoldTransaction(nextState, {
    txId: `ad:${callbackId}`,
    amount: goldGranted,
    category: 'ad_rewards',
    timestamp: now,
  });

  const unlockedSuffix =
    newlyUnlocked.length > 0
      ? ` Yeni Çiftlik Evi açıldı: ${newlyUnlocked.map((a) => a.name).join(', ')}!`
      : '';

  return {
    state: nextState,
    ok: true,
    message: `+${goldGranted} Altın ücretsiz reklam desteğiyle eklendi.${unlockedSuffix}`,
    goldGranted,
  };
}
