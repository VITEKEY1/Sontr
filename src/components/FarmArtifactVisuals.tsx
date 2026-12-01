import React from 'react';
import { FARM_ASSETS } from '../economy/config';
import { AdArtifactId, ThemeMode } from '../types/game';
import { GameImage } from './GameImage';
import { WindmillEstatePanorama } from './WindmillEstatePanorama';

export function getEstateHeroImageSrc(artifactId: AdArtifactId): string | null {
  switch (artifactId) {
    case 'artifact_wooden_village_house':
      return FARM_ASSETS.woodenVillageHousePanorama;
    case 'artifact_anatolian_adobe_house':
      return FARM_ASSETS.anatolianAdobeHousePanorama;
    case 'artifact_blacksea_highland_house':
      return FARM_ASSETS.blackseaHighlandHousePanorama;
    case 'artifact_aegean_stone_house':
      return FARM_ASSETS.aegeanStoneHousePanorama;
    case 'artifact_bereket_manor':
      return FARM_ASSETS.bereketManorPanorama;
    case 'artifact_vineyard_manor':
      return FARM_ASSETS.vineyardManorPanorama;
    case 'artifact_cappadocia_stone_house':
      return FARM_ASSETS.cappadociaStoneHousePanorama;
    case 'artifact_windmill_farmhouse':
      return null;
    case 'artifact_golden_wheat_palace':
      return FARM_ASSETS.goldenWheatPalacePanorama;
    case 'artifact_grand_farm_manor':
      return FARM_ASSETS.grandFarmManorPanorama;
  }
}

/**
 * Çiftlik Evleri / Konakları koleksiyon kartları ve vitrinler için 16:9 görsel önizleme bileşeni.
 */
export const AdArtifactThumbnail: React.FC<{
  artifactId: AdArtifactId;
  themeMode?: ThemeMode;
  className?: string;
  alt?: string;
}> = ({ artifactId, themeMode = 'day', className = 'w-20 h-14', alt }) => {
  if (artifactId === 'artifact_windmill_farmhouse') {
    return (
      <div
        data-house-preview={artifactId}
        className={`rounded-xl border border-[#D7E0CB] bg-[#E8F4F8] overflow-hidden shrink-0 ${className}`}
      >
        <WindmillEstatePanorama themeMode={themeMode} className="w-full h-full object-cover" />
      </div>
    );
  }

  const src = getEstateHeroImageSrc(artifactId) ?? FARM_ASSETS.heroPanorama;

  return (
    <div
      data-house-preview={artifactId}
      className={`rounded-xl border border-[#D7E0CB] bg-[#EAE6D8] overflow-hidden shrink-0 ${className}`}
    >
      <GameImage
        src={src}
        alt={alt ?? 'Çiftlik evi önizlemesi'}
        className="w-full h-full"
        imgClassName="object-cover scale-[1.03]"
        fallbackLabel={alt ?? 'Çiftlik Evi'}
      />
    </div>
  );
};
