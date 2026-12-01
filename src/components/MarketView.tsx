import React, { useState } from 'react';
import { ArrowUpCircle, ChevronDown, ChevronUp, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useGame } from '../context/GameContext';
import {
  ANIMAL_LIST,
  GAME_BALANCE_CONFIG,
  HOUSING_CATALOG,
  PRODUCT_CATALOG,
} from '../economy/config';
import { formatCycleDuration, getQualityProductPrice } from '../economy/engine';
import { AnimalCatalogItem, HousingType, TabId } from '../types/game';
import { AnimalVisual } from './AnimalVisual';
import { CoinMedallion, HOUSING_THEME } from './farmTheme';

type MarketFilter = 'all' | HousingType;

const FILTER_OPTIONS: { id: MarketFilter; label: string }[] = [
  { id: 'all', label: `Tümü (${ANIMAL_LIST.length})` },
  {
    id: HousingType.COOP,
    label: `Kümes (${ANIMAL_LIST.filter((a) => a.housingId === HousingType.COOP).length})`,
  },
  {
    id: HousingType.FOLD,
    label: `Ağıl (${ANIMAL_LIST.filter((a) => a.housingId === HousingType.FOLD).length})`,
  },
  {
    id: HousingType.APIARY,
    label: `Arılık (${ANIMAL_LIST.filter((a) => a.housingId === HousingType.APIARY).length})`,
  },
  {
    id: HousingType.BARN,
    label: `Ahır (${ANIMAL_LIST.filter((a) => a.housingId === HousingType.BARN).length})`,
  },
];

