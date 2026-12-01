import {
  AdArtifactId,
  AdCollectionState,
  FarmEstateThemeId,
  FarmGameState,
  FarmSceneLayoutState,
  PlaceableSceneItemId,
  ScenePosition,
  SceneZoneId,
} from '../types/game';
import { VALID_AD_ARTIFACT_IDS } from './adCollection';
import { getEquippedDecorationIds } from './farmerProfile';

export const UNIFIED_STAGE_VIEWBOX = {
  width: 1600,
  height: 900,
  panoramaHeightPct: 100, // Full 16:9 unified panorama stage
} as const;

export interface FixedSceneSlot {
  x: number;
  y: number;
  scale: number;
  zoneId: SceneZoneId;
}

export interface YardAnimalAnchor {
  x: number;
  y: number;
  scale: number;
  facing: 'left' | 'right';
}

export interface SceneWindowLight {
  top: string;
  left: string;
  widthClass?: string;
  delay?: string;
}

export interface ThemeSceneLayoutProfile {
  estateId: FarmEstateThemeId;
  label: string;
  mobileScrollFocusRatio: number;
  chimney: { topPct: number; leftPct: number } | null;
  windowLights: ReadonlyArray<SceneWindowLight>;
  slots: Record<PlaceableSceneItemId, FixedSceneSlot>;
  animalAnchors: ReadonlyArray<YardAnimalAnchor>;
}

export interface PlaceableSceneItemMeta {
  id: PlaceableSceneItemId;
  name: string;
  source: 'cosmetic';
  defaultZone: SceneZoneId;
  defaultPos: ScenePosition;
  footprint: {
    rx: number;
    ry: number;
  };
  baseSize: 'prop';
  widthPct: number;
}

export interface PlacedSceneItem {
  itemId: PlaceableSceneItemId;
  meta: PlaceableSceneItemMeta;
  position: ScenePosition;
  zoneId: SceneZoneId;
  zIndex: number;
  scale: number;
  widthPct: number;
}

export const PLACEABLE_SCENE_ITEMS: Record<PlaceableSceneItemId, PlaceableSceneItemMeta> = {
  decor_flowers: {
    id: 'decor_flowers',
    name: 'Çiçekli Çit Süsü',
    source: 'cosmetic',
    defaultZone: 'courtyard',
    defaultPos: { x: 21, y: 91 },
    footprint: { rx: 4.2, ry: 3.6 },
    baseSize: 'prop',
    widthPct: 5.8,
  },
  decor_windmill: {
    id: 'decor_windmill',
    name: 'Rüzgar Gülü',
    source: 'cosmetic',
    defaultZone: 'garden_meadow',
    defaultPos: { x: 84, y: 65 },
    footprint: { rx: 4.0, ry: 3.6 },
    baseSize: 'prop',
    widthPct: 5.5,
  },
  decor_lantern: {
    id: 'decor_lantern',
    name: 'Taş Fener Süsü',
    source: 'cosmetic',
    defaultZone: 'road_yard',
    defaultPos: { x: 55, y: 61 },
    footprint: { rx: 3.8, ry: 3.6 },
    baseSize: 'prop',
    widthPct: 5.2,
  },
};

export const PLACEABLE_SCENE_ITEM_IDS = Object.keys(
  PLACEABLE_SCENE_ITEMS,
) as PlaceableSceneItemId[];

export const VALID_PLACEABLE_SCENE_ITEM_SET = new Set<PlaceableSceneItemId>(
  PLACEABLE_SCENE_ITEM_IDS,
);

