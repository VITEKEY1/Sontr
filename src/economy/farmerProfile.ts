import {
  EconomyActionResult,
  FarmerCosmeticItem,
  FarmerCosmeticKind,
  FarmerLevelProgress,
  FarmerLevelReward,
  FarmerState,
  FarmerXpActionType,
  FarmGameState,
} from '../types/game';
import { recordGoldTransaction } from './economyStats';

export const FARMER_XP_RATES: Record<FarmerXpActionType, number> = {
  collect_products: 2,
  sell_products: 2,
  complete_daily_quest: 25,
  complete_daily_bonus: 60,
  buy_animal: 15,
  breed_animal: 30,
  upgrade_animal: 20,
  upgrade_building: 35,
  expand_farm: 80,
  craft_deli: 10,
  starter_milestone: 5,
  animal_care: 3,
  farm_milestone: 1,
  deli_order: 1,
};

export const BASE_FARMER_COSMETICS: FarmerCosmeticItem[] = [
  {
    id: 'title_new_farmer',
    kind: 'title',
    name: 'Yeni Çiftçi',
    description: 'Neşeli Çiftlikteki ilk adımın başlangıç unvanı.',
    unlockLevel: 1,
    iconKey: 'sprout',
  },
  {
    id: 'sign_classic',
    kind: 'sign',
    name: 'Klasik Çiftlik Tabelası',
    description: 'Avlunun girişinde duran sade kır tabelası.',
    unlockLevel: 1,
    iconKey: 'sign',
  },
  {
    id: 'title_apprentice',
    kind: 'title',
    name: 'Hevesli Çırak',
    description: '2. seviyeye ulaşan çalışkan çiftçilerin unvanı.',
    unlockLevel: 2,
    iconKey: 'sprout',
  },
  {
    id: 'badge_sprout',
    kind: 'badge',
    name: 'Filiz Rozeti',
    description: 'Profilinde parlayan taze yeşil filiz nişanı.',
    unlockLevel: 2,
    iconKey: 'award',
  },
  {
    id: 'sign_wood',
    kind: 'sign',
    name: 'Oyma Ahşap Tabela',
    description: 'El işçiliği ile süslenmiş sıcak meşe çiftlik tabelası.',
    unlockLevel: 3,
    iconKey: 'sign',
  },
  {
    id: 'decor_flowers',
    kind: 'decoration',
    name: 'Çiçekli Çit Süsü',
    description: 'Çiftlik panoramasını renklendiren kır çiçekleri demeti.',
    unlockLevel: 4,
    iconKey: 'flower',
  },
  {
    id: 'title_villager',
    kind: 'title',
    name: 'Mahalle Çiftçisi',
    description: 'Düzenli üretimiyle tanınan çiftlik sahibi unvanı.',
    unlockLevel: 5,
    iconKey: 'sprout',
  },
  {
    id: 'badge_wheat',
    kind: 'badge',
    name: 'Başak Rozeti',
    description: 'Bereketli hasadın simgesi altın başak rozeti.',
    unlockLevel: 5,
    iconKey: 'award',
  },
  {
    id: 'decor_windmill',
    kind: 'decoration',
    name: 'Rüzgar Gülü',
    description: 'Çiftlik avlusunda meltemle dönen ahşap süs değirmeni.',
    unlockLevel: 6,
    iconKey: 'windmill',
  },
  {
    id: 'sign_golden',
    kind: 'sign',
    name: 'Altın Başaklı Tabela',
    description: 'Kenarları altın varaklı prestij çiftlik tabelası.',
    unlockLevel: 7,
    iconKey: 'sign',
  },
  {
    id: 'title_breeder',
    kind: 'title',
    name: 'Usta Yetiştirici',
    description: 'Hayvan bakımı ve yetiştiricilikte ustalaşmış çiftçi unvanı.',
    unlockLevel: 8,
    iconKey: 'star',
  },
  {
    id: 'badge_gold',
    kind: 'badge',
    name: 'Altın Nişan',
    description: 'Üstün emek ve istikrar için verilen parlak altın rozet.',
    unlockLevel: 8,
    iconKey: 'award',
  },
  {
    id: 'title_bereket',
    kind: 'title',
    name: 'Bereket Ustası',
    description: '10. seviyeye erişen deneyimli çiftlik yöneticisi unvanı.',
    unlockLevel: 10,
    iconKey: 'crown',
  },
  {
    id: 'decor_lantern',
    kind: 'decoration',
    name: 'Taş Fener Süsü',
    description: 'Özellikle gece modunda avluyu aydınlatan sıcak fener.',
    unlockLevel: 10,
    iconKey: 'lantern',
  },
  {
    id: 'sign_valley',
    kind: 'sign',
    name: 'Vadi Armalı Tabela',
    description: 'Bereket Vadisinin resmi çiftlik armasını taşıyan tabela.',
    unlockLevel: 12,
    iconKey: 'sign',
  },
  {
    id: 'title_valley_leader',
    kind: 'title',
    name: 'Vadi Önderi',
    description: 'Bölgenin en üretken çiftliklerinden birinin lideri.',
    unlockLevel: 12,
    iconKey: 'crown',
  },
  {
    id: 'title_legend',
    kind: 'title',
    name: 'Efsanevi Çiftçi',
    description: '15. seviyede kazanılan en saygın çiftçi unvanı.',
    unlockLevel: 15,
    iconKey: 'crown',
  },
  {
    id: 'badge_crown',
    kind: 'badge',
    name: 'Vadi Tacı Rozeti',
    description: 'Usta çiftçilerin profilinde taşıdığı taçlı rozet.',
    unlockLevel: 15,
    iconKey: 'crown',
  },
];