const AnimalMarketCard: React.FC<{ animal: AnimalCatalogItem }> = ({ animal }) => {
  const { state, metrics, themeMode, buyAnimal, setActiveTab, playAnimalTapSound } = useGame();
  const [quantity, setQuantity] = useState<number>(1);
  const [showDetails, setShowDetails] = useState<boolean>(false);

  const housing = HOUSING_CATALOG[animal.housingId];
  const theme = HOUSING_THEME[animal.housingId];
  const product = PRODUCT_CATALOG[animal.productId];
  const usage = metrics.housingUsage[animal.housingId];
  const freeSlots = Math.max(0, usage.capacity - usage.used);
  const ownedCount = state.animals[animal.id] || 0;

  const totalCost = animal.priceGold * quantity;
  const slotsNeeded = animal.housingSlots * quantity;
  const hasCapacity = slotsNeeded <= freeSlots;
  const canAfford = state.gold >= totalCost;
  const canBuy = hasCapacity && canAfford;

  const cyclesPerHour = 3600 / animal.cycleSeconds;
  const exactProdPerHour = animal.productAmountPerCycle * cyclesPerHour;
  const exactFeedPerHour = animal.feedPerCycle * cyclesPerHour;
  const prodPerHour = Math.round(exactProdPerHour * 100) / 100;
  const feedPerHour = Math.round(exactFeedPerHour * 100) / 100;
  const baseQuality = animal.baseQualityChance ?? 0;
  const weightedUnitPrice =
    product.priceGold * (1 - baseQuality) + getQualityProductPrice(animal.productId) * baseQuality;
  const grossPerHour = exactProdPerHour * weightedUnitPrice;
  const feedCostPerHour = exactFeedPerHour * GAME_BALANCE_CONFIG.feedUnitPriceGold;
  const netPerHour = Math.round((grossPerHour - feedCostPerHour) * 100) / 100;

  const handleBuy = () => {
    const ok = buyAnimal(animal.id, quantity);
    if (ok) {
      setQuantity(1);
    }
  };

  return (
    <article
      className="game-panel rounded-3xl overflow-hidden flex flex-col justify-between min-w-0"
    >
      <div>
        {/* Distinct Building Header Strip */}
        <div
          className={`px-4 sm:px-5 py-2.5 border-b ${theme.borderColor} ${theme.headerBg} flex items-center justify-between gap-2 text-xs`}
        >
          <span
            className="font-semibold truncate min-w-0"
            style={{ color: themeMode === 'night' ? '#FDE68A' : theme.accentColor }}
          >
            {housing.name} · {animal.origin} ({usage.used}/{usage.capacity})
          </span>
          <span className="font-semibold text-[#1B2A1E] tabular-nums whitespace-nowrap shrink-0">
            Sende: {ownedCount} adet
          </span>
        </div>

        <div className="p-4 space-y-3.5">
          <div className="flex items-start gap-3.5">
            <AnimalVisual
              animalId={animal.id}
              idleAnimate
              interactive
              isNight={themeMode === 'night'}
              onReact={playAnimalTapSound}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl border-2 border-[#D2BF97] shadow-xs shrink-0"
            />

            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#1B2A1E] leading-tight">
                  {animal.name}
                </h2>
                <span className="game-coin-badge px-2 py-0.5 rounded-xl font-mono text-xs font-bold text-[#6F4300] inline-flex items-center gap-1 tabular-nums shrink-0">
                  <CoinMedallion className="w-3.5 h-3.5 shrink-0" />
                  <span>{animal.priceGold.toLocaleString('tr-TR')}</span>
                </span>
              </div>

              {(animal.traitSummary || baseQuality > 0) && (
                <p className="mt-1 text-xs font-semibold text-[#1F7A4C] tabular-nums">
                  {animal.traitSummary || `Doğal Kalite Şansı: +%${Math.round(baseQuality * 100)}`}
                </p>
              )}

              <div className="mt-2.5 grid grid-cols-3 gap-2 rounded-xl bg-white/75 border border-[#DECFA9] px-2.5 py-2">
                <div className="min-w-0">
                  <p className="text-[10px] text-[#5A6B5C]">Üretim</p>
                  <p className="font-mono text-xs font-bold text-[#1B2A1E] tabular-nums truncate">
                    {animal.productAmountPerCycle} {product.unit} / {formatCycleDuration(animal.cycleSeconds)}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] text-[#5A6B5C]">Yem</p>
                  <p className="font-mono text-xs font-bold text-[#1B2A1E] tabular-nums truncate">
                    {animal.feedPerCycle} Birim
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="text-[10px] text-[#5A6B5C]">Net Verim</p>
                  <p className="font-mono text-xs font-bold text-[#1F7A4C] tabular-nums truncate">
                    +{netPerHour}/sa
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowDetails((v) => !v)}
              className="w-full min-h-[34px] px-2.5 py-1 rounded-xl hover:bg-[#EFF5EB] text-xs font-semibold text-[#4F6151] flex items-center justify-between transition-colors"
            >
              <span>Bakım & Saatlik Detaylar ({product.name})</span>
              {showDetails ? (
                <ChevronUp className="w-4 h-4 text-[#5A6B5C]" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#5A6B5C]" aria-hidden="true" />
              )}
            </button>

            {showDetails && (
              <div className="mt-1.5 rounded-xl border border-[#DCE4D5] bg-white px-3 py-2.5 space-y-1.5 text-xs">
                <p className="text-[#4F6151] leading-relaxed">{animal.careInfo}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#EDF2E8] text-[11px] text-[#5A6B5C] tabular-nums">
                  <span>
                    Saatlik Üretim: <strong className="text-[#1B2A1E]">{prodPerHour} {product.unit}/sa</strong>
                  </span>
                  <span>
                    Saatlik Yem: <strong className="text-[#1B2A1E]">{feedPerHour} Birim/sa</strong>
                  </span>
                  <span>
                    Bölme: <strong className="text-[#1B2A1E]">{animal.housingSlots}</strong>
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Purchase Footer */}
      <div className="px-4 sm:px-5 py-3 bg-[#F5F7EE] border-t border-[#DECFA9] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center justify-between sm:justify-start gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
              aria-label={`${animal.name} adet azalt`}
              className="min-w-[44px] min-h-[44px] rounded-xl border border-[#D4DEC8] bg-white flex items-center justify-center text-[#1B2A1E] hover:bg-[#EFF5EB] active:scale-95 disabled:opacity-40 shadow-xs transition-transform"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="font-mono text-base font-bold text-[#1B2A1E] w-8 text-center tabular-nums">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => q + 1)}
              aria-label={`${animal.name} adet artır`}
              className="min-w-[44px] min-h-[44px] rounded-xl border border-[#D4DEC8] bg-white flex items-center justify-center text-[#1B2A1E] hover:bg-[#EFF5EB] active:scale-95 shadow-xs transition-transform"
            >
              <Plus className="w-4 h-4" />
            </button>
            {(() => {
              const maxBuyable = Math.min(
                Math.floor(freeSlots / Math.max(1, animal.housingSlots)),
                Math.floor(state.gold / Math.max(1, animal.priceGold)),
              );
              if (maxBuyable > 1 && quantity !== maxBuyable) {
                return (
                  <button
                    type="button"
                    onClick={() => setQuantity(maxBuyable)}
                    className="min-h-[38px] px-2.5 py-1 rounded-xl border border-[#D4DEC8] bg-white hover:bg-[#EFF5EB] text-[11px] font-bold text-[#1F7A4C] tabular-nums whitespace-nowrap shadow-xs"
                  >
                    Maks ({maxBuyable})
                  </button>
                );
              }
              return null;
            })()}
          </div>

          <div className="text-right sm:text-left min-w-0">
            <p className="text-[11px] text-[#5A6B5C]">
              Kapasite: {slotsNeeded} bölme ({freeSlots} boş)
            </p>
            <p className="font-mono text-sm font-bold text-[#7A4D00] inline-flex items-center gap-1 tabular-nums">
              <CoinMedallion className="w-4 h-4 shrink-0" />
              <span>{totalCost.toLocaleString('tr-TR')} Altın</span>
            </p>
          </div>
        </div>

        {!hasCapacity ? (
          <button
            type="button"
            onClick={() => setActiveTab(TabId.UPGRADES)}
            className="game-btn-gold min-h-[44px] px-4 py-2 rounded-xl text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
          >
            <ArrowUpCircle className="w-4 h-4" aria-hidden="true" />
            <span>{housing.name} Dolu · Kapasite Artır</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={handleBuy}
            disabled={!canBuy}
            className="game-btn-green min-h-[44px] px-5 py-2.5 rounded-xl disabled:!bg-[#CBD5C5] disabled:!bg-none disabled:!border-[#B8C4B0] disabled:text-[#5A6B5C] disabled:!shadow-none text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>{canAfford ? 'Satın Al' : 'Altın Yetersiz'}</span>
          </button>
        )}
      </div>
    </article>
  );
};