const STANDARD_COURTYARD_ANCHORS: ReadonlyArray<YardAnimalAnchor> = [
  { x: 34, y: 69, scale: 0.91, facing: 'right' },
  { x: 50, y: 70, scale: 0.92, facing: 'left' },
  { x: 67, y: 71, scale: 0.91, facing: 'left' },
  { x: 25, y: 76, scale: 0.93, facing: 'right' },
  { x: 42, y: 77, scale: 0.94, facing: 'right' },
  { x: 58, y: 77, scale: 0.94, facing: 'left' },
  { x: 75, y: 78, scale: 0.93, facing: 'left' },
  { x: 34, y: 84, scale: 0.95, facing: 'right' },
  { x: 50, y: 85, scale: 0.96, facing: 'left' },
  { x: 66, y: 84, scale: 0.95, facing: 'left' },
  { x: 41, y: 91, scale: 0.96, facing: 'right' },
  { x: 60, y: 91, scale: 0.96, facing: 'left' },
];

export const THEME_SCENE_PROFILES: Record<FarmEstateThemeId, ThemeSceneLayoutProfile> = {
  classic: {
    estateId: 'classic',
    label: 'Klasik Çiftlik',
    mobileScrollFocusRatio: 0.16,
    chimney: { topPct: 17, leftPct: 24.8 },
    windowLights: [
      { top: '31.5%', left: '34.2%', delay: '260ms' },
      { top: '41.5%', left: '25.5%', delay: '360ms' },
      { top: '43.5%', left: '35.2%', widthClass: 'w-4.5 h-5 rounded-sm', delay: '440ms' },
      { top: '47%', left: '65.5%', widthClass: 'w-2 h-2 rounded-full', delay: '520ms' },
    ],
    slots: {
      decor_lantern: { x: 55, y: 61, scale: 0.86, zoneId: 'road_yard' },
      decor_windmill: { x: 67, y: 63, scale: 0.86, zoneId: 'garden_meadow' },
      decor_flowers: { x: 23, y: 94, scale: 0.96, zoneId: 'courtyard' },
    },
    animalAnchors: [
      { x: 42, y: 67, scale: 0.92, facing: 'right' },
      { x: 59, y: 70, scale: 0.93, facing: 'left' },
      { x: 74, y: 68, scale: 0.9, facing: 'left' },
      { x: 47, y: 77, scale: 0.94, facing: 'right' },
      { x: 54, y: 75, scale: 0.94, facing: 'left' },
      { x: 64, y: 76, scale: 0.94, facing: 'left' },
      { x: 46, y: 85, scale: 0.96, facing: 'right' },
      { x: 56, y: 84, scale: 0.96, facing: 'left' },
      { x: 64, y: 86, scale: 0.94, facing: 'left' },
      { x: 51, y: 92, scale: 0.96, facing: 'left' },
      { x: 31, y: 91, scale: 0.94, facing: 'right' },
      { x: 50, y: 67, scale: 0.9, facing: 'left' },
    ],
  },

  artifact_wooden_village_house: {
    estateId: 'artifact_wooden_village_house',
    label: 'Ahşap Köy Evi',
    mobileScrollFocusRatio: 0.5,
    chimney: { topPct: 18, leftPct: 42.3 },
    windowLights: [
      { top: '44%', left: '33.5%', delay: '220ms' },
      { top: '44%', left: '38.2%', delay: '320ms' },
      { top: '34%', left: '53.2%', delay: '400ms' },
      { top: '46%', left: '51.5%', widthClass: 'w-6 h-4 rounded-sm', delay: '480ms' },
    ],
    slots: {
      decor_lantern: { x: 63, y: 66, scale: 0.86, zoneId: 'road_yard' },
      decor_windmill: { x: 85, y: 64, scale: 0.86, zoneId: 'garden_meadow' },
      decor_flowers: { x: 20, y: 91, scale: 0.94, zoneId: 'courtyard' },
    },
    animalAnchors: STANDARD_COURTYARD_ANCHORS,
  },

  artifact_anatolian_adobe_house: {
    estateId: 'artifact_anatolian_adobe_house',
    label: 'Anadolu Kerpiç Evi',
    mobileScrollFocusRatio: 0.5,
    chimney: { topPct: 13.5, leftPct: 56.8 },
    windowLights: [
      { top: '42%', left: '31.8%', delay: '220ms' },
      { top: '42%', left: '36.2%', delay: '320ms' },
      { top: '45%', left: '47.5%', widthClass: 'w-5 h-5 rounded-sm', delay: '400ms' },
      { top: '50%', left: '61.5%', widthClass: 'w-4 h-3 rounded-full', delay: '500ms' },
    ],
    slots: {
      decor_lantern: { x: 52, y: 63, scale: 0.86, zoneId: 'road_yard' },
      decor_windmill: { x: 84, y: 64, scale: 0.86, zoneId: 'garden_meadow' },
      decor_flowers: { x: 20, y: 91, scale: 0.94, zoneId: 'courtyard' },
    },
    animalAnchors: STANDARD_COURTYARD_ANCHORS,
  },

  artifact_blacksea_highland_house: {
    estateId: 'artifact_blacksea_highland_house',
    label: 'Karadeniz Yayla Evi',
    mobileScrollFocusRatio: 0.5,
    chimney: { topPct: 22.5, leftPct: 54.0 },
    windowLights: [
      { top: '38%', left: '37.8%', delay: '220ms' },
      { top: '38%', left: '47.6%', delay: '310ms' },
      { top: '53%', left: '37.8%', delay: '390ms' },
      { top: '53%', left: '46.0%', delay: '470ms' },
      { top: '52%', left: '54.2%', delay: '540ms' },
    ],
    slots: {
      decor_lantern: { x: 35, y: 69, scale: 0.86, zoneId: 'road_yard' },
      decor_windmill: { x: 86, y: 78, scale: 0.86, zoneId: 'garden_meadow' },
      decor_flowers: { x: 20, y: 91, scale: 0.94, zoneId: 'courtyard' },
    },
    animalAnchors: [
      { x: 44, y: 72, scale: 0.92, facing: 'right' },
      { x: 54, y: 72, scale: 0.92, facing: 'left' },
      { x: 25, y: 77, scale: 0.93, facing: 'right' },
      { x: 37, y: 79, scale: 0.94, facing: 'right' },
      { x: 48, y: 79, scale: 0.94, facing: 'left' },
      { x: 60, y: 79, scale: 0.94, facing: 'left' },
      { x: 74, y: 80, scale: 0.93, facing: 'left' },
      { x: 32, y: 86, scale: 0.95, facing: 'right' },
      { x: 45, y: 86, scale: 0.96, facing: 'left' },
      { x: 58, y: 86, scale: 0.95, facing: 'left' },
      { x: 70, y: 88, scale: 0.95, facing: 'left' },
      { x: 51, y: 92, scale: 0.96, facing: 'right' },
    ],
  },

  artifact_aegean_stone_house: {
    estateId: 'artifact_aegean_stone_house',
    label: 'Ege Taş Evi',
    mobileScrollFocusRatio: 0.5,
    chimney: { topPct: 20.5, leftPct: 56.8 },
    windowLights: [
      { top: '34%', left: '49.2%', delay: '220ms' },
      { top: '34%', left: '55.2%', delay: '320ms' },
      { top: '44%', left: '42.0%', delay: '400ms' },
      { top: '46%', left: '54.5%', widthClass: 'w-6 h-4 rounded-sm', delay: '490ms' },
    ],
    slots: {
      decor_lantern: { x: 42, y: 64, scale: 0.86, zoneId: 'road_yard' },
      decor_windmill: { x: 84, y: 65, scale: 0.86, zoneId: 'garden_meadow' },
      decor_flowers: { x: 20, y: 91, scale: 0.94, zoneId: 'courtyard' },
    },
    animalAnchors: STANDARD_COURTYARD_ANCHORS,
  },

  artifact_bereket_manor: {
    estateId: 'artifact_bereket_manor',
    label: 'Bereket Konağı',
    mobileScrollFocusRatio: 0.5,
    chimney: { topPct: 22, leftPct: 58.5 },
    windowLights: [
      { top: '34.5%', left: '57.5%', delay: '240ms' },
      { top: '34.5%', left: '63.5%', delay: '320ms' },
      { top: '35%', left: '69.5%', delay: '400ms' },
      { top: '45%', left: '60%', widthClass: 'w-6 h-4 rounded-sm', delay: '480ms' },
      { top: '55.5%', left: '52.2%', widthClass: 'w-2 h-2.5 rounded-full', delay: '540ms' },
    ],
    slots: {
      decor_lantern: { x: 56, y: 63, scale: 0.86, zoneId: 'road_yard' },
      decor_windmill: { x: 80, y: 64, scale: 0.84, zoneId: 'garden_meadow' },
      decor_flowers: { x: 20, y: 94, scale: 0.94, zoneId: 'courtyard' },
    },
    animalAnchors: [
      { x: 49, y: 68, scale: 0.91, facing: 'left' },
      { x: 58, y: 71, scale: 0.91, facing: 'left' },
      { x: 71, y: 73, scale: 0.91, facing: 'left' },
      { x: 82, y: 73, scale: 0.91, facing: 'left' },
      { x: 51, y: 76, scale: 0.93, facing: 'left' },
      { x: 62, y: 76, scale: 0.92, facing: 'left' },
      { x: 75, y: 82, scale: 0.92, facing: 'left' },
      { x: 84, y: 83, scale: 0.92, facing: 'left' },
      { x: 45, y: 84, scale: 0.95, facing: 'right' },
      { x: 57, y: 82, scale: 0.95, facing: 'left' },
      { x: 37, y: 90, scale: 0.94, facing: 'right' },
      { x: 53, y: 92, scale: 0.95, facing: 'left' },
    ],
  },

  artifact_vineyard_manor: {
    estateId: 'artifact_vineyard_manor',
    label: 'Bağ ve Zeytinlik Konağı',
    mobileScrollFocusRatio: 0.5,
    chimney: { topPct: 17, leftPct: 25.5 },
    windowLights: [
      { top: '29.5%', left: '33.5%', delay: '220ms' },
      { top: '29.5%', left: '39.5%', delay: '310ms' },
      { top: '29.8%', left: '45.0%', delay: '390ms' },
      { top: '29.0%', left: '52.5%', delay: '470ms' },
      { top: '40%', left: '37%', widthClass: 'w-7 h-4 rounded-sm', delay: '520ms' },
    ],
    slots: {
      decor_lantern: { x: 37, y: 61, scale: 0.86, zoneId: 'road_yard' },
      decor_windmill: { x: 76, y: 68, scale: 0.88, zoneId: 'garden_meadow' },
      decor_flowers: { x: 38, y: 94, scale: 0.94, zoneId: 'road_yard' },
    },
    animalAnchors: [
      { x: 49, y: 67, scale: 0.91, facing: 'right' },
      { x: 29, y: 67, scale: 0.91, facing: 'right' },
      { x: 69, y: 70, scale: 0.91, facing: 'left' },
      { x: 36, y: 74, scale: 0.94, facing: 'right' },
      { x: 44, y: 76, scale: 0.94, facing: 'left' },
      { x: 53, y: 79, scale: 0.94, facing: 'left' },
      { x: 65, y: 77, scale: 0.94, facing: 'left' },
      { x: 24, y: 81, scale: 0.94, facing: 'right' },
      { x: 40, y: 84, scale: 0.96, facing: 'right' },
      { x: 49, y: 87, scale: 0.96, facing: 'left' },
      { x: 61, y: 84, scale: 0.95, facing: 'left' },
      { x: 75, y: 79, scale: 0.93, facing: 'left' },
    ],
  },

  artifact_cappadocia_stone_house: {
    estateId: 'artifact_cappadocia_stone_house',
    label: 'Kapadokya Taş Evi',
    mobileScrollFocusRatio: 0.5,
    chimney: null,
    windowLights: [
      { top: '38%', left: '59.2%', delay: '220ms' },
      { top: '38%', left: '63.8%', delay: '320ms' },
      { top: '50%', left: '59.2%', delay: '400ms' },
      { top: '50%', left: '63.8%', delay: '480ms' },
      { top: '51%', left: '50.2%', widthClass: 'w-6 h-4 rounded-sm', delay: '550ms' },
    ],
    slots: {
      decor_lantern: { x: 42, y: 67, scale: 0.86, zoneId: 'road_yard' },
      decor_windmill: { x: 85, y: 67, scale: 0.86, zoneId: 'garden_meadow' },
      decor_flowers: { x: 20, y: 91, scale: 0.94, zoneId: 'courtyard' },
    },
    animalAnchors: [
      { x: 33, y: 70, scale: 0.91, facing: 'right' },
      { x: 52, y: 71, scale: 0.92, facing: 'left' },
      { x: 69, y: 72, scale: 0.91, facing: 'left' },
      { x: 25, y: 77, scale: 0.93, facing: 'right' },
      { x: 42, y: 77, scale: 0.94, facing: 'right' },
      { x: 58, y: 78, scale: 0.94, facing: 'left' },
      { x: 75, y: 78, scale: 0.93, facing: 'left' },
      { x: 34, y: 84, scale: 0.95, facing: 'right' },
      { x: 50, y: 85, scale: 0.96, facing: 'left' },
      { x: 66, y: 84, scale: 0.95, facing: 'left' },
      { x: 41, y: 91, scale: 0.96, facing: 'right' },
      { x: 60, y: 91, scale: 0.96, facing: 'left' },
    ],
  },

  artifact_windmill_farmhouse: {
    estateId: 'artifact_windmill_farmhouse',
    label: 'Yel Değirmenli Çiftlik Evi',
    mobileScrollFocusRatio: 0.5,
    chimney: { topPct: 22.5, leftPct: 33.4 },
    windowLights: [
      { top: '41%', left: '29.2%', delay: '220ms' },
      { top: '41%', left: '35.8%', delay: '320ms' },
      { top: '42%', left: '42.4%', widthClass: 'w-4 h-4 rounded-sm', delay: '400ms' },
      { top: '39%', left: '66.4%', delay: '490ms' },
    ],
    slots: {
      decor_lantern: { x: 48, y: 62, scale: 0.86, zoneId: 'road_yard' },
      decor_windmill: { x: 84, y: 64, scale: 0.86, zoneId: 'garden_meadow' },
      decor_flowers: { x: 20, y: 91, scale: 0.94, zoneId: 'courtyard' },
    },
    animalAnchors: STANDARD_COURTYARD_ANCHORS,
  },

  artifact_golden_wheat_palace: {
    estateId: 'artifact_golden_wheat_palace',
    label: 'Altın Başak Sarayı',
    mobileScrollFocusRatio: 0.5,
    chimney: { topPct: 18.5, leftPct: 72.8 },
    windowLights: [
      { top: '39.5%', left: '26.5%', widthClass: 'w-12 h-6 rounded-sm', delay: '220ms' },
      { top: '23.5%', left: '50.4%', widthClass: 'w-2.5 h-2.5 rounded-full', delay: '320ms' },
      { top: '42%', left: '50.2%', widthClass: 'w-3 h-4 rounded-[2px]', delay: '400ms' },
      { top: '31.5%', left: '57%', delay: '470ms' },
      { top: '31.5%', left: '63%', delay: '540ms' },
      { top: '43%', left: '62%', widthClass: 'w-8 h-4 rounded-sm', delay: '600ms' },
    ],
    slots: {
      decor_lantern: { x: 43, y: 62, scale: 0.86, zoneId: 'road_yard' },
      decor_windmill: { x: 30, y: 68, scale: 0.88, zoneId: 'courtyard' },
      decor_flowers: { x: 41, y: 94, scale: 0.94, zoneId: 'road_yard' },
    },
    animalAnchors: [
      { x: 52, y: 67, scale: 0.91, facing: 'left' },
      { x: 38, y: 70, scale: 0.92, facing: 'right' },
      { x: 70, y: 70, scale: 0.91, facing: 'left' },
      { x: 45, y: 76, scale: 0.94, facing: 'right' },
      { x: 54, y: 76, scale: 0.94, facing: 'left' },
      { x: 23, y: 79, scale: 0.94, facing: 'right' },
      { x: 80, y: 78, scale: 0.93, facing: 'left' },
      { x: 41, y: 84, scale: 0.96, facing: 'right' },
      { x: 49, y: 82, scale: 0.96, facing: 'left' },
      { x: 64, y: 83, scale: 0.96, facing: 'left' },
      { x: 52, y: 93, scale: 0.96, facing: 'right' },
      { x: 32, y: 89, scale: 0.95, facing: 'right' },
    ],
  },

  artifact_grand_farm_manor: {
    estateId: 'artifact_grand_farm_manor',
    label: 'Büyük Çiftlik Konağı',
    mobileScrollFocusRatio: 0.5,
    chimney: { topPct: 21, leftPct: 39.2 },
    windowLights: [
      { top: '21.5%', left: '49.8%', widthClass: 'w-3 h-3 rounded-full', delay: '220ms' },
      { top: '47%', left: '50.0%', widthClass: 'w-7 h-4 rounded-sm', delay: '310ms' },
      { top: '43%', left: '29.2%', delay: '390ms' },
      { top: '43%', left: '32.2%', delay: '450ms' },
      { top: '43%', left: '68.5%', delay: '510ms' },
      { top: '43%', left: '71.5%', delay: '570ms' },
    ],
    slots: {
      decor_lantern: { x: 44, y: 63, scale: 0.86, zoneId: 'road_yard' },
      decor_windmill: { x: 85, y: 64, scale: 0.86, zoneId: 'garden_meadow' },
      decor_flowers: { x: 20, y: 91, scale: 0.94, zoneId: 'courtyard' },
    },
    animalAnchors: STANDARD_COURTYARD_ANCHORS,
  },
};