const CURATED_LEVEL_GOLD: Record<number, { gold: number; summary: string }> = {
  2: { gold: 40, summary: '40 Altın, Hevesli Çırak unvanı ve Filiz Rozeti' },
  3: { gold: 60, summary: '60 Altın ve Oyma Ahşap Tabela' },
  4: { gold: 75, summary: '75 Altın ve Çiçekli Çit Süsü' },
  5: { gold: 100, summary: '100 Altın, Mahalle Çiftçisi unvanı ve Başak Rozeti' },
  6: { gold: 120, summary: '120 Altın ve Rüzgar Gülü dekorasyonu' },
  7: { gold: 140, summary: '140 Altın ve Altın Başaklı Tabela' },
  8: { gold: 160, summary: '160 Altın, Usta Yetiştirici unvanı ve Altın Nişan' },
  9: { gold: 180, summary: '180 Altın çiftlik geliştirme desteği' },
  10: { gold: 220, summary: '220 Altın, Bereket Ustası unvanı ve Taş Fener Süsü' },
  11: { gold: 240, summary: '240 Altın çiftlik geliştirme desteği' },
  12: { gold: 260, summary: '260 Altın, Vadi Önderi unvanı ve Vadi Armalı Tabela' },
  13: { gold: 280, summary: '280 Altın çiftlik geliştirme desteği' },
  14: { gold: 300, summary: '300 Altın çiftlik geliştirme desteği' },
  15: { gold: 350, summary: '350 Altın, Efsanevi Çiftçi unvanı ve Vadi Tacı Rozeti' },
};

const MAX_XP_TX_IDS = 80;

export function getXpRequiredForLevelUp(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return Math.round(100 + (safeLevel - 1) * 60 + Math.pow(safeLevel - 1, 1.45) * 25);
}

export function computeFarmerLevelProgress(totalXp: number): FarmerLevelProgress {
  const safeTotal = Math.max(0, Math.floor(totalXp));
  let level = 1;
  let remaining = safeTotal;
  let needed = getXpRequiredForLevelUp(level);

  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = getXpRequiredForLevelUp(level);
  }

  return {
    level,
    totalXp: safeTotal,
    currentLevelXp: remaining,
    xpForNextLevel: needed,
    xpRemaining: Math.max(0, needed - remaining),
    percent: needed > 0 ? Math.min(100, Math.round((remaining / needed) * 100)) : 0,
  };
}

