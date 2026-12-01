import {
  AdArtifactDefinition,
  AdArtifactId,
  AdArtifactSlot,
  AdArtifactViewModel,
  AdCollectionState,
  EconomyActionResult,
  FarmGameState,
} from '../types/game';

export const AD_ARTIFACT_LIST: AdArtifactDefinition[] = [
  {
    id: 'artifact_wooden_village_house',
    slot: 'estate',
    name: 'Ahşap Köy Evi',
    description:
      'Sıcak bal rengi ahşap kaplaması, kiremit sundurması ve çiçekli verandasıyla samimi köy çiftliği evi.',
    requiredAds: 5,
    slotLabel: 'Çiftlik Evi',
    architectureRegion: 'Geleneksel Ahşap',
  },
  {
    id: 'artifact_anatolian_adobe_house',
    slot: 'estate',
    name: 'Anadolu Kerpiç Evi',
    description:
      'Güneş sıvalı kerpiç duvarları, ahşap hatılları, tandır köşesi ve toprak küpleriyle sıcak Anadolu avlusu.',
    requiredAds: 15,
    slotLabel: 'Çiftlik Evi',
    architectureRegion: 'İç Anadolu',
  },
  {
    id: 'artifact_blacksea_highland_house',
    slot: 'estate',
    name: 'Karadeniz Yayla Evi',
    description:
      'Dere taşından alt katı, koyu kestane ahşap balkonu ve yanında yükselen serender ambarıyla yayla evi.',
    requiredAds: 30,
    slotLabel: 'Çiftlik Evi',
    architectureRegion: 'Karadeniz Yaylası',
  },
  {
    id: 'artifact_aegean_stone_house',
    slot: 'estate',
    name: 'Ege Taş Evi',
    description:
      'Açık renkli yontma taş duvarları, mavi ahşap panjurları ve begonvil sarılı çardağıyla ferah Ege evi.',
    requiredAds: 55,
    slotLabel: 'Çiftlik Evi',
    architectureRegion: 'Ege Kıyısı',
  },
  {
    id: 'artifact_bereket_manor',
    slot: 'estate',
    name: 'Bereket Konağı',
    description:
      'Geniş verandalı, kemerli taş avlu kapılı ve kiremit çatılı köklü çiftlik konağı.',
    requiredAds: 85,
    slotLabel: 'Çiftlik Konağı',
    architectureRegion: 'Bereket Vadisi',
  },
  {
    id: 'artifact_vineyard_manor',
    slot: 'estate',
    name: 'Bağ ve Zeytinlik Konağı',
    description:
      'Sarmaşıklı kireçtaşı duvarları, pergole terası ve zeytinlik sırtlarıyla huzurlu taş konak.',
    requiredAds: 120,
    slotLabel: 'Çiftlik Konağı',
    architectureRegion: 'Bağ & Zeytinlik',
  },
  {
    id: 'artifact_cappadocia_stone_house',
    slot: 'estate',
    name: 'Kapadokya Taş Evi',
    description:
      'Bal rengi volkanik tüf taşından kemerli revakları, kuşluk nişleri ve taş terasıyla Kapadokya evi.',
    requiredAds: 160,
    slotLabel: 'Çiftlik Evi',
    architectureRegion: 'Kapadokya',
  },
  {
    id: 'artifact_windmill_farmhouse',
    slot: 'estate',
    name: 'Yel Değirmenli Çiftlik Evi',
    description:
      'Taş ve ahşap değirmenci evinin yanında rüzgarla dönen dev yel değirmeni kanatlarıyla hareketli çiftlik sahnesi.',
    requiredAds: 205,
    slotLabel: 'Değirmen Çiftliği',
    architectureRegion: 'Rüzgarlı Tepe',
  },
  {
    id: 'artifact_golden_wheat_palace',
    slot: 'estate',
    name: 'Altın Başak Sarayı',
    description:
      'Saat kuleli çatısı, cam kış bahçesi ve altın başak tepeleriyle seçkin çiftlik sarayı.',
    requiredAds: 255,
    slotLabel: 'Çiftlik Sarayı',
    architectureRegion: 'Altın Vadi',
  },
  {
    id: 'artifact_grand_farm_manor',
    slot: 'estate',
    name: 'Büyük Çiftlik Konağı',
    description:
      'İki kanatlı simetrik taş mimarisi, bakır kubbeli seyir kulesi ve kemerli girişiyle koleksiyonun zirve konağı.',
    requiredAds: 300,
    slotLabel: 'Büyük Konak',
    architectureRegion: 'Anıt Malikanesi',
  },
];

export const AD_ARTIFACT_MAP: Record<AdArtifactId, AdArtifactDefinition> = AD_ARTIFACT_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<AdArtifactId, AdArtifactDefinition>,
);

export const VALID_AD_ARTIFACT_IDS = new Set<AdArtifactId>(
  AD_ARTIFACT_LIST.map((item) => item.id),
);