export function isPlaceableSceneItemId(id: string | null | undefined): id is PlaceableSceneItemId {
  return typeof id === 'string' && VALID_PLACEABLE_SCENE_ITEM_SET.has(id as PlaceableSceneItemId);
}

export function resolveFarmEstateThemeId(
  estateArtifactId: string | null | undefined,
): FarmEstateThemeId {
  if (estateArtifactId && VALID_AD_ARTIFACT_IDS.has(estateArtifactId as AdArtifactId)) {
    return estateArtifactId as AdArtifactId;
  }
  return 'classic';
}

export function getThemeSceneProfile(
  estateArtifactId: string | null | undefined,
): ThemeSceneLayoutProfile {
  return THEME_SCENE_PROFILES[resolveFarmEstateThemeId(estateArtifactId)];
}

export function getFixedSlotForItem(
  estateArtifactId: string | null | undefined,
  itemId: PlaceableSceneItemId,
): FixedSceneSlot {
  const profile = getThemeSceneProfile(estateArtifactId);
  return profile.slots[itemId];
}

export function isInsideThemePasture(
  estateArtifactId: string | null | undefined,
  pos: ScenePosition,
): boolean {
  if (pos.y < 66 || pos.y > 93) {
    return false;
  }
  const themeId = resolveFarmEstateThemeId(estateArtifactId);
  switch (themeId) {
    case 'classic': {
      const rightFenceMaxY = 93 - Math.max(0, pos.x - 69) * 1.15;
      return pos.x >= 28 && pos.x <= 82 && pos.y <= rightFenceMaxY;
    }
    case 'artifact_bereket_manor': {
      const inEastPasture = pos.x >= 65 && pos.x <= 86 && pos.y >= 70 && pos.y <= 85;
      const inWestMeadow = pos.x >= 26 && pos.x <= 48 && pos.y >= 84 && pos.y <= 92;
      const inCenterLawn = pos.x >= 44 && pos.x <= 64 && pos.y >= 66 && pos.y <= 92;
      return inEastPasture || inWestMeadow || inCenterLawn;
    }
    case 'artifact_vineyard_manor': {
      if (pos.x < 21 || pos.x > 82 || pos.y < 66 || pos.y > 90) return false;
      if (pos.x < 26 && pos.y > 83) return false;
      if (pos.x > 76 && pos.y > 81) return false;
      return true;
    }
    case 'artifact_golden_wheat_palace': {
      if (pos.x < 20 || pos.x > 82 || pos.y < 66 || pos.y > 93) return false;
      if (pos.x < 22 && pos.y > 82) return false;
      if (pos.x > 81 && pos.y > 88) return false;
      return true;
    }
    case 'artifact_blacksea_highland_house': {
      if (pos.x < 18 || pos.x > 80 || pos.y < 69 || pos.y > 93) return false;
      if (pos.x > 64 && pos.y < 77) return false;
      return true;
    }
    case 'artifact_cappadocia_stone_house': {
      return pos.x >= 18 && pos.x <= 82 && pos.y >= 70 && pos.y <= 93;
    }
    case 'artifact_wooden_village_house':
    case 'artifact_anatolian_adobe_house':
    case 'artifact_aegean_stone_house':
    case 'artifact_windmill_farmhouse':
    case 'artifact_grand_farm_manor':
    default: {
      return pos.x >= 18 && pos.x <= 82 && pos.y >= 68 && pos.y <= 93;
    }
  }
}

