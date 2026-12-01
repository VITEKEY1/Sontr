import {
  DeliOrderItem,
  DeliOrderRequirement,
  DeliOrdersState,
  DeliOrderSlotState,
  DeliProductId,
  DeliRecipe,
  EconomyActionResult,
  FarmGameState,
  ProductId,
  ProductQuality,
  TransactionType,
  UpgradeId,
} from '../types/game';
import {
  ANIMAL_LIST,
  DELI_ORDER_CONFIG,
  DELI_RECIPES,
  DELI_RECIPE_LIST,
  GAME_BALANCE_CONFIG,
} from './config';
import { getLocalDateKey } from './economyStats';
import { getQualityDeliPrice, getUpgradeCapacity } from './engine';

const CUSTOMER_TITLES = [
  'Köy Kahvaltı Evi',
  'Bakkal Hasan Usta',
  'Haftalık Pazar Tezgahı',
  'Kasaba Fırını',
  'Vadi Konukevi',
  'Yayla Şarküterisi',
];

function createOrderSignature(reqs: DeliOrderRequirement[]): string {
  return [...reqs]
    .sort((a, b) => a.recipeId.localeCompare(b.recipeId))
    .map((r) => `${r.recipeId}:${r.amount}`)
    .join('|');
}

export function getEligibleDeliRecipes(state: FarmGameState): DeliRecipe[] {
  const ownedProductIds = new Set<ProductId>();
  for (const animal of ANIMAL_LIST) {
    if ((state.animals[animal.id] || 0) > 0) {
      ownedProductIds.add(animal.productId);
    }
  }

  const eligible = DELI_RECIPE_LIST.filter((recipe) => {
    if (ownedProductIds.has(recipe.inputProductId)) {
      return true;
    }
    const rawStd = state.products[recipe.inputProductId] || 0;
    const rawQual = state.qualityProducts[recipe.inputProductId] || 0;
    const deliStd = state.deliStock[recipe.id] || 0;
    const deliQual = state.qualityDeliStock[recipe.id] || 0;
    return rawStd >= recipe.inputAmount || rawQual >= recipe.inputAmount || deliStd > 0 || deliQual > 0;
  });

  return eligible.length > 0 ? eligible : [DELI_RECIPES[DeliProductId.EGG_CARTON]];
}

function generateDeliOrder(
  state: FarmGameState,
  slotIndex: 0 | 1,
  sequence: number,
  avoidSignatures: Set<string>,
): DeliOrderItem {
  const eligible = getEligibleDeliRecipes(state);
  const farmerLevel = Math.max(1, state.farmer?.level ?? 1);
  const seed = Math.abs(sequence * 37 + slotIndex * 13 + farmerLevel * 7);

  let chosenReqs: DeliOrderRequirement[] = [];
  const maxAttempts = Math.max(4, eligible.length * 3);

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const s = seed + attempt * 11;
    const primary = eligible[s % eligible.length];
    let reqs: DeliOrderRequirement[];

    if (farmerLevel <= 2) {
      const amt = (s % 2) + 1; // 1-2 adet
      reqs = [{ recipeId: primary.id, amount: amt }];
    } else if (farmerLevel <= 5) {
      const useTwoRecipes = eligible.length >= 2 && s % 3 === 0;
      if (useTwoRecipes) {
        const secondary = eligible[(s + 1) % eligible.length];
        reqs = [
          { recipeId: primary.id, amount: (s % 2) + 1 }, // 1-2
          { recipeId: secondary.id, amount: 1 },
        ];
      } else {
        reqs = [{ recipeId: primary.id, amount: (s % 2) + 2 }]; // 2-3 adet
      }
    } else {
      const useTwoRecipes = eligible.length >= 2 && s % 2 === 0;
      if (useTwoRecipes) {
        const secondary = eligible[(s + 1) % eligible.length];
        reqs = [
          { recipeId: primary.id, amount: (s % 2) + 1 }, // 1-2
          { recipeId: secondary.id, amount: ((s >> 1) % 2) + 1 }, // 1-2 (toplam 2-4)
        ];
      } else {
        reqs = [{ recipeId: primary.id, amount: (s % 3) + 2 }]; // 2-4 adet
      }
    }

    const sig = createOrderSignature(reqs);
    chosenReqs = reqs;
    if (!avoidSignatures.has(sig)) {
      break;
    }
  }

  const totalUnits = chosenReqs.reduce((sum, r) => sum + r.amount, 0);
  const rewardXp = Math.min(
    DELI_ORDER_CONFIG.maxXpReward,
    Math.max(DELI_ORDER_CONFIG.minXpReward, 10 + totalUnits * 2 + (chosenReqs.length > 1 ? 2 : 0)),
  );
  const rewardFeed =
    seed % 3 === 0
      ? DELI_ORDER_CONFIG.minFeedBonus + (seed % (DELI_ORDER_CONFIG.maxFeedBonus - DELI_ORDER_CONFIG.minFeedBonus + 1))
      : 0;

  return {
    id: `order-${sequence}-${slotIndex}`,
    customerTitle: CUSTOMER_TITLES[(seed + slotIndex) % CUSTOMER_TITLES.length],
    requirements: chosenReqs,
    rewardXp,
    rewardFeed,
    bonusMultiplier: DELI_ORDER_CONFIG.orderBonusMultiplier,
  };
}

