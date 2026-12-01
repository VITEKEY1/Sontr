import React, { useState } from 'react';
import {
  ArrowUpCircle,
  Minus,
  Package,
  Plus,
  Store,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { DELI_RECIPE_LIST, FARM_ASSETS, PRODUCT_CATALOG } from '../economy/config';
import { getQualityDeliPrice, getQualityProductPrice } from '../economy/engine';
import { ProductDefinition, ProductId, ProductQuality, TabId } from '../types/game';
import { GameImage } from './GameImage';
import { StorageSubNav } from './StorageSubNav';
import { CoinMedallion, ProductEmblem } from './farmTheme';

const ProductStockRow: React.FC<{ product: ProductDefinition }> = ({ product }) => {
  const { state, sellProduct, setActiveTab } = useGame();
  const stdStock = state.products[product.id] || 0;
  const qualStock = state.qualityProducts[product.id] || 0;
  const totalStock = stdStock + qualStock;

  const [sellQuality, setSellQuality] = useState<ProductQuality>('standard');
  const [qty, setQty] = useState<number>(1);

  const activeQuality: ProductQuality =
    sellQuality === 'quality' && qualStock > 0
      ? 'quality'
      : stdStock > 0
        ? 'standard'
        : qualStock > 0
          ? 'quality'
          : 'standard';

  const activeStock = activeQuality === 'quality' ? qualStock : stdStock;
  const activeUnitPrice =
    activeQuality === 'quality' ? getQualityProductPrice(product.id) : product.priceGold;
  const effectiveQty = activeStock > 0 ? Math.min(qty, activeStock) : 1;
  const sellValue = effectiveQty * activeUnitPrice;
  const totalActiveValue = activeStock * activeUnitPrice;
  const qualPrice = getQualityProductPrice(product.id);
  const matchingRecipe = DELI_RECIPE_LIST.find((r) => r.inputProductId === product.id);
  const deliBonusPerBatch = matchingRecipe
    ? (activeQuality === 'quality'
        ? getQualityDeliPrice(matchingRecipe.id)
        : matchingRecipe.sellPriceGold) -
      matchingRecipe.inputAmount * activeUnitPrice
    : 0;
  const craftableBatches = matchingRecipe ? Math.floor(activeStock / matchingRecipe.inputAmount) : 0;

  return (
    <article
      className={`game-panel rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors ${
        totalStock > 0 ? '!border-[#72B88E]' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <ProductEmblem productId={product.id} className="w-12 h-12 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#5A6B5C] tabular-nums">
              Normal: {product.priceGold} · Kaliteli: {qualPrice} Altın / {product.unit}
            </p>
            <h2 className="mt-0.5 font-display text-lg font-bold text-[#1B2A1E] truncate">
              {product.name}
            </h2>
            {totalStock > 0 && (
              <p className="mt-0.5 text-xs text-[#5A6B5C] tabular-nums">
                {stdStock} Normal ·{' '}
                <span className="font-semibold text-[#1F7A4C]">{qualStock} Kaliteli</span>
              </p>
            )}
          </div>
        </div>

        <div className="text-right shrink-0">
          <p className="font-mono text-2xl font-bold text-[#1B2A1E] tabular-nums">
            {totalStock.toLocaleString('tr-TR')}
          </p>
          <p className="text-xs text-[#5A6B5C]">{product.unit}</p>
        </div>
      </div>

      {totalStock === 0 ? (
        <div className="pt-2 border-t border-[#E8EEE1] space-y-1">
          <p className="text-xs text-[#5A6B5C]">
            Bu üründen ambarda henüz yok. İlgili hayvanları besledikçe otomatik birikecek.
          </p>
          {matchingRecipe && deliBonusPerBatch > 0 && (
            <p className="text-[11px] font-semibold text-[#8A5600] tabular-nums">
              Şarküteri ({matchingRecipe.name}): {matchingRecipe.inputAmount} {product.unit} ile +{deliBonusPerBatch} Altın ek kâr
            </p>
          )}
        </div>
      ) : (
        <div className="pt-3 border-t border-[#E8EEE1] space-y-3">
          {stdStock > 0 && qualStock > 0 && (
            <div className="grid grid-cols-2 gap-1 p-1 game-tab-tray rounded-xl">
              <button
                type="button"
                onClick={() => setSellQuality('standard')}
                className={`min-h-[36px] px-2 py-1 rounded-lg text-xs font-semibold transition-all tabular-nums ${
                  activeQuality === 'standard'
                    ? 'bg-[#FFFDF8] text-[#1B2A1E] shadow-xs'
                    : 'text-[#4F6151] hover:text-[#1B2A1E]'
                }`}
              >
                Normal ({stdStock})
              </button>
              <button
                type="button"
                onClick={() => setSellQuality('quality')}
                className={`min-h-[36px] px-2 py-1 rounded-lg text-xs font-semibold transition-all tabular-nums ${
                  activeQuality === 'quality'
                    ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
                    : 'text-[#4F6151] hover:text-[#1B2A1E]'
                }`}
              >
                Kaliteli ({qualStock})
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                disabled={effectiveQty <= 1}
                aria-label={`${product.name} satış adedini azalt`}
                className="min-w-[44px] min-h-[44px] rounded-xl border border-[#D4DEC8] bg-white flex items-center justify-center text-[#1B2A1E] hover:bg-[#EFF5EB] disabled:opacity-40 shadow-xs"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono text-base font-bold text-[#1B2A1E] w-10 text-center tabular-nums">
                {effectiveQty}
              </span>
              <button
                type="button"
                onClick={() => setQty((q) => Math.min(activeStock, q + 1))}
                disabled={effectiveQty >= activeStock}
                aria-label={`${product.name} satış adedini artır`}
                className="min-w-[44px] min-h-[44px] rounded-xl border border-[#D4DEC8] bg-white flex items-center justify-center text-[#1B2A1E] hover:bg-[#EFF5EB] disabled:opacity-40 shadow-xs"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab(TabId.DELI)}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#EED083] text-xs font-semibold text-[#7A4D00] inline-flex items-center gap-1 whitespace-nowrap"
            >
              <Store className="w-3.5 h-3.5 text-[#B77204]" aria-hidden="true" />
              <span>
                {craftableBatches > 0
                  ? `Şarküteri (${craftableBatches}x · +${deliBonusPerBatch})`
                  : 'Şarküteride İşle'}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => sellProduct(product.id, effectiveQty, activeQuality)}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[#1F7A4C] bg-[#FFFDF8] text-[#1F7A4C] hover:bg-[#EFF7F2] text-xs font-semibold tabular-nums whitespace-nowrap shadow-xs"
            >
              {effectiveQty} Sat (+{sellValue} Altın)
            </button>
            <button
              type="button"
              onClick={() => sellProduct(product.id, activeStock, activeQuality)}
              className="game-btn-green min-h-[44px] px-3 py-2 rounded-xl text-white text-xs font-semibold tabular-nums whitespace-nowrap transition-all"
            >
              {activeQuality === 'quality' ? 'Kaliteli Sat' : 'Tümünü Sat'} (+{totalActiveValue})
            </button>
          </div>
        </div>
      )}
    </article>
  );
};

export const WarehouseView: React.FC = () => {
  const { state, metrics, sellAllProducts, setActiveTab } = useGame();
  const [onlyStocked, setOnlyStocked] = useState(false);
  const fillPct =
    metrics.warehouseCapacity > 0
      ? Math.min(100, Math.round((metrics.warehouseUsed / metrics.warehouseCapacity) * 100))
      : 0;

  const allProductIds = Object.values(ProductId);
  const stockedProductIds = allProductIds.filter(
    (pid) => (state.products[pid] || 0) + (state.qualityProducts[pid] || 0) > 0,
  );
  const visibleProductIds =
    onlyStocked && stockedProductIds.length > 0 ? stockedProductIds : allProductIds;

  return (
    <div className="space-y-6">
      <StorageSubNav />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1B2A1E]">
            Üretim Ambarı
          </h1>
          <p className="mt-1 text-sm text-[#5A6B5C]">
            Normal ve Kaliteli (+%40 değer) ürünlerin burada toplanır. Ham satabilir veya Şarküteride işleyebilirsin.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab(TabId.UPGRADES)}
            className="game-panel-soft min-h-[44px] px-4 py-2 rounded-xl hover:bg-[#EFF5EB] text-sm font-medium text-[#1B2A1E] inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <ArrowUpCircle className="w-4 h-4 text-[#1F7A4C]" aria-hidden="true" />
            <span>Kapasite Artır</span>
          </button>
          {metrics.warehouseUsed > 0 && (
            <button
              type="button"
              onClick={sellAllProducts}
              className="game-btn-green min-h-[44px] px-4 py-2 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-all"
            >
              <CoinMedallion className="w-4 h-4 shrink-0" />
              <span className="tabular-nums">
                Tümünü Sat (+{metrics.warehouseTotalValueGold.toLocaleString('tr-TR')} Altın)
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Warehouse Overview Banner */}
      <section className="game-panel rounded-3xl overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-4 p-2.5 sm:p-3 bg-[#72431D]/10 border-b md:border-b-0 md:border-r border-[#DECFA9] flex items-stretch">
            <div className="game-wood-frame rounded-2xl overflow-hidden w-full aspect-[4/3] md:aspect-auto min-h-[175px]">
              <GameImage
                src={FARM_ASSETS.freshEggs}
                alt="Üretim ambarı ürünleri"
                eager
                className="w-full h-full"
                fallbackLabel="Üretim Ambarı"
              />
            </div>
          </div>

          <div className="md:col-span-8 p-5 sm:p-6 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#5A6B5C]">Ambar Doluluk Oranı</p>
                <span className="font-mono text-xs font-semibold text-[#1B2A1E] tabular-nums">
                  %{fillPct}
                </span>
              </div>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="font-mono text-3xl font-bold text-[#1B2A1E] tabular-nums">
                  {metrics.warehouseUsed}
                </span>
                <span className="text-sm font-medium text-[#5A6B5C] tabular-nums">
                  / {metrics.warehouseCapacity} Birim Ürün
                </span>
              </div>
              <div className="mt-3 h-3 w-full rounded-full bg-[#E6EDE0] overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width] duration-200 ${
                    fillPct >= 95 ? 'bg-[#B42318]' : 'bg-[#1F7A4C]'
                  }`}
                  style={{ width: `${fillPct}%` }}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#E8EEE1] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-[#435345]">
                <Package className="w-4 h-4 text-[#1F7A4C]" aria-hidden="true" />
                <span>
                  Toplam Ham Değer:{' '}
                  <strong className="font-mono text-[#1F7A4C] tabular-nums">
                    {metrics.warehouseTotalValueGold.toLocaleString('tr-TR')} Altın
                  </strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab(TabId.DELI)}
                className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] border border-[#EED083] text-xs font-semibold text-[#7A4D00] inline-flex items-center gap-1.5"
              >
                <Store className="w-3.5 h-3.5 text-[#B77204]" aria-hidden="true" />
                <span>Şarküteride Daha Yüksek Değerle İşle</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Stocked Filter Bar + Product Cards */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-[#5A6B5C]">
          Ürün Stokları ({stockedProductIds.length}/{allProductIds.length} çeşit stokta)
        </p>
        {stockedProductIds.length > 0 && stockedProductIds.length < allProductIds.length && (
          <div className="inline-flex gap-1 p-1 game-tab-tray rounded-xl">
            <button
              type="button"
              onClick={() => setOnlyStocked(false)}
              className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                !onlyStocked ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs' : 'text-[#4F6151]'
              }`}
            >
              Tümü ({allProductIds.length})
            </button>
            <button
              type="button"
              onClick={() => setOnlyStocked(true)}
              className={`min-h-[32px] px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                onlyStocked ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs' : 'text-[#4F6151]'
              }`}
            >
              Stokta ({stockedProductIds.length})
            </button>
          </div>
        )}
      </div>

      {/* All 6 Product Stock Cards with Custom SVG Emblems */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleProductIds.map((pid) => (
          <ProductStockRow key={pid} product={PRODUCT_CATALOG[pid]} />
        ))}
      </div>
    </div>
  );
};