export function getPrestigeCosmeticsForLevel(level: number): FarmerCosmeticItem[] {
  if (level <= 15 || level % 5 !== 0) {
    return [];
  }
  const tier = Math.floor((level - 15) / 5);
  return [
    {
      id: `prestige_title_${level}`,
      kind: 'title',
      name: `Usta Çiftçi · Kademe ${tier}`,
      description: `${level}. seviyeye ulaşan seçkin çiftçilerin prestij unvanı.`,
      unlockLevel: level,
      iconKey: 'crown',
    },
    {
      id: `prestige_badge_${level}`,
      kind: 'badge',
      name: `Sv.${level} Prestij Nişanı`,
      description: `${level}. seviye başarısını simgeleyen özel profil rozeti.`,
      unlockLevel: level,
      iconKey: 'star',
    },
  ];
}

export function getRewardForLevel(level: number): FarmerLevelReward {
  const safeLevel = Math.max(2, Math.floor(level));
  if (safeLevel <= 15) {
    const cosmetics = BASE_FARMER_COSMETICS.filter((c) => c.unlockLevel === safeLevel);
    const curated = CURATED_LEVEL_GOLD[safeLevel] || {
      gold: 50,
      summary: '50 Altın ödülü',
    };
    return {
      level: safeLevel,
      gold: curated.gold,
      cosmetics,
      summary: curated.summary,
    };
  }

  const prestigeGold = 150 + Math.min(250, (safeLevel - 15) * 15);
  const prestigeCosmetics = getPrestigeCosmeticsForLevel(safeLevel);
  const summary =
    prestigeCosmetics.length > 0
      ? `${prestigeGold} Altın, ${prestigeCosmetics.map((c) => c.name).join(' ve ')}`
      : `${prestigeGold} Altın ustalık ödülü`;

  return {
    level: safeLevel,
    gold: prestigeGold,
    cosmetics: prestigeCosmetics,
    summary,
  };
}

export function getAllAvailableCosmetics(currentLevel: number): FarmerCosmeticItem[] {
  const result = [...BASE_FARMER_COSMETICS];
  const upperCheck = Math.max(15, Math.ceil((currentLevel + 5) / 5) * 5);
  for (let lvl = 20; lvl <= upperCheck; lvl += 5) {
    result.push(...getPrestigeCosmeticsForLevel(lvl));
  }
  return result;
}

export function getCosmeticById(id: string | null | undefined, currentLevel: number = 15): FarmerCosmeticItem | null {
  if (!id) {
    return null;
  }
  const base = BASE_FARMER_COSMETICS.find((item) => item.id === id);
  if (base) {
    return base;
  }
  const match = id.match(/^prestige_(?:title|badge)_(\d+)$/);
  if (match) {
    const lvl = parseInt(match[1], 10);
    return getPrestigeCosmeticsForLevel(lvl).find((item) => item.id === id) || null;
  }
  return getAllAvailableCosmetics(currentLevel).find((item) => item.id === id) || null;
}

export function createInitialFarmerState(): FarmerState {
  return {
    totalXp: 0,
    level: 1,
    claimedRewards: [],
    unlockedCosmeticIds: ['title_new_farmer', 'sign_classic'],
    equippedTitleId: 'title_new_farmer',
    equippedBadgeId: null,
    equippedSignId: 'sign_classic',
    equippedDecorationId: null,
    equippedDecorationIds: [],
    hiddenDecorationIds: [],
    recordedXpTxIds: [],
  };
}

export function getEquippedDecorationIds(farmer: FarmerState | undefined | null): string[] {
  if (!farmer) {
    return [];
  }
  const hiddenSet = new Set<string>(
    Array.isArray(farmer.hiddenDecorationIds) ? farmer.hiddenDecorationIds : [],
  );
  const set = new Set<string>();
  if (Array.isArray(farmer.equippedDecorationIds)) {
    for (const id of farmer.equippedDecorationIds) {
      if (typeof id === 'string' && farmer.unlockedCosmeticIds.includes(id) && !hiddenSet.has(id)) {
        set.add(id);
      }
    }
  }
  if (
    farmer.equippedDecorationId &&
    farmer.unlockedCosmeticIds.includes(farmer.equippedDecorationId) &&
    !hiddenSet.has(farmer.equippedDecorationId)
  ) {
    set.add(farmer.equippedDecorationId);
  }
  return Array.from(set);
}