export function createInitialDeliOrdersState(
  stateOrNow: FarmGameState | number = Date.now(),
  maybeNow?: number,
): DeliOrdersState {
  const hasState = typeof stateOrNow === 'object' && stateOrNow !== null;
  const now = hasState ? maybeNow ?? Date.now() : stateOrNow;
  const baseState = hasState ? stateOrNow : ({ animals: {}, products: {}, qualityProducts: {}, deliStock: {}, qualityDeliStock: {} } as FarmGameState);

  const dateKey = getLocalDateKey(now);
  const avoid = new Set<string>();
  const order0 = generateDeliOrder(baseState, 0, 1, avoid);
  avoid.add(createOrderSignature(order0.requirements));
  const order1 = generateDeliOrder(baseState, 1, 2, avoid);

  return {
    dateKey,
    completedToday: 0,
    slots: [
      { slotIndex: 0, order: order0, cooldownUntil: null },
      { slotIndex: 1, order: order1, cooldownUntil: null },
    ],
    lastFreeRerollAt: null,
    orderSequence: 2,
  };
}

export function syncDeliOrdersPeriod(
  state: FarmGameState,
  now: number = Date.now(),
): FarmGameState {
  const todayKey = getLocalDateKey(now);
  const current = state.deliOrders;

  if (!current) {
    return {
      ...state,
      deliOrders: createInitialDeliOrdersState(state, now),
    };
  }

  let changed = false;
  const nextCompletedToday = current.dateKey === todayKey ? current.completedToday : 0;
  if (current.dateKey !== todayKey) {
    changed = true;
  }

  let nextSeq = current.orderSequence || 0;
  const activeSignatures = new Set<string>();
  for (const s of current.slots) {
    if (s.order) {
      activeSignatures.add(createOrderSignature(s.order.requirements));
    }
  }

  const nextSlots: DeliOrderSlotState[] = [0, 1].map((idx) => {
    const slotIdx = idx as 0 | 1;
    const existing = current.slots.find((s) => s.slotIndex === slotIdx) ?? {
      slotIndex: slotIdx,
      order: null,
      cooldownUntil: null,
    };

    const cooldownFinished = existing.cooldownUntil === null || now >= existing.cooldownUntil;

    if (nextCompletedToday >= DELI_ORDER_CONFIG.maxDailyOrders) {
      if (existing.cooldownUntil !== null && now >= existing.cooldownUntil) {
        changed = true;
        return { ...existing, cooldownUntil: null };
      }
      return existing;
    }

    if (!existing.order && cooldownFinished) {
      changed = true;
      nextSeq += 1;
      const newOrder = generateDeliOrder(state, slotIdx, nextSeq, activeSignatures);
      activeSignatures.add(createOrderSignature(newOrder.requirements));
      return {
        slotIndex: slotIdx,
        order: newOrder,
        cooldownUntil: null,
      };
    }

    return existing;
  });

  if (!changed) {
    return state;
  }

  return {
    ...state,
    deliOrders: {
      ...current,
      dateKey: todayKey,
      completedToday: nextCompletedToday,
      slots: nextSlots,
      orderSequence: nextSeq,
    },
  };
}

export function getDeliOrderPayoutGold(
  order: DeliOrderItem,
  quality: ProductQuality = 'standard',
): { baseGold: number; finalGold: number; bonusGold: number } {
  let baseGold = 0;
  for (const req of order.requirements) {
    const unitPrice =
      quality === 'quality'
        ? getQualityDeliPrice(req.recipeId)
        : DELI_RECIPES[req.recipeId].sellPriceGold;
    baseGold += req.amount * unitPrice;
  }
  const finalGold = Math.round(baseGold * order.bonusMultiplier);
  return {
    baseGold,
    finalGold,
    bonusGold: Math.max(0, finalGold - baseGold),
  };
}