export const MAX_AD_ARTIFACT_THRESHOLD = AD_ARTIFACT_LIST[AD_ARTIFACT_LIST.length - 1].requiredAds;

export function createInitialAdCollectionState(): AdCollectionState {
  return {
    unlockedIds: [],
    equippedEstateId: null,
    dismissedSlots: [],
  };
}

export function getAdArtifactById(id: string | null | undefined): AdArtifactDefinition | null {
  if (!id || !VALID_AD_ARTIFACT_IDS.has(id as AdArtifactId)) {
    return null;
  }
  return AD_ARTIFACT_MAP[id as AdArtifactId];
}

export interface ReconcileAdCollectionOptions {
  /**
   * Yeni açılan ilk evi otomatik olarak sahneye yerleştirir (varsayılan: true).
   */
  autoEquipNewlyUnlocked?: boolean;
}

export function reconcileAdCollectionWithTotalWatched(
  rawCollection: Partial<AdCollectionState> | undefined,
  totalWatched: number,
  options: ReconcileAdCollectionOptions = {},
): { collection: AdCollectionState; newlyUnlocked: AdArtifactDefinition[] } {
  const safeTotal = Math.max(0, Math.floor(Number.isFinite(totalWatched) ? totalWatched : 0));
  const autoEquipNewlyUnlocked = options.autoEquipNewlyUnlocked ?? true;

  const prevUnlocked = new Set<AdArtifactId>();
  if (Array.isArray(rawCollection?.unlockedIds)) {
    for (const id of rawCollection.unlockedIds) {
      const def = getAdArtifactById(id);
      if (def && safeTotal >= def.requiredAds) {
        prevUnlocked.add(def.id);
      }
    }
  }

  const nextUnlocked = new Set<AdArtifactId>();
  const newlyUnlocked: AdArtifactDefinition[] = [];

  for (const def of AD_ARTIFACT_LIST) {
    if (safeTotal >= def.requiredAds) {
      nextUnlocked.add(def.id);
      if (!prevUnlocked.has(def.id)) {
        newlyUnlocked.push(def);
      }
    }
  }

  const orderedUnlocked = AD_ARTIFACT_LIST.filter((def) => nextUnlocked.has(def.id)).map(
    (def) => def.id,
  );

  const dismissedSlotSet = new Set<AdArtifactSlot>();
  if (Array.isArray(rawCollection?.dismissedSlots)) {
    for (const slot of rawCollection.dismissedSlots) {
      if (slot === 'estate') {
        dismissedSlotSet.add('estate');
      }
    }
  }

  const estateCandidate = getAdArtifactById(rawCollection?.equippedEstateId);
  let equippedEstateId: AdArtifactId | null =
    estateCandidate && nextUnlocked.has(estateCandidate.id) ? estateCandidate.id : null;

  if (!equippedEstateId && !dismissedSlotSet.has('estate')) {
    if (autoEquipNewlyUnlocked && newlyUnlocked.length > 0) {
      equippedEstateId = newlyUnlocked[newlyUnlocked.length - 1].id;
    }
  }

  return {
    collection: {
      unlockedIds: orderedUnlocked,
      equippedEstateId,
      dismissedSlots: Array.from(dismissedSlotSet),
    },
    newlyUnlocked,
  };
}

export function buildAdCollectionViewModels(
  rawCollection: Partial<AdCollectionState> | undefined,
  totalWatched: number,
): AdArtifactViewModel[] {
  const safeTotal = Math.max(0, Math.floor(Number.isFinite(totalWatched) ? totalWatched : 0));
  const { collection } = reconcileAdCollectionWithTotalWatched(rawCollection, safeTotal, {
    autoEquipNewlyUnlocked: false,
  });
  const unlockedSet = new Set<AdArtifactId>(collection.unlockedIds);

  return AD_ARTIFACT_LIST.map((definition) => {
    const unlocked = unlockedSet.has(definition.id);
    const equipped = unlocked && collection.equippedEstateId === definition.id;
    const progress = Math.min(definition.requiredAds, safeTotal);
    const remaining = Math.max(0, definition.requiredAds - safeTotal);
    const percent = Math.min(
      100,
      Math.round((progress / Math.max(1, definition.requiredAds)) * 100),
    );

    return {
      definition,
      unlocked,
      equipped,
      progress,
      remaining,
      percent,
    };
  });
}

export function getAdCollectionViewModels(state: FarmGameState): AdArtifactViewModel[] {
  const totalWatched = Math.max(0, Math.floor(state.adRewards?.totalWatched ?? 0));
  return buildAdCollectionViewModels(state.adRewards?.collection, totalWatched);
}

export interface NextAdArtifactProgress {
  artifact: AdArtifactDefinition;
  currentAds: number;
  requiredAds: number;
  remainingAds: number;
  percent: number;
}