export interface GrantFarmerXpInput {
  txId: string;
  actionType: FarmerXpActionType;
  count?: number;
  explicitXp?: number;
  timestamp?: number;
}

export interface GrantFarmerXpResult {
  state: FarmGameState;
  xpAdded: number;
  previousLevel: number;
  newLevel: number;
  unlockedRewards: FarmerLevelReward[];
}

export function grantFarmerXp(
  state: FarmGameState,
  input: GrantFarmerXpInput,
): GrantFarmerXpResult {
  const farmer = state.farmer || createInitialFarmerState();
  const count = Math.max(0, Math.floor(input.count ?? 1));
  const xpAmount =
    input.explicitXp !== undefined
      ? Math.max(0, Math.round(input.explicitXp))
      : Math.max(0, Math.round(FARMER_XP_RATES[input.actionType] * count));

  if (!input.txId || xpAmount <= 0 || farmer.recordedXpTxIds.includes(input.txId)) {
    return {
      state,
      xpAdded: 0,
      previousLevel: farmer.level,
      newLevel: farmer.level,
      unlockedRewards: [],
    };
  }

  const timestamp = input.timestamp ?? Date.now();
  const prevProgress = computeFarmerLevelProgress(farmer.totalXp);
  const nextTotalXp = farmer.totalXp + xpAmount;
  const nextProgress = computeFarmerLevelProgress(nextTotalXp);

  const claimedSet = new Set<number>(farmer.claimedRewards);
  const unlockedCosmeticsSet = new Set<string>(farmer.unlockedCosmeticIds);
  const hiddenDecorSet = new Set<string>(farmer.hiddenDecorationIds ?? []);
  const equippedDecorSet = new Set<string>(getEquippedDecorationIds(farmer));
  const unlockedRewards: FarmerLevelReward[] = [];
  let bonusGold = 0;

  let workingState = state;

  if (nextProgress.level > 1) {
    for (let lvl = 2; lvl <= nextProgress.level; lvl++) {
      if (claimedSet.has(lvl)) {
        continue;
      }
      claimedSet.add(lvl);
      const reward = getRewardForLevel(lvl);
      unlockedRewards.push(reward);
      bonusGold += reward.gold;
      for (const item of reward.cosmetics) {
        unlockedCosmeticsSet.add(item.id);
        if (item.kind === 'decoration' && !hiddenDecorSet.has(item.id)) {
          equippedDecorSet.add(item.id);
        }
      }

      if (reward.gold > 0) {
        workingState = recordGoldTransaction(workingState, {
          txId: `level-reward:${lvl}`,
          amount: reward.gold,
          category: 'quest_achievement_rewards',
          timestamp,
        });
      }
    }
  }

  const nextEquippedDecorations = Array.from(equippedDecorSet);
  const nextGold = workingState.gold + bonusGold;
  const nextFarmer: FarmerState = {
    ...farmer,
    totalXp: nextTotalXp,
    level: nextProgress.level,
    claimedRewards: Array.from(claimedSet).sort((a, b) => a - b),
    unlockedCosmeticIds: Array.from(unlockedCosmeticsSet),
    equippedDecorationIds: nextEquippedDecorations,
    equippedDecorationId:
      farmer.equippedDecorationId && nextEquippedDecorations.includes(farmer.equippedDecorationId)
        ? farmer.equippedDecorationId
        : nextEquippedDecorations[0] ?? null,
    hiddenDecorationIds: Array.from(hiddenDecorSet),
    recordedXpTxIds: [...farmer.recordedXpTxIds, input.txId].slice(-MAX_XP_TX_IDS),
  };

  const finalState: FarmGameState = {
    ...workingState,
    gold: nextGold,
    achievementStats: workingState.achievementStats
      ? {
          ...workingState.achievementStats,
          peakGold: Math.max(workingState.achievementStats.peakGold, nextGold),
        }
      : undefined,
    farmer: nextFarmer,
  };

  return {
    state: finalState,
    xpAdded: xpAmount,
    previousLevel: prevProgress.level,
    newLevel: nextProgress.level,
    unlockedRewards,
  };
}