export function canFulfillDeliOrderWithQuality(
  state: FarmGameState,
  order: DeliOrderItem,
  quality: ProductQuality,
): boolean {
  const stock = quality === 'quality' ? state.qualityDeliStock : state.deliStock;
  return order.requirements.every((req) => (stock[req.recipeId] || 0) >= req.amount);
}

export interface DeliOrderStatusSummary {
  completedToday: number;
  maxDailyOrders: number;
  dailyLimitReached: boolean;
  rerollCooldownRemainingSeconds: number;
  canReroll: boolean;
}

export function getDeliOrderStatus(
  state: FarmGameState,
  now: number = Date.now(),
): DeliOrderStatusSummary {
  const synced = syncDeliOrdersPeriod(state, now).deliOrders!;
  const dailyLimitReached = synced.completedToday >= DELI_ORDER_CONFIG.maxDailyOrders;
  const rerollRemaining =
    synced.lastFreeRerollAt !== null
      ? Math.max(
          0,
          Math.ceil(
            (synced.lastFreeRerollAt + DELI_ORDER_CONFIG.rerollCooldownSeconds * 1000 - now) /
              1000,
          ),
        )
      : 0;
  const hasAnyActiveOrder = synced.slots.some((s) => Boolean(s.order));

  return {
    completedToday: synced.completedToday,
    maxDailyOrders: DELI_ORDER_CONFIG.maxDailyOrders,
    dailyLimitReached,
    rerollCooldownRemainingSeconds: rerollRemaining,
    canReroll: !dailyLimitReached && rerollRemaining <= 0 && hasAnyActiveOrder,
  };
}

export function fulfillDeliOrder(
  state: FarmGameState,
  slotIndex: 0 | 1,
  quality: ProductQuality = 'standard',
  now: number = Date.now(),
): EconomyActionResult & { rewardXpAdded: number } {
  const syncedState = syncDeliOrdersPeriod(state, now);
  const deliOrders = syncedState.deliOrders!;

  if (deliOrders.completedToday >= DELI_ORDER_CONFIG.maxDailyOrders) {
    return {
      state: syncedState,
      ok: false,
      message: `Bugünkü ${DELI_ORDER_CONFIG.maxDailyOrders} bonus köy siparişi hakkın doldu.`,
      rewardXpAdded: 0,
    };
  }

  const slot = deliOrders.slots.find((s) => s.slotIndex === slotIndex);
  if (!slot || !slot.order) {
    return {
      state: syncedState,
      ok: false,
      message: 'Bu sipariş yuvası şu anda bekleme süresinde.',
      rewardXpAdded: 0,
    };
  }

  const order = slot.order;
  const sourceStock = quality === 'quality' ? syncedState.qualityDeliStock : syncedState.deliStock;
  for (const req of order.requirements) {
    if ((sourceStock[req.recipeId] || 0) < req.amount) {
      const recipeName = DELI_RECIPES[req.recipeId].name;
      return {
        state: syncedState,
        ok: false,
        message: `Teslimat için yeterli ${quality === 'quality' ? 'Kaliteli ' : ''}${recipeName} yok (${req.amount} adet gerekli).`,
        rewardXpAdded: 0,
      };
    }
  }

  const nextStandardDeli = { ...syncedState.deliStock };
  const nextQualityDeli = { ...syncedState.qualityDeliStock };
  const itemSummaries: string[] = [];

  for (const req of order.requirements) {
    if (quality === 'quality') {
      nextQualityDeli[req.recipeId] = Math.max(0, (nextQualityDeli[req.recipeId] || 0) - req.amount);
    } else {
      nextStandardDeli[req.recipeId] = Math.max(0, (nextStandardDeli[req.recipeId] || 0) - req.amount);
    }
    itemSummaries.push(`${req.amount}x ${DELI_RECIPES[req.recipeId].name}`);
  }

  const { finalGold } = getDeliOrderPayoutGold(order, quality);
  const nextGold = syncedState.gold + finalGold;
  const safeTime = Math.max(syncedState.lastTickAt, now);

  let addedFeed = 0;
  let nextFeedStock = syncedState.feedStock;
  if (order.rewardFeed > 0) {
    const feedCapacity = getUpgradeCapacity(
      UpgradeId.FEED_STORAGE,
      syncedState.upgrades[UpgradeId.FEED_STORAGE] || 1,
      syncedState.farmExpansionLevel || 1,
    );
    const freeFeedSpace = Math.max(
      0,
      feedCapacity - (syncedState.feedStock + syncedState.premiumFeedStock),
    );
    addedFeed = Math.min(order.rewardFeed, Math.floor(freeFeedSpace));
    if (addedFeed > 0) {
      nextFeedStock = Math.round((syncedState.feedStock + addedFeed) * 100) / 100;
    }
  }

  const cooldownUntil = now + DELI_ORDER_CONFIG.slotCooldownSeconds * 1000;
  const nextSlots = deliOrders.slots.map((s) =>
    s.slotIndex === slotIndex ? { ...s, order: null, cooldownUntil } : s,
  );

  const historyEntry = {
    id: `${safeTime}-order-${slotIndex}-${Math.random().toString(36).slice(2, 7)}`,
    type: TransactionType.SELL_DELI,
    title: `Köy Siparişi: ${order.customerTitle}`,
    detail: `${itemSummaries.join(', ')} (+%15 sipariş bonusu${addedFeed > 0 ? `, +${addedFeed} Yem` : ''})`,
    goldDelta: finalGold,
    timestamp: safeTime,
  };

  const totalDeliveredUnits = order.requirements.reduce((sum, req) => sum + req.amount, 0);

  const nextState: FarmGameState = {
    ...syncedState,
    gold: nextGold,
    feedStock: nextFeedStock,
    deliStock: nextStandardDeli,
    qualityDeliStock: nextQualityDeli,
    totalProductsSold: syncedState.totalProductsSold + totalDeliveredUnits,
    totalGoldEarned: syncedState.totalGoldEarned + finalGold,
    achievementStats: syncedState.achievementStats
      ? {
          ...syncedState.achievementStats,
          peakGold: Math.max(syncedState.achievementStats.peakGold, nextGold),
        }
      : undefined,
    lastTickAt: safeTime,
    history: [historyEntry, ...syncedState.history].slice(0, GAME_BALANCE_CONFIG.maxHistoryItems),
    deliOrders: {
      ...deliOrders,
      completedToday: deliOrders.completedToday + 1,
      slots: nextSlots,
    },
  };

  return {
    state: nextState,
    ok: true,
    rewardXpAdded: order.rewardXp,
    message: `${order.customerTitle} siparişi teslim edildi (+${finalGold} Altın, +${order.rewardXp} XP${addedFeed > 0 ? `, +${addedFeed} Yem` : ''})!`,
  };
}

