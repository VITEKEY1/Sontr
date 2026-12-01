import React, { useState } from 'react';
import { ArrowUpCircle, Check, Minus, Plus, Wheat } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { FARM_ASSETS, FEED_PACKS, GAME_BALANCE_CONFIG } from '../economy/config';
import { formatDuration } from '../economy/engine';
import { FeedQuality, TabId } from '../types/game';
import { FreeGoldAdCard } from './FreeGoldAdCard';
import { GameImage } from './GameImage';
import { StorageSubNav } from './StorageSubNav';
import { CoinMedallion } from './farmTheme';

export const FeedDepotView: React.FC = () => {
  const { state, metrics, buyFeed, setFeedPreference, setActiveTab } = useGame();
  const [selectedBuyQuality, setSelectedBuyQuality] = useState<FeedQuality>('standard');
  const [customUnits, setCustomUnits] = useState<number>(25);

  const totalFeed = metrics.totalFeedStock;
  const freeSpace = Math.max(0, Math.floor(metrics.feedCapacity - totalFeed));
  const unitPrice =
    selectedBuyQuality === 'premium'
      ? GAME_BALANCE_CONFIG.premiumFeedUnitPriceGold
      : GAME_BALANCE_CONFIG.feedUnitPriceGold;

  const effectiveCustomUnits = Math.min(customUnits, Math.max(1, freeSpace));
  const customCost = effectiveCustomUnits * unitPrice;
  const canAffordCustom = freeSpace > 0 && state.gold >= customCost;
  const fillPct =
    metrics.feedCapacity > 0
      ? Math.min(100, Math.round((totalFeed / metrics.feedCapacity) * 100))
      : 0;
  const standardPct =
    metrics.feedCapacity > 0
      ? Math.min(100, (state.feedStock / metrics.feedCapacity) * 100)
      : 0;
  const premiumPct =
    metrics.feedCapacity > 0
      ? Math.min(100 - standardPct, (state.premiumFeedStock / metrics.feedCapacity) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <StorageSubNav />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1B2A1E]">
            Yem Ambarı
          </h1>
          <p className="mt-1 text-sm text-[#5A6B5C]">
            Normal Yem ({GAME_BALANCE_CONFIG.feedUnitPriceGold} Altın) ve Kaliteli Yem (
            {GAME_BALANCE_CONFIG.premiumFeedUnitPriceGold} Altın · +%10 verim, +%25 kaliteli ürün şansı).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab(TabId.UPGRADES)}
          className="game-panel-soft min-h-[44px] px-4 py-2 rounded-xl hover:bg-[#EFF5EB] text-sm font-medium text-[#1B2A1E] inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
        >
          <ArrowUpCircle className="w-4 h-4 text-[#1F7A4C]" aria-hidden="true" />
          <span>Ambarı Büyüt</span>
        </button>
      </div>

      {/* Current Stock Summary */}
      <section className="game-panel rounded-3xl overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-4 p-2.5 sm:p-3 bg-[#72431D]/10 border-b md:border-b-0 md:border-r border-[#DECFA9] flex items-stretch">
            <div className="game-wood-frame rounded-2xl overflow-hidden w-full aspect-[4/3] md:aspect-auto min-h-[190px]">
              <GameImage
                src={FARM_ASSETS.poultryFeed}
                alt="Tahıl ve mısır yem çuvalı"
                className="w-full h-full"
                fallbackLabel="Yem Ambarı"
              />
            </div>
          </div>

          <div className="md:col-span-8 p-5 sm:p-6 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#6F532A]">Toplam Yem Stoğu</p>
                <span className="font-mono text-xs font-semibold text-[#6F532A] tabular-nums">
                  Doluluk: %{fillPct}
                </span>
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-3xl font-bold text-[#1B2A1E] tabular-nums">
                  {totalFeed.toFixed(1)}
                </span>
                <span className="text-sm font-medium text-[#5A6B5C] tabular-nums">
                  / {metrics.feedCapacity} Birim Yem
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5A6B5C] tabular-nums">
                <span>
                  Normal: <strong className="font-mono text-[#B45309]">{state.feedStock.toFixed(1)}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Kaliteli:{' '}
                  <strong className="font-mono text-[#1F7A4C]">
                    {state.premiumFeedStock.toFixed(1)}
                  </strong>
                </span>
              </div>

              <div className="mt-3 h-3 w-full rounded-full bg-[#EFE7D6] overflow-hidden flex">
                <div
                  className="h-full bg-[#D97706] transition-[width] duration-200"
                  style={{ width: `${standardPct}%` }}
                />
                <div
                  className="h-full bg-[#1F7A4C] transition-[width] duration-200"
                  style={{ width: `${premiumPct}%` }}
                />
              </div>

              {metrics.totalAnimals > 0 && metrics.pauseReason === 'no_feed' && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E8C5BA] bg-[#FFF9F6] px-3 py-2">
                  <p className="text-xs sm:text-sm font-semibold text-[#B42318]">
                    {state.feedPreference === 'standard' && state.premiumFeedStock > 0
                      ? 'Normal Yem tükendi (Kaliteli Yem stoğu korunuyor).'
                      : 'Aktif yem stoğu tükendi. Üretimin sürmesi için yem satın al.'}
                  </p>
                  {state.feedPreference === 'standard' && state.premiumFeedStock > 0 && (
                    <button
                      type="button"
                      onClick={() => setFeedPreference('premium')}
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-[#1F7A4C] hover:bg-[#19633D] text-white text-xs font-semibold whitespace-nowrap transition-colors"
                    >
                      Kaliteli Yeme Geç
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Active Feed Preference */}
            <div className="pt-3 border-t border-[#EEE6D5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#1B2A1E]">Kullanılan Yem Tercihi</p>
                <p className="text-[11px] text-[#5A6B5C]">
                  {state.feedPreference === 'premium'
                    ? 'Önce Kaliteli Yem tüketilir, biterse otomatik Normal Yeme geçer.'
                    : 'Normal Yem tüketilir; Kaliteli Yem stoğunuz korunur.'}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-1 p-1 game-tab-tray rounded-2xl shrink-0">
                <button
                  type="button"
                  onClick={() => setFeedPreference('standard')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap inline-flex items-center justify-center gap-1 transition-all ${
                    state.feedPreference === 'standard'
                      ? 'bg-[#FFFDF8] text-[#1B2A1E] shadow-xs'
                      : 'text-[#4F6151] hover:text-[#1B2A1E]'
                  }`}
                >
                  {state.feedPreference === 'standard' && <Check className="w-3.5 h-3.5 text-[#1F7A4C]" aria-hidden="true" />}
                  <span>Normal Yem</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFeedPreference('premium')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap inline-flex items-center justify-center gap-1 transition-all ${
                    state.feedPreference === 'premium'
                      ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
                      : 'text-[#4F6151] hover:text-[#1B2A1E]'
                  }`}
                >
                  {state.feedPreference === 'premium' && <Check className="w-3.5 h-3.5 text-[#1F7A4C]" aria-hidden="true" />}
                  <span>Kaliteli Yem</span>
                </button>
              </div>
            </div>

            <div className="pt-3 border-t border-[#EEE6D5] grid grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-[#5A6B5C]">Toplam Tüketim</p>
                <p className="mt-0.5 font-mono text-sm sm:text-base font-bold text-[#1B2A1E] tabular-nums">
                  {metrics.feedPerHour} / sa
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5A6B5C]">
                  {state.feedPreference === 'standard' ? 'Normal Yem Süresi' : 'Tahmini Yem Süresi'}
                </p>
                <p className="mt-0.5 font-mono text-sm sm:text-base font-bold text-[#1B2A1E] tabular-nums">
                  {formatDuration(metrics.estimatedFeedSecondsLeft)}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#5A6B5C]">Boş Kapasite</p>
                <p className="mt-0.5 font-mono text-sm sm:text-base font-bold text-[#1F7A4C] tabular-nums">
                  {freeSpace} Birim
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feed Type Selector for Purchasing */}
      <section aria-label="Yem satın alma türü" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="font-display text-lg font-bold text-[#1B2A1E]">
          Yem Satın Al
        </h2>
        <div className="grid grid-cols-2 gap-1 p-1 game-tab-tray rounded-2xl">
          <button
            type="button"
            onClick={() => setSelectedBuyQuality('standard')}
            className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              selectedBuyQuality === 'standard'
                ? 'bg-[#FFFDF8] text-[#1B2A1E] shadow-xs'
                : 'text-[#4F6151] hover:text-[#1B2A1E]'
            }`}
          >
            Normal Yem ({GAME_BALANCE_CONFIG.feedUnitPriceGold} Altın/birim)
          </button>
          <button
            type="button"
            onClick={() => setSelectedBuyQuality('premium')}
            className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
              selectedBuyQuality === 'premium'
                ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
                : 'text-[#4F6151] hover:text-[#1B2A1E]'
            }`}
          >
            Kaliteli Yem ({GAME_BALANCE_CONFIG.premiumFeedUnitPriceGold} Altın/birim)
          </button>
        </div>
      </section>

      {/* Quick Feed Packs */}
      <section aria-label="Hazır yem paketleri">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {FEED_PACKS.map((pack) => {
            const unitsToBuy = Math.min(pack.units, freeSpace);
            const price = unitsToBuy * unitPrice;
            const affordable = freeSpace > 0 && state.gold >= price;
            return (
              <div
                key={pack.id}
                className="game-panel rounded-2xl p-4 flex flex-col justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-medium text-[#5A6B5C]">
                    {pack.label} · {selectedBuyQuality === 'premium' ? 'Kaliteli' : 'Normal'}
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-[#1B2A1E] tabular-nums">
                    +{pack.units} Birim
                  </p>
                  {metrics.feedPerHour > 0 && (
                    <p className="mt-0.5 text-[11px] font-medium text-[#1F7A4C] tabular-nums">
                      +~{formatDuration(Math.round((pack.units / metrics.feedPerHour) * 3600))} yem ömrü
                    </p>
                  )}
                  <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#7A4D00] tabular-nums">
                    <CoinMedallion className="w-4 h-4 shrink-0" />
                    <span>
                      {(pack.units * unitPrice).toLocaleString('tr-TR')} Altın
                    </span>
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => buyFeed(pack.units, selectedBuyQuality)}
                  disabled={!affordable}
                  className="game-btn-green min-h-[44px] w-full px-4 py-2.5 rounded-xl disabled:!bg-[#CBD5C5] disabled:!bg-none disabled:!border-[#B8C4B0] disabled:text-[#5A6B5C] disabled:!shadow-none text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap"
                >
                  <Wheat className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {freeSpace <= 0
                      ? 'Ambar Dolu'
                      : affordable
                        ? unitsToBuy < pack.units
                          ? `Doldur (+${unitsToBuy})`
                          : 'Satın Al'
                        : 'Altın Yetersiz'}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Custom Feed Amount */}
      <section className="game-panel rounded-3xl p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold text-[#1B2A1E]">
          Özel Miktarda {selectedBuyQuality === 'premium' ? 'Kaliteli Yem' : 'Normal Yem'} Al
        </h2>
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCustomUnits((u) => Math.max(1, u - 5))}
              disabled={customUnits <= 1}
              aria-label="5 birim azalt"
              className="min-w-[44px] min-h-[44px] rounded-xl border border-[#D4DEC8] bg-white flex items-center justify-center text-[#1B2A1E] hover:bg-[#EFF5EB] disabled:opacity-40 shadow-xs"
            >
              <Minus className="w-4 h-4" />
            </button>
            <span className="font-mono text-lg font-bold text-[#1B2A1E] w-24 text-center tabular-nums">
              {effectiveCustomUnits} Birim
            </span>
            <button
              type="button"
              onClick={() => setCustomUnits((u) => u + 5)}
              disabled={freeSpace <= effectiveCustomUnits}
              aria-label="5 birim artır"
              className="min-w-[44px] min-h-[44px] rounded-xl border border-[#D4DEC8] bg-white flex items-center justify-center text-[#1B2A1E] hover:bg-[#EFF5EB] disabled:opacity-40 shadow-xs"
            >
              <Plus className="w-4 h-4" />
            </button>
            {freeSpace > 0 && effectiveCustomUnits < freeSpace && (
              <button
                type="button"
                onClick={() => setCustomUnits(freeSpace)}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-[#D4DEC8] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#1F7A4C] tabular-nums whitespace-nowrap shadow-xs"
              >
                Doldur ({freeSpace})
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
            <p className="font-mono text-base font-bold text-[#7A4D00] tabular-nums">
              Tutar: {customCost.toLocaleString('tr-TR')} Altın
            </p>
            <button
              type="button"
              onClick={() => buyFeed(effectiveCustomUnits, selectedBuyQuality)}
              disabled={!canAffordCustom}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1B2A1E] hover:bg-[#2B402E] disabled:bg-[#CBD5C5] disabled:text-[#5A6B5C] shadow-[0_3px_0_0_#0F1911] disabled:shadow-none active:translate-y-[1px] text-white text-sm font-semibold transition-all whitespace-nowrap"
            >
              {freeSpace <= 0
                ? 'Ambar Dolu'
                : canAffordCustom
                  ? `${effectiveCustomUnits} Birim Al`
                  : 'Yetersiz Altın'}
            </button>
          </div>
        </div>
      </section>

      <FreeGoldAdCard />
    </div>
  );
};