export function findNextLockedAdArtifact(
  rawCollection: Partial<AdCollectionState> | undefined,
  totalWatched: number,
): NextAdArtifactProgress | null {
  const safeTotal = Math.max(0, Math.floor(Number.isFinite(totalWatched) ? totalWatched : 0));
  const models = buildAdCollectionViewModels(rawCollection, safeTotal);
  const nextLocked = models.find((item) => !item.unlocked);
  if (!nextLocked) {
    return null;
  }

  return {
    artifact: nextLocked.definition,
    currentAds: safeTotal,
    requiredAds: nextLocked.definition.requiredAds,
    remainingAds: nextLocked.remaining,
    percent: nextLocked.percent,
  };
}

export function getNextLockedAdArtifact(state: FarmGameState): NextAdArtifactProgress | null {
  const totalWatched = Math.max(0, Math.floor(state.adRewards?.totalWatched ?? 0));
  return findNextLockedAdArtifact(state.adRewards?.collection, totalWatched);
}

export function equipInAdCollection(
  rawCollection: Partial<AdCollectionState> | undefined,
  totalWatched: number,
  artifactId: AdArtifactId,
): { ok: boolean; collection: AdCollectionState; message: string } {
  const safeTotal = Math.max(0, Math.floor(Number.isFinite(totalWatched) ? totalWatched : 0));
  const { collection } = reconcileAdCollectionWithTotalWatched(rawCollection, safeTotal, {
    autoEquipNewlyUnlocked: false,
  });
  const def = getAdArtifactById(artifactId);
  if (!def) {
    return { ok: false, collection, message: 'Çiftlik evi bulunamadı.' };
  }

  if (!collection.unlockedIds.includes(def.id)) {
    return {
      ok: false,
      collection,
      message: `${def.name} henüz açılmadı (${safeTotal}/${def.requiredAds} reklam).`,
    };
  }

  const nextCollection: AdCollectionState = {
    unlockedIds: collection.unlockedIds,
    equippedEstateId: def.id,
    dismissedSlots: [],
  };

  return {
    ok: true,
    collection: nextCollection,
    message: `${def.name} çiftlik sahnesinde etkinleştirildi.`,
  };
}

export function unequipInAdCollection(
  rawCollection: Partial<AdCollectionState> | undefined,
  totalWatched: number,
  _target: AdArtifactSlot | AdArtifactId = 'estate',
): { ok: boolean; collection: AdCollectionState; message: string } {
  const safeTotal = Math.max(0, Math.floor(Number.isFinite(totalWatched) ? totalWatched : 0));
  const { collection } = reconcileAdCollectionWithTotalWatched(rawCollection, safeTotal, {
    autoEquipNewlyUnlocked: false,
  });

  const nextCollection: AdCollectionState = {
    unlockedIds: collection.unlockedIds,
    equippedEstateId: null,
    dismissedSlots: ['estate'],
  };

  return {
    ok: true,
    collection: nextCollection,
    message: 'Klasik Çiftlik görünümüne dönüldü.',
  };
}

export function equipAdArtifact(
  state: FarmGameState,
  artifactId: AdArtifactId,
): EconomyActionResult {
  const totalWatched = Math.max(0, Math.floor(state.adRewards?.totalWatched ?? 0));
  const res = equipInAdCollection(state.adRewards?.collection, totalWatched, artifactId);
  if (!res.ok) {
    return { state, ok: false, message: res.message };
  }

  return {
    state: {
      ...state,
      adRewards: {
        dateKey: state.adRewards?.dateKey ?? '',
        watchedToday: state.adRewards?.watchedToday ?? 0,
        lastWatchedAt: state.adRewards?.lastWatchedAt ?? null,
        totalWatched,
        totalGoldEarned: state.adRewards?.totalGoldEarned ?? 0,
        claimedCallbackIds: state.adRewards?.claimedCallbackIds ?? [],
        collection: res.collection,
      },
    },
    ok: true,
    message: res.message,
  };
}

export function unequipAdArtifact(
  state: FarmGameState,
  target: AdArtifactSlot | AdArtifactId = 'estate',
): EconomyActionResult {
  const totalWatched = Math.max(0, Math.floor(state.adRewards?.totalWatched ?? 0));
  const res = unequipInAdCollection(state.adRewards?.collection, totalWatched, target);

  return {
    state: {
      ...state,
      adRewards: {
        dateKey: state.adRewards?.dateKey ?? '',
        watchedToday: state.adRewards?.watchedToday ?? 0,
        lastWatchedAt: state.adRewards?.lastWatchedAt ?? null,
        totalWatched,
        totalGoldEarned: state.adRewards?.totalGoldEarned ?? 0,
        claimedCallbackIds: state.adRewards?.claimedCallbackIds ?? [],
        collection: res.collection,
      },
    },
    ok: true,
    message: res.message,
  };
}