export function equipFarmerCosmetic(
  state: FarmGameState,
  cosmeticId: string,
): EconomyActionResult {
  const farmer = state.farmer || createInitialFarmerState();
  if (!farmer.unlockedCosmeticIds.includes(cosmeticId)) {
    return { state, ok: false, message: 'Bu ödül henüz açılmadı.' };
  }
  const item = getCosmeticById(cosmeticId, farmer.level);
  if (!item) {
    return { state, ok: false, message: 'Özelleştirme öğesi bulunamadı.' };
  }

  const nextFarmer: FarmerState = { ...farmer };
  if (item.kind === 'title') nextFarmer.equippedTitleId = item.id;
  else if (item.kind === 'badge') nextFarmer.equippedBadgeId = item.id;
  else if (item.kind === 'sign') nextFarmer.equippedSignId = item.id;
  else if (item.kind === 'decoration') {
    nextFarmer.hiddenDecorationIds = (farmer.hiddenDecorationIds ?? []).filter(
      (id) => id !== item.id,
    );
    const existing = getEquippedDecorationIds(nextFarmer);
    const updated = existing.includes(item.id) ? existing : [...existing, item.id];
    nextFarmer.equippedDecorationIds = updated;
    nextFarmer.equippedDecorationId = item.id;
  }

  return {
    state: { ...state, farmer: nextFarmer },
    ok: true,
    message:
      item.kind === 'decoration'
        ? `"${item.name}" çiftlik sahnesinde gösteriliyor.`
        : `"${item.name}" profilinde etkinleştirildi.`,
  };
}

export function unequipFarmerCosmetic(
  state: FarmGameState,
  kindOrId: FarmerCosmeticKind | string,
): EconomyActionResult {
  const farmer = state.farmer || createInitialFarmerState();
  if (kindOrId === 'title' || kindOrId === 'sign') {
    const fallbackId = kindOrId === 'title' ? 'title_new_farmer' : 'sign_classic';
    const nextFarmer: FarmerState =
      kindOrId === 'title'
        ? { ...farmer, equippedTitleId: fallbackId }
        : { ...farmer, equippedSignId: fallbackId };
    return {
      state: { ...state, farmer: nextFarmer },
      ok: true,
      message: 'Varsayılan görünüm seçildi.',
    };
  }

  if (kindOrId === 'badge') {
    return {
      state: { ...state, farmer: { ...farmer, equippedBadgeId: null } },
      ok: true,
      message: 'Rozet kaldırıldı.',
    };
  }

  if (kindOrId === 'decoration') {
    const allUnlockedDecor = farmer.unlockedCosmeticIds.filter((id) => {
      const c = getCosmeticById(id, farmer.level);
      return c?.kind === 'decoration';
    });
    return {
      state: {
        ...state,
        farmer: {
          ...farmer,
          equippedDecorationId: null,
          equippedDecorationIds: [],
          hiddenDecorationIds: allUnlockedDecor,
        },
      },
      ok: true,
      message: 'Çiftlik süsleri sahneden gizlendi.',
    };
  }

  // Specific decoration ID hide
  const hiddenSet = new Set(farmer.hiddenDecorationIds ?? []);
  hiddenSet.add(kindOrId);
  const remaining = getEquippedDecorationIds(farmer).filter((id) => id !== kindOrId);
  const item = getCosmeticById(kindOrId, farmer.level);
  return {
    state: {
      ...state,
      farmer: {
        ...farmer,
        equippedDecorationIds: remaining,
        equippedDecorationId: remaining[0] ?? null,
        hiddenDecorationIds: Array.from(hiddenSet),
      },
    },
    ok: true,
    message: item ? `"${item.name}" çiftlik sahnesinde gizlendi.` : 'Çiftlik süsü gizlendi.',
  };
}