export const MarketView: React.FC = () => {
  const { metrics, setActiveTab } = useGame();
  const [filter, setFilter] = useState<MarketFilter>('all');

  const filteredAnimals =
    filter === 'all' ? ANIMAL_LIST : ANIMAL_LIST.filter((a) => a.housingId === filter);

  const activeHousingUsage = filter === 'all' ? null : metrics.housingUsage[filter];
  const activeHousingDef = filter === 'all' ? null : HOUSING_CATALOG[filter];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1B2A1E]">
            Hayvan Pazarı
          </h1>
          <p className="mt-1 text-sm text-[#5A6B5C]">
            Kümes, ağıl, arılık ve ahır için {ANIMAL_LIST.length} farklı hayvan türü. Değerler oyun içi denge ayarlarıdır.
          </p>
        </div>

        {/* Interactive Filter Tabs */}
        <div className="flex items-center gap-1 p-1 game-tab-tray rounded-2xl overflow-x-auto max-w-full">
          {FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setFilter(opt.id)}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                filter === opt.id
                  ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
                  : 'text-[#4F6151] hover:text-[#1B2A1E]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {activeHousingUsage && activeHousingDef && (
        <div className="game-panel-soft rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold text-[#1B2A1E] tabular-nums">
            {activeHousingDef.name} Kapasitesi:{' '}
            <strong className="font-mono text-[#1F7A4C]">
              {activeHousingUsage.used} / {activeHousingUsage.capacity}
            </strong>{' '}
            ({Math.max(0, activeHousingUsage.capacity - activeHousingUsage.used)} boş bölme)
          </span>
          <button
            type="button"
            onClick={() => setActiveTab(TabId.UPGRADES)}
            className="text-xs font-semibold text-[#1F7A4C] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
          >
            <ArrowUpCircle className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Kapasite Artır</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
        {filteredAnimals.map((animal) => (
          <AnimalMarketCard key={animal.id} animal={animal} />
        ))}
      </div>
    </div>
  );
};
