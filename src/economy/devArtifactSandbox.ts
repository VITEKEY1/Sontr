import {
  AdArtifactId,
  AdArtifactSlot,
  AdCollectionState,
  FarmGameState,
} from '../types/game';
import {
  equipInAdCollection,
  reconcileAdCollectionWithTotalWatched,
  unequipInAdCollection,
} from './adCollection';

export const DEV_ARTIFACT_TEST_THRESHOLDS = [
  0, 5, 15, 30, 55, 85, 120, 160, 205, 255, 300,
] as const;

export interface DevArtifactSandboxState {
  active: boolean;
  simulatedTotalWatched: number;
  collection: AdCollectionState;
}

/**
 * Yalnızca RAM üzerinde çalışan geçici test sandbox durumu oluşturur.
 * Gerçek GameState veya localStorage kayıtlarına kesinlikle yazılmaz.
 */
export function createDevArtifactSandboxState(
  sourceState: FarmGameState,
  initialAdsCount?: number,
): DevArtifactSandboxState {
  const baseCount = Math.max(0, Math.floor(sourceState.adRewards?.totalWatched ?? 0));
  const simulatedTotalWatched =
    typeof initialAdsCount === 'number' && Number.isFinite(initialAdsCount)
      ? Math.max(0, Math.floor(initialAdsCount))
      : baseCount;

  const { collection } = reconcileAdCollectionWithTotalWatched(
    sourceState.adRewards?.collection,
    simulatedTotalWatched,
    { autoEquipNewlyUnlocked: false },
  );

  return {
    active: true,
    simulatedTotalWatched,
    collection,
  };
}

export function setDevSandboxAdsCount(
  sandbox: DevArtifactSandboxState,
  adsCount: number,
): DevArtifactSandboxState {
  const safeCount = Math.max(0, Math.floor(Number.isFinite(adsCount) ? adsCount : 0));
  const { collection } = reconcileAdCollectionWithTotalWatched(
    sandbox.collection,
    safeCount,
    { autoEquipNewlyUnlocked: false },
  );

  return {
    ...sandbox,
    simulatedTotalWatched: safeCount,
    collection,
  };
}

export function equipInDevArtifactSandbox(
  sandbox: DevArtifactSandboxState,
  artifactId: AdArtifactId,
): { sandbox: DevArtifactSandboxState; ok: boolean; message: string } {
  const res = equipInAdCollection(
    sandbox.collection,
    sandbox.simulatedTotalWatched,
    artifactId,
  );
  if (!res.ok) {
    return { sandbox, ok: false, message: res.message };
  }
  return {
    sandbox: {
      ...sandbox,
      collection: res.collection,
    },
    ok: true,
    message: res.message,
  };
}

export function unequipInDevArtifactSandbox(
  sandbox: DevArtifactSandboxState,
  target: AdArtifactSlot | AdArtifactId = 'estate',
): { sandbox: DevArtifactSandboxState; ok: boolean; message: string } {
  const res = unequipInAdCollection(
    sandbox.collection,
    sandbox.simulatedTotalWatched,
    target,
  );
  return {
    sandbox: {
      ...sandbox,
      collection: res.collection,
    },
    ok: true,
    message: res.message,
  };
}