export function rerollDeliOrders(
  state: FarmGameState,
  now: number = Date.now(),
): EconomyActionResult {
  const syncedState = syncDeliOrdersPeriod(state, now);
  const deliOrders = syncedState.deliOrders!;

  if (deliOrders.completedToday >= DELI_ORDER_CONFIG.maxDailyOrders) {
    return {
      state: syncedState,
      ok: false,
      message: 'Bugünkü günlük sipariş kotası dolduğu için yenileme yapılamıyor.',
    };
  }

  if (deliOrders.lastFreeRerollAt !== null) {
    const remainingMs =
      deliOrders.lastFreeRerollAt + DELI_ORDER_CONFIG.rerollCooldownSeconds * 1000 - now;
    if (remainingMs > 0) {
      const mins = Math.ceil(remainingMs / 60_000);
      return {
        state: syncedState,
        ok: false,
        message: `Ücretsiz yenileme için ${mins} dk beklemen gerekiyor.`,
      };
    }
  }

  const activeSlots = deliOrders.slots.filter((s) => Boolean(s.order));
  if (activeSlots.length === 0) {
    return {
      state: syncedState,
      ok: false,
      message: 'Yenilenecek aktif sipariş bulunmuyor.',
    };
  }

  let nextSeq = deliOrders.orderSequence || 0;
  const avoid = new Set<string>();
  for (const slot of deliOrders.slots) {
    if (slot.order) {
      avoid.add(createOrderSignature(slot.order.requirements));
    }
  }

  const nextSlots: DeliOrderSlotState[] = deliOrders.slots.map((slot) => {
    if (!slot.order) {
      return slot;
    }
    nextSeq += 1;
    const replacement = generateDeliOrder(syncedState, slot.slotIndex, nextSeq, avoid);
    avoid.add(createOrderSignature(replacement.requirements));
    return {
      ...slot,
      order: replacement,
    };
  });

  return {
    state: {
      ...syncedState,
      deliOrders: {
        ...deliOrders,
        slots: nextSlots,
        lastFreeRerollAt: now,
        orderSequence: nextSeq,
      },
    },
    ok: true,
    message: 'Aktif köy siparişleri yenilendi.',
  };
}
