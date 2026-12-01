import React from 'react';
import {
  ArrowUpCircle,
  CheckCircle2,
  HeartHandshake,
  MapPin,
  Package,
  Warehouse,
  Wheat,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { FARM_EXPANSION_TIERS, GAME_BRAND, UPGRADE_LIST } from '../economy/config';
import {
  getEffectiveMaxUpgradeLevel,
  getFarmExpansionTier,
  getUpgradeCapacity,
  getUpgradeNextCost,
} from '../economy/engine';
import { HousingType, UpgradeId } from '../types/game';
import { GameImage } from './GameImage';
import { StorageSubNav } from './StorageSubNav';
import { CoinMedallion, FARM_LAND_VALLEY_IMAGE, HOUSING_THEME, WarmWindowLights } from './farmTheme';

function getUpgradeVisualTheme(upgradeId: UpgradeId) {
  switch (upgradeId) {
    case UpgradeId.COOP_CAPACITY:
      return { ...HOUSING_THEME[HousingType.COOP], icon: Warehouse };
    case UpgradeId.FOLD_CAPACITY:
      return { ...HOUSING_THEME[HousingType.FOLD], icon: Warehouse };
    case UpgradeId.APIARY_CAPACITY:
      return { ...HOUSING_THEME[HousingType.APIARY], icon: Warehouse };
    case UpgradeId.BARN_CAPACITY:
      return { ...HOUSING_THEME[HousingType.BARN], icon: Warehouse };
    case UpgradeId.FEED_STORAGE:
      return {
        accentColor: '#B45309',
        barColor: '#D97706',
        headerBg: 'bg-[#FFF7E8]',
        tintBg: 'bg-[#FFFDF8]',
        borderColor: 'border-[#E6D4B5]',
        icon: Wheat,
      };
    case UpgradeId.NURSERY_CAPACITY:
      return {
        accentColor: '#9D174D',
        barColor: '#DB2777',
        headerBg: 'bg-[#FDF2F7]',
        tintBg: 'bg-[#FFFDFB]',
        borderColor: 'border-[#E8CAD8]',
        icon: HeartHandshake,
      };
    case UpgradeId.WAREHOUSE_STORAGE:
    default:
      return {
        accentColor: '#1F7A4C',
        barColor: '#1F7A4C',
        headerBg: 'bg-[#EEF6EF]',
        tintBg: 'bg-[#FAFDF9]',
        borderColor: 'border-[#C9DEC9]',
        icon: Package,
      };
  }
}

export const UpgradesView: React.FC = () => {
  const { state, themeMode, purchaseUpgrade, expandFarm } = useGame();

  const currentExpansionLevel = state.farmExpansionLevel || 1;
  const currentTier = getFarmExpansionTier(currentExpansionLevel);
  const nextTier =
    currentExpansionLevel < FARM_EXPANSION_TIERS.length
      ? FARM_EXPANSION_TIERS[currentExpansionLevel]
      : null;
  const canAffordExpansion = nextTier !== null && state.gold >= nextTier.costGold;

  return (
    <div className="space-y-6">
      <StorageSubNav />

      <div>
        <h1 className="font-display text-2xl font-bold text-[#1B2A1E]">
          Depo ve Çiftlik Geliştirme
        </h1>
        <p className="mt-1 text-sm text-[#5A6B5C]">
          Barınakları, ambarları, yetiştiricilik alanını ve çiftlik arazini kalıcı olarak genişlet.
        </p>
      </div>

      {/* Scenic Farm Expansion Banner & 4-Tier Milestone Path */}
      <section className="game-panel rounded-3xl overflow-hidden">
        <div className="relative h-[160px] sm:h-[205px] w-full overflow-hidden">
          <GameImage
            src={FARM_LAND_VALLEY_IMAGE}
            alt={`${GAME_BRAND.name} arazi ve mera vadisi`}
            eager
            className="w-full h-full"
            fallbackLabel="Çiftlik Arazisi"
          />
          <WarmWindowLights active={themeMode === 'night'} variant="building" />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#132015]/85 via-[#1A2D1D]/25 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#FCE8A6]">
              <MapPin className="w-4 h-4" aria-hidden="true" />
              <span>
                Arazi Aşaması {currentTier.level} / {FARM_EXPANSION_TIERS.length}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Kapasite Çarpanı: {Math.round(currentTier.capacityMultiplier * 100)}% · Maks. Tesis Sv.{currentTier.maxUpgradeLevel}
              </span>
            </div>
            <h2 className="mt-1 font-display text-xl sm:text-2xl font-bold text-white">
              {currentTier.name}
            </h2>
          </div>
        </div>

        <div className="p-4 sm:px-6 game-wood-header border-t border-white/15 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 text-white">
          <p className="text-xs sm:text-sm text-[#FFF4DC]/90 leading-relaxed max-w-2xl">
            {currentTier.description}
          </p>

          {nextTier ? (
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0 bg-black/25 border border-white/15 rounded-2xl p-3">
              <div className="text-left sm:text-right">
                <p className="text-xs font-semibold text-white">
                  Sonraki: {nextTier.name}
                </p>
                <p className="text-[11px] text-[#DCEAD8] tabular-nums">
                  +{Math.round((nextTier.capacityMultiplier - 1) * 100)}% kapasite · Sv.{nextTier.maxUpgradeLevel}
                </p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[#FCD34D] inline-flex items-center gap-1 tabular-nums">
                  <CoinMedallion className="w-4 h-4 shrink-0" />
                  <span>{nextTier.costGold.toLocaleString('tr-TR')} Altın</span>
                </p>
              </div>

              <button
                type="button"
                onClick={expandFarm}
                disabled={!canAffordExpansion}
                className="game-btn-gold min-h-[44px] px-4 py-2 rounded-xl disabled:!bg-[#5E6D60] disabled:!bg-none disabled:!border-[#4A584C] disabled:text-[#CBD5C5] disabled:!shadow-none text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
              >
                <MapPin className="w-4 h-4" aria-hidden="true" />
                <span>{canAffordExpansion ? 'Araziyi Genişlet' : 'Altın Yetersiz'}</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-sm font-semibold text-[#A7F3D0] bg-black/25 px-4 py-2.5 rounded-xl border border-white/15 shrink-0">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Tüm Araziler Açıldı</span>
            </div>
          )}
        </div>

        {/* 4-Tier Visual Land Progression Strip */}
        <div className="p-4 sm:px-6 bg-[#F6F8F1] border-t border-[#DCE4D5] grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {FARM_EXPANSION_TIERS.map((tier) => {
            const unlocked = currentExpansionLevel >= tier.level;
            const isCurrent = currentExpansionLevel === tier.level;
            return (
              <div
                key={tier.level}
                className={`rounded-xl border px-3 py-2 text-xs transition-colors ${
                  isCurrent
                    ? 'bg-white border-[#1F7A4C] shadow-xs'
                    : unlocked
                      ? 'bg-[#EEF6EF] border-[#C4DEC8]'
                      : 'bg-[#F0F2EC] border-[#DCE2D4] opacity-75'
                }`}
              >
                <div className="flex items-center justify-between gap-1 font-semibold">
                  <span className={unlocked ? 'text-[#1F7A4C]' : 'text-[#5A6B5C]'}>
                    Aşama {tier.level}
                  </span>
                  <span className="font-mono text-[11px] text-[#5A6B5C] tabular-nums">
                    Sv.{tier.maxUpgradeLevel}
                  </span>
                </div>
                <p className="mt-0.5 font-semibold text-[#1B2A1E] truncate">{tier.name}</p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {UPGRADE_LIST.map((upgrade) => {
          const defaultLevel = upgrade.startsLocked ? 0 : 1;
          const currentLevel = state.upgrades[upgrade.id] ?? defaultLevel;
          const maxLevel = getEffectiveMaxUpgradeLevel(upgrade.id, currentExpansionLevel);
          const isMax = currentLevel >= maxLevel;
          const currentCapacity = getUpgradeCapacity(upgrade.id, currentLevel, currentExpansionLevel);
          const nextCapacity = getUpgradeCapacity(upgrade.id, currentLevel + 1, currentExpansionLevel);
          const nextCost = getUpgradeNextCost(upgrade.id, currentLevel);
          const affordable = !isMax && state.gold >= nextCost;
          const theme = getUpgradeVisualTheme(upgrade.id);
          const Icon = theme.icon;
          const levelPct = maxLevel > 0 ? Math.min(100, Math.round((currentLevel / maxLevel) * 100)) : 0;

          return (
            <article
              key={upgrade.id}
              className="game-panel rounded-3xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className={`px-5 py-3 border-b ${theme.borderColor} ${theme.headerBg} flex items-center justify-between gap-2`}>
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-semibold"
                    style={{ color: themeMode === 'night' ? '#FDE68A' : theme.accentColor }}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {currentLevel === 0 ? 'Kilitli Alan' : `Seviye ${currentLevel} / ${maxLevel}`}
                    </span>
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#1B2A1E] tabular-nums">
                    Kapasite: {currentCapacity}
                  </span>
                </div>

                <div className="p-5 pb-3">
                  <h2 className="font-display text-lg font-bold text-[#1B2A1E]">
                    {upgrade.name}
                  </h2>
                  <p className="mt-1 text-xs text-[#4F6151] leading-relaxed">
                    {upgrade.description}
                  </p>

                  <div className="mt-3 h-2 w-full rounded-full bg-black/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width] duration-200"
                      style={{ width: `${levelPct}%`, backgroundColor: theme.barColor }}
                    />
                  </div>
                </div>
              </div>

              <div className="px-5 py-4 border-t border-[#E8EEE1] bg-white/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                {isMax ? (
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-[#1F7A4C]">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {nextTier
                        ? `Maksimum (Yeni sınır için ${nextTier.name} aç)`
                        : 'Maksimum Kapasiteye Ulaşıldı'}
                    </span>
                  </div>
                ) : (
                  <>
                    <div>
                      <p className="text-xs text-[#5A6B5C]">
                        Sonraki Kapasite:{' '}
                        <strong className="font-mono text-[#1B2A1E] tabular-nums">
                          {currentCapacity} → {nextCapacity}
                        </strong>
                      </p>
                      <p className="mt-0.5 font-mono text-sm font-bold text-[#7A4D00] inline-flex items-center gap-1 tabular-nums">
                        <CoinMedallion className="w-4 h-4 shrink-0" />
                        <span>{nextCost.toLocaleString('tr-TR')} Altın</span>
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => purchaseUpgrade(upgrade.id)}
                      disabled={!affordable}
                      className="game-btn-green min-h-[44px] px-4 py-2 rounded-xl disabled:!bg-[#CBD5C5] disabled:!bg-none disabled:!border-[#B8C4B0] disabled:text-[#5A6B5C] disabled:!shadow-none text-white text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
                    >
                      <ArrowUpCircle className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {currentLevel === 0
                          ? affordable
                            ? 'Alanı Aç'
                            : 'Altın Yetersiz'
                          : affordable
                            ? 'Geliştir'
                            : 'Altın Yetersiz'}
                      </span>
                    </button>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};