export function checkSlotsOverlap(
  a: { itemId: PlaceableSceneItemId; position: ScenePosition },
  b: { itemId: PlaceableSceneItemId; position: ScenePosition },
): boolean {
  if (a.itemId === b.itemId) {
    return false;
  }
  const metaA = PLACEABLE_SCENE_ITEMS[a.itemId];
  const metaB = PLACEABLE_SCENE_ITEMS[b.itemId];
  if (!metaA || !metaB) {
    return false;
  }
  const rx = metaA.footprint.rx + metaB.footprint.rx;
  const ry = metaA.footprint.ry + metaB.footprint.ry;
  const dx = a.position.x - b.position.x;
  const dy = a.position.y - b.position.y;
  return (dx * dx) / (rx * rx) + (dy * dy) / (ry * ry) < 1;
}

export function sanitizeSceneLayout(_raw: unknown): FarmSceneLayoutState {
  // Sabit tema yerleşimine geçildiği için eski serbest koordinatlar artık sahneye uygulanmaz.
  return { positions: {} };
}

export function getActivePlaceableItemIds(
  state: FarmGameState,
): PlaceableSceneItemId[] {
  const cosmeticIds = getEquippedDecorationIds(state.farmer);
  const active: PlaceableSceneItemId[] = [];
  const seen = new Set<PlaceableSceneItemId>();

  for (const id of cosmeticIds) {
    if (isPlaceableSceneItemId(id) && !seen.has(id)) {
      seen.add(id);
      active.push(id);
    }
  }
  return active;
}

export function getPlacedSceneItems(
  state: FarmGameState,
  collectionOverride?: Partial<AdCollectionState> | null,
): PlacedSceneItem[] {
  const effectiveCollection = collectionOverride ?? state.adRewards?.collection;
  const activeIds = getActivePlaceableItemIds(state);
  const profile = getThemeSceneProfile(effectiveCollection?.equippedEstateId);

  return activeIds
    .map((itemId) => {
      const meta = PLACEABLE_SCENE_ITEMS[itemId];
      const slot = profile.slots[itemId];
      return {
        itemId,
        meta,
        position: { x: slot.x, y: slot.y },
        zoneId: slot.zoneId,
        zIndex: 20 + Math.round(slot.y),
        scale: slot.scale,
        widthPct: meta.widthPct,
      };
    })
    .sort((a, b) => a.position.y - b.position.y);
}

export function getUnlockedPlaceableItemIds(
  state: FarmGameState,
): PlaceableSceneItemId[] {
  const unlockedCosmetics = new Set(state.farmer?.unlockedCosmeticIds ?? []);
  return PLACEABLE_SCENE_ITEM_IDS.filter((itemId) => unlockedCosmetics.has(itemId));
}
