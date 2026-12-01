import React, { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, HelpCircle, Lock, ShoppingBag, Store } from 'lucide-react';
import { useGame } from '../context/GameContext';
import {
  ANIMAL_LIST,
  DELI_RECIPE_LIST,
  HOUSING_CATALOG,
  PRODUCT_CATALOG,
} from '../economy/config';
import { formatCycleDuration } from '../economy/engine';
import { HousingType, TabId } from '../types/game';
import { AnimalVisual } from './AnimalVisual';
import { ProgressSubNav } from './ProgressSubNav';
import { DeliEmblem, HOUSING_THEME } from './farmTheme';

type AlbumTab = 'animals' | 'deli';

export const FarmAlbumView: React.FC = () => {
  const { state, themeMode, setActiveTab, playAnimalTapSound } = useGame();
  const [albumTab, setAlbumTab] = useState<AlbumTab>('animals');
  const [housingFilter, setHousingFilter] = useState<'all' | HousingType>('all');

  const animalDiscovery = useMemo(() => {
    const historyBlob = state.history.map((h) => `${h.title} ${h.detail}`).join(' ');
    return ANIMAL_LIST.map((animal) => {
      const ownedCount = state.animals[animal.id] || 0;
      const rosterCount = state.animalRoster[animal.id]?.length || 0;
      const inNursery = state.offspring.some((o) => o.speciesId === animal.id);
      const seenInHistory = historyBlob.includes(animal.name);
      const permanentlyDiscovered = (state.discoveredAnimals || []).includes(animal.id);
      const discovered =
        permanentlyDiscovered || ownedCount > 0 || rosterCount > 0 || inNursery || seenInHistory;
      return {
        animal,
        ownedCount: Math.max(ownedCount, rosterCount),
        discovered,
      };
    });
  }, [state.animals, state.animalRoster, state.offspring, state.history, state.discoveredAnimals]);

  const deliDiscovery = useMemo(() => {
    const historyBlob = state.history.map((h) => `${h.title} ${h.detail}`).join(' ');
    return DELI_RECIPE_LIST.map((recipe) => {
      const currentStock =
        (state.deliStock[recipe.id] || 0) + (state.qualityDeliStock[recipe.id] || 0);
      const seenInHistory = historyBlob.includes(recipe.name);
      const permanentlyDiscovered = (state.discoveredDeli || []).includes(recipe.id);
      const discovered = permanentlyDiscovered || currentStock > 0 || seenInHistory;
      return {
        recipe,
        currentStock,
        discovered,
      };
    });
  }, [state.deliStock, state.qualityDeliStock, state.history, state.discoveredDeli]);

  const discoveredAnimalsCount = animalDiscovery.filter((item) => item.discovered).length;
  const discoveredDeliCount = deliDiscovery.filter((item) => item.discovered).length;
  const totalDiscovered = discoveredAnimalsCount + discoveredDeliCount;
  const totalEntries = ANIMAL_LIST.length + DELI_RECIPE_LIST.length;
  const totalPct = Math.round((totalDiscovered / Math.max(1, totalEntries)) * 100);

  const visibleAnimals =
    housingFilter === 'all'
      ? animalDiscovery
      : animalDiscovery.filter((item) => item.animal.housingId === housingFilter);

  return (
    <div className="space-y-5">
      <ProgressSubNav />

      {/* Discovery Overview Header */}
      <section className="game-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-2xl bg-[#E1F2E7] border border-[#B8DFC6] text-[#1F7A4C] flex items-center justify-center shrink-0">
              <BookOpen className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#1B2A1E]">
                Çiftlik Albümü
              </h1>
              <p className="text-xs sm:text-sm text-[#5A6B5C] mt-0.5">
                Çiftliğinde yetiştirdiğin hayvan türlerini ve şarküteri tariflerini burada takip et.
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right shrink-0">
            <p className="font-mono text-lg font-bold text-[#1F7A4C] tabular-nums">
              {totalDiscovered} / {totalEntries} Keşfedildi
            </p>
            <p className="text-xs text-[#5A6B5C] tabular-nums">
              {discoveredAnimalsCount}/{ANIMAL_LIST.length} Tür · {discoveredDeliCount}/{DELI_RECIPE_LIST.length} Tarif
            </p>
          </div>
        </div>

        <div className="h-2.5 w-full rounded-full bg-[#E5ECD9] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#1F7A4C] transition-[width] duration-300"
            style={{ width: `${totalPct}%` }}
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-1">
          <div className="grid grid-cols-2 gap-1 p-1 game-tab-tray rounded-2xl max-w-xs">
            <button
              type="button"
              onClick={() => setAlbumTab('animals')}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                albumTab === 'animals'
                  ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
                  : 'text-[#4F6151] hover:text-[#1B2A1E]'
              }`}
            >
              Hayvan Türleri ({discoveredAnimalsCount}/{ANIMAL_LIST.length})
            </button>
            <button
              type="button"
              onClick={() => setAlbumTab('deli')}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                albumTab === 'deli'
                  ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
                  : 'text-[#4F6151] hover:text-[#1B2A1E]'
              }`}
            >
              Şarküteri ({discoveredDeliCount}/{DELI_RECIPE_LIST.length})
            </button>
          </div>

          {albumTab === 'animals' && (
            <div className="flex items-center gap-1 p-1 game-tab-tray rounded-2xl overflow-x-auto">
              <button
                type="button"
                onClick={() => setHousingFilter('all')}
                className={`min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-semibold whitespace-nowrap ${
                  housingFilter === 'all'
                    ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
                    : 'text-[#4F6151] hover:text-[#1B2A1E]'
                }`}
              >
                Tümü
              </button>
              {Object.values(HousingType).map((hType) => (
                <button
                  key={hType}
                  type="button"
                  onClick={() => setHousingFilter(hType)}
                  className={`min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-semibold whitespace-nowrap ${
                    housingFilter === hType
                      ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
                      : 'text-[#4F6151] hover:text-[#1B2A1E]'
                  }`}
                >
                  {HOUSING_CATALOG[hType].name}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {albumTab === 'animals' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {visibleAnimals.map(({ animal, ownedCount, discovered }) => {
            const theme = HOUSING_THEME[animal.housingId];
            const housing = HOUSING_CATALOG[animal.housingId];
            const product = PRODUCT_CATALOG[animal.productId];

            return (
              <article
                key={animal.id}
                className={`rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors ${
                  discovered
                    ? 'game-panel'
                    : 'border border-[#D8DFCF] bg-[#F8F9F4] opacity-85'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="relative shrink-0">
                    <AnimalVisual
                      animalId={animal.id}
                      interactive={discovered}
                      idleAnimate={ownedCount > 0}
                      isProducing={ownedCount > 0}
                      isNight={themeMode === 'night'}
                      onReact={playAnimalTapSound}
                      className={`w-16 h-16 rounded-2xl border-2 border-[#D2BF97] ${
                        discovered ? '' : 'grayscale opacity-50'
                      }`}
                    />
                    {!discovered && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-2xl bg-black/25 text-white"
                      >
                        <Lock className="w-5 h-5" />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className="text-[11px] font-semibold"
                        style={{ color: themeMode === 'night' ? '#FDE68A' : theme.accentColor }}
                      >
                        {housing.name} · {animal.origin}
                      </span>
                      {discovered ? (
                        <CheckCircle2 className="w-4 h-4 text-[#1F7A4C] shrink-0" aria-hidden="true" />
                      ) : (
                        <HelpCircle className="w-4 h-4 text-[#7A8A7B] shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <h2 className="font-display text-base font-bold text-[#1B2A1E] truncate mt-0.5">
                      {animal.name}
                    </h2>
                    <p className="text-xs text-[#5A6B5C] mt-0.5 tabular-nums">
                      {discovered
                        ? `${product.name} · ${formatCycleDuration(animal.cycleSeconds)}`
                        : 'Henüz keşfedilmedi'}
                    </p>
                  </div>
                </div>

                {discovered ? (
                  <div className="pt-2.5 border-t border-[#E8EEE1] flex items-center justify-between text-xs">
                    <span className="text-[#4F6151] truncate pr-2">
                      {animal.traitSummary || animal.careInfo}
                    </span>
                    <span className="font-mono font-bold text-[#1F7A4C] tabular-nums shrink-0">
                      {ownedCount > 0 ? `${ownedCount} adet` : 'Kayıtlı'}
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab(TabId.MARKET)}
                    className="min-h-[38px] w-full px-3 py-1.5 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#1B2A1E] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <ShoppingBag className="w-3.5 h-3.5 text-[#1F7A4C]" aria-hidden="true" />
                    <span>Pazarda İncele ({animal.priceGold.toLocaleString('tr-TR')} Altın)</span>
                  </button>
                )}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {deliDiscovery.map(({ recipe, currentStock, discovered }) => {
            const inputProduct = PRODUCT_CATALOG[recipe.inputProductId];
            return (
              <article
                key={recipe.id}
                className={`rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors ${
                  discovered
                    ? 'game-panel'
                    : 'border border-[#D8DFCF] bg-[#F8F9F4] opacity-85'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="relative shrink-0">
                    <DeliEmblem
                      recipeId={recipe.id}
                      className={`w-14 h-14 ${discovered ? '' : 'grayscale opacity-50'}`}
                    />
                    {!discovered && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-xl bg-black/20 text-white"
                      >
                        <Lock className="w-4 h-4" />
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[11px] font-semibold text-[#8A5600]">
                        {recipe.inputAmount} {inputProduct.unit} {inputProduct.name}
                      </span>
                      {discovered ? (
                        <CheckCircle2 className="w-4 h-4 text-[#1F7A4C] shrink-0" aria-hidden="true" />
                      ) : (
                        <HelpCircle className="w-4 h-4 text-[#7A8A7B] shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <h2 className="font-display text-base font-bold text-[#1B2A1E] truncate mt-0.5">
                      {recipe.name}
                    </h2>
                    <p className="text-xs text-[#5A6B5C] mt-0.5 line-clamp-2">
                      {recipe.description}
                    </p>
                  </div>
                </div>

                {discovered ? (
                  <div className="pt-2.5 border-t border-[#EEE6D5] flex items-center justify-between text-xs tabular-nums">
                    <span className="font-mono font-bold text-[#1F7A4C]">
                      Satış: {recipe.sellPriceGold} Altın
                    </span>
                    <span className="text-[#5A6B5C]">
                      {currentStock > 0 ? `Tezgahta: ${currentStock}` : 'Üretildi'}
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab(TabId.DELI)}
                    className="min-h-[38px] w-full px-3 py-1.5 rounded-xl border border-[#E4D3B1] bg-white hover:bg-[#FDF6E8] text-xs font-semibold text-[#7A4D00] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <Store className="w-3.5 h-3.5 text-[#C47F08]" aria-hidden="true" />
                    <span>Şarküteride Hazırla</span>
                  </button>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
