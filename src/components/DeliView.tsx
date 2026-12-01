import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Layers,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Sparkles,
  Store,
  Truck,
  Warehouse,
  Wheat,
  X,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import {
  ANIMAL_LIST,
  DELI_ORDER_CONFIG,
  DELI_RECIPES,
  DELI_RECIPE_LIST,
  FARM_ASSETS,
  GAME_BRAND,
  HOUSING_CATALOG,
  PRODUCT_CATALOG,
} from '../economy/config';
import {
  canFulfillDeliOrderWithQuality,
  getDeliOrderPayoutGold,
} from '../economy/deliOrders';
import { getQualityDeliPrice, getQualityProductPrice } from '../economy/engine';
import {
  DeliProductId,
  DeliRecipe,
  HousingType,
  ProductId,
  ProductQuality,
  TabId,
} from '../types/game';
import { GameImage } from './GameImage';
import { CoinMedallion, DeliEmblem, WarmWindowLights } from './farmTheme';

interface RecipeIngredientRequirement {
  productId: ProductId;
  amount: number;
}

interface CraftPulseEntry {
  pulseId: number;
  added: number;
}

interface ShelfStockItem {
  key: string;
  recipe: DeliRecipe;
  quality: ProductQuality;
  count: number;
  unitPrice: number;
}

type RecipeFilterMode = 'all' | 'craftable';

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getRecipeIngredients(recipe: DeliRecipe): RecipeIngredientRequirement[] {
  return [{ productId: recipe.inputProductId, amount: recipe.inputAmount }];
}

function getProductSourceHousing(productId: ProductId): HousingType {
  const producer = ANIMAL_LIST.find((animal) => animal.productId === productId);
  return producer ? producer.housingId : HousingType.COOP;
}

function getRawStock(
  products: Record<ProductId, number>,
  qualityProducts: Record<ProductId, number>,
  productId: ProductId,
  quality: ProductQuality,
): number {
  return quality === 'quality' ? qualityProducts[productId] || 0 : products[productId] || 0;
}

function getMaxCraftableForRecipe(
  products: Record<ProductId, number>,
  qualityProducts: Record<ProductId, number>,
  recipe: DeliRecipe,
  quality: ProductQuality,
): number {
  const ingredients = getRecipeIngredients(recipe);
  if (ingredients.length === 0) {
    return 0;
  }
  return Math.min(
    ...ingredients.map((ing) =>
      Math.floor(getRawStock(products, qualityProducts, ing.productId, quality) / ing.amount),
    ),
  );
}

interface CraftedSessionItem {
  recipeId: DeliProductId;
  quality: ProductQuality;
  batches: number;
  unitPrice: number;
}

const BatchCraftModal: React.FC<{
  open: boolean;
  initialQuality: ProductQuality;
  onClose: () => void;
  onCraftCompleted: (
    crafted: Array<{ recipeId: DeliProductId; quality: ProductQuality; batches: number }>,
  ) => void;
}> = ({ open, initialQuality, onClose, onCraftCompleted }) => {
  const { state, metrics, craftDeliBatch, sellDeliProduct, sellAllDeliProducts } = useGame();
  const [batchQuality, setBatchQuality] = useState<ProductQuality>(initialQuality);
  const [step, setStep] = useState<'select' | 'confirm' | 'done'>('select');
  const [selectedBatches, setSelectedBatches] = useState<Partial<Record<DeliProductId, number>>>({});
  const [craftedSession, setCraftedSession] = useState<CraftedSessionItem[]>([]);
  const executeLockRef = useRef(false);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setBatchQuality(initialQuality);
      setStep('select');
      setSelectedBatches({});
      setCraftedSession([]);
      executeLockRef.current = false;
    }
    wasOpenRef.current = open;
  }, [open, initialQuality]);

  useEffect(() => {
    if (!open || typeof window === 'undefined') {
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  const craftableRows = useMemo(() => {
    return DELI_RECIPE_LIST.map((recipe) => {
      const maxCraftable = getMaxCraftableForRecipe(
        state.products,
        state.qualityProducts,
        recipe,
        batchQuality,
      );
      const ingredients = getRecipeIngredients(recipe);
      const unitSellPrice =
        batchQuality === 'quality' ? getQualityDeliPrice(recipe.id) : recipe.sellPriceGold;
      return {
        recipe,
        maxCraftable,
        ingredients,
        unitSellPrice,
      };
    }).filter((row) => row.maxCraftable >= 1);
  }, [state.products, state.qualityProducts, batchQuality]);

  const stdCraftableCount = useMemo(
    () =>
      DELI_RECIPE_LIST.filter(
        (r) => getMaxCraftableForRecipe(state.products, state.qualityProducts, r, 'standard') >= 1,
      ).length,
    [state.products, state.qualityProducts],
  );

  const qualCraftableCount = useMemo(
    () =>
      DELI_RECIPE_LIST.filter(
        (r) => getMaxCraftableForRecipe(state.products, state.qualityProducts, r, 'quality') >= 1,
      ).length,
    [state.products, state.qualityProducts],
  );

  const selectedEntries = useMemo(() => {
    return craftableRows
      .map((row) => {
        const chosen = selectedBatches[row.recipe.id] || 0;
        const clamped = Math.min(row.maxCraftable, Math.max(0, Math.floor(chosen)));
        return {
          ...row,
          batches: clamped,
        };
      })
      .filter((item) => item.batches >= 1);
  }, [craftableRows, selectedBatches]);

  const isAllReadySelected = useMemo(
    () =>
      craftableRows.length > 0 &&
      craftableRows.every((row) => (selectedBatches[row.recipe.id] || 0) >= row.maxCraftable),
    [craftableRows, selectedBatches],
  );

  const summaryTotals = useMemo(() => {
    let totalProducts = 0;
    let totalCounterGold = 0;
    const consumedByProduct = new Map<ProductId, number>();

    for (const item of selectedEntries) {
      totalProducts += item.batches;
      totalCounterGold += item.batches * item.unitSellPrice;
      for (const ing of item.ingredients) {
        consumedByProduct.set(
          ing.productId,
          (consumedByProduct.get(ing.productId) || 0) + ing.amount * item.batches,
        );
      }
    }

    const consumedIngredients = Array.from(consumedByProduct.entries()).map(
      ([productId, amount]) => ({
        productId,
        amount,
      }),
    );

    const hasAllRawStock =
      selectedEntries.length > 0 &&
      consumedIngredients.every(
        (ing) => getRawStock(state.products, state.qualityProducts, ing.productId, batchQuality) >= ing.amount,
      );

    return {
      totalProducts,
      totalCounterGold,
      consumedIngredients,
      hasAllRawStock,
    };
  }, [selectedEntries, state.products, state.qualityProducts, batchQuality]);

  const totalVitrineCount = useMemo(
    () =>
      Object.values(state.deliStock || {}).reduce((sum, val) => sum + (val || 0), 0) +
      Object.values(state.qualityDeliStock || {}).reduce((sum, val) => sum + (val || 0), 0),
    [state.deliStock, state.qualityDeliStock],
  );

  const craftedSessionTotals = useMemo(() => {
    let craftedCount = 0;
    let craftedValue = 0;
    let remainingCraftedInVitrine = 0;
    let remainingCraftedValue = 0;

    for (const item of craftedSession) {
      craftedCount += item.batches;
      craftedValue += item.batches * item.unitPrice;
      const liveStock =
        item.quality === 'quality'
          ? state.qualityDeliStock[item.recipeId] || 0
          : state.deliStock[item.recipeId] || 0;
      if (liveStock > 0) {
        remainingCraftedInVitrine += liveStock;
        remainingCraftedValue += liveStock * item.unitPrice;
      }
    }

    return {
      craftedCount,
      craftedValue,
      remainingCraftedInVitrine,
      remainingCraftedValue,
    };
  }, [craftedSession, state.deliStock, state.qualityDeliStock]);

  if (!open) {
    return null;
  }

  const handleQualityChange = (nextQuality: ProductQuality) => {
    if (nextQuality === batchQuality || step === 'done') {
      return;
    }
    setBatchQuality(nextQuality);
    setSelectedBatches({});
    setStep('select');
  };

  const toggleRecipeSelection = (recipeId: DeliProductId, maxCraftable: number) => {
    setSelectedBatches((prev) => {
      const current = prev[recipeId] || 0;
      if (current >= 1) {
        const next = { ...prev };
        delete next[recipeId];
        return next;
      }
      return { ...prev, [recipeId]: maxCraftable };
    });
  };

  const updateRecipeBatch = (recipeId: DeliProductId, nextAmount: number, maxCraftable: number) => {
    const clamped = Math.min(maxCraftable, Math.max(1, Math.floor(nextAmount)));
    setSelectedBatches((prev) => ({ ...prev, [recipeId]: clamped }));
  };

  const selectAllReady = () => {
    if (craftableRows.length === 0) {
      return;
    }
    const next: Partial<Record<DeliProductId, number>> = {};
    for (const row of craftableRows) {
      next[row.recipe.id] = row.maxCraftable;
    }
    setSelectedBatches(next);
  };

  const clearSelection = () => {
    setSelectedBatches({});
  };

  const handleConfirmCraft = () => {
    if (executeLockRef.current || step !== 'confirm' || !summaryTotals.hasAllRawStock) {
      return;
    }
    executeLockRef.current = true;

    const snapshot: CraftedSessionItem[] = selectedEntries.map((item) => ({
      recipeId: item.recipe.id,
      quality: batchQuality,
      batches: item.batches,
      unitPrice: item.unitSellPrice,
    }));

    const ok = craftDeliBatch(
      snapshot.map((item) => ({
        recipeId: item.recipeId,
        batches: item.batches,
        quality: item.quality,
      })),
    );

    if (!ok) {
      executeLockRef.current = false;
      return;
    }

    setCraftedSession(snapshot);
    setSelectedBatches({});
    onCraftCompleted(
      snapshot.map((item) => ({
        recipeId: item.recipeId,
        quality: item.quality,
        batches: item.batches,
      })),
    );
    setStep('done');
  };

  const modalNode = (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="deli-batch-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="game-panel w-full sm:max-w-xl rounded-t-3xl sm:rounded-3xl shadow-2xl max-h-[90dvh] flex flex-col overflow-hidden animate-farm-toast">
        {/* Modal Header */}
        <div className="px-4 py-3.5 sm:px-5 sm:py-4 border-b border-[#EEE6D5] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2
              id="deli-batch-title"
              className="font-display text-lg font-bold text-[#1B2A1E] flex items-center gap-2"
            >
              {step === 'done' ? (
                <CheckCircle2 className="w-5 h-5 text-[#1F7A4C] shrink-0" aria-hidden="true" />
              ) : (
                <Layers className="w-5 h-5 text-[#1F7A4C] shrink-0" aria-hidden="true" />
              )}
              <span className="truncate">
                {step === 'select'
                  ? 'Toplu Şarküteri Üretimi'
                  : step === 'confirm'
                    ? 'Toplu Üretimi Onayla'
                    : 'Üretim Tamamlandı'}
              </span>
            </h2>
            <p className="text-xs text-[#5A6B5C] mt-0.5">
              {step === 'select'
                ? 'Yalnızca işaretlediğin hazır tarifler ambardaki malzemelerden üretilir.'
                : step === 'confirm'
                  ? 'Seçili tarifler için kullanılacak malzemeler aşağıdadır.'
                  : 'Ürünler vitrine eklendi; dilersen hemen satabilirsin.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Toplu üretim penceresini kapat"
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-[#DCE2D4] bg-[#F8F9F4] hover:bg-[#EFF4EA] text-[#4F6151] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1 min-h-0">
          {step === 'select' ? (
            <>
              {/* Quality Switch inside modal */}
              <div className="grid grid-cols-2 gap-1 p-1 game-tab-tray rounded-xl">
                <button
                  type="button"
                  onClick={() => handleQualityChange('standard')}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-all tabular-nums ${
                    batchQuality === 'standard'
                      ? 'bg-[#FFFDF8] text-[#1B2A1E] shadow-xs'
                      : 'text-[#4F6151] hover:text-[#1B2A1E]'
                  }`}
                >
                  Normal ({stdCraftableCount} hazır)
                </button>
                <button
                  type="button"
                  onClick={() => handleQualityChange('quality')}
                  className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-all tabular-nums ${
                    batchQuality === 'quality'
                      ? 'bg-[#FFFDF8] text-[#8A5600] shadow-xs'
                      : 'text-[#4F6151] hover:text-[#1B2A1E]'
                  }`}
                >
                  Kaliteli ({qualCraftableCount} hazır)
                </button>
              </div>

              {craftableRows.length === 0 ? (
                <div className="rounded-2xl border border-[#E4D3B1] bg-[#FAFBF7] p-5 text-center space-y-2">
                  <p className="text-sm font-semibold text-[#1B2A1E]">
                    {batchQuality === 'quality' ? 'Kaliteli' : 'Normal'} üretim için hazır tarif yok
                  </p>
                  <p className="text-xs text-[#5A6B5C]">
                    Yeterli ham ürün biriktiğinde üretilebilir tarifler burada seçim için listelenir.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-[#5A6B5C] font-medium tabular-nums">
                      {craftableRows.length} tarif üretilebilir
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={selectAllReady}
                        disabled={isAllReadySelected}
                        className={`min-h-[38px] px-3 py-1.5 rounded-lg border font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors ${
                          isAllReadySelected
                            ? 'border-[#1F7A4C] bg-[#1F7A4C] text-white'
                            : 'border-[#C8DEC9] bg-[#EEF8F1] hover:bg-[#E1F2E7] text-[#1F7A4C]'
                        }`}
                      >
                        {isAllReadySelected && <Check className="w-3.5 h-3.5" aria-hidden="true" />}
                        <span>
                          {isAllReadySelected ? 'Tüm Hazırlar Seçili' : 'Tüm Hazırları Seç'}
                        </span>
                      </button>
                      {selectedEntries.length > 0 && (
                        <button
                          type="button"
                          onClick={clearSelection}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#DCE2D4] bg-white hover:bg-[#EFF4EA] text-[#5A6B5C] font-semibold whitespace-nowrap"
                        >
                          Temizle
                        </button>
                      )}
                    </div>
                  </div>

                  {selectedEntries.length > 0 && (
                    <div className="rounded-xl border border-[#9FD3B1] bg-[#EEF8F1] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#1F7A4C] tabular-nums">
                      <span className="font-semibold">
                        {selectedEntries.length} tarif · {summaryTotals.totalProducts} adet üretim
                        seçili
                      </span>
                      <span className="font-mono font-bold">
                        +{summaryTotals.totalCounterGold.toLocaleString('tr-TR')} Altın değer
                      </span>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {craftableRows.map(({ recipe, maxCraftable, ingredients, unitSellPrice }) => {
                      const chosen = Math.min(maxCraftable, selectedBatches[recipe.id] || 0);
                      const isSelected = chosen >= 1;
                      return (
                        <div
                          key={recipe.id}
                          className={`rounded-2xl border p-3 transition-colors ${
                            isSelected
                              ? 'bg-[#F3FBF5] border-[#7CC799]'
                              : 'bg-[#FAFBF7] border-[#E0E6D8]'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={isSelected}
                              onClick={() => toggleRecipeSelection(recipe.id, maxCraftable)}
                              className="flex items-center gap-3 flex-1 min-w-0 text-left min-h-[44px]"
                            >
                              <span
                                className={`w-6 h-6 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors ${
                                  isSelected
                                    ? 'bg-[#1F7A4C] border-[#1F7A4C] text-white'
                                    : 'bg-white border-[#C8D7BD] text-transparent'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5" strokeWidth={3} />
                              </span>
                              <DeliEmblem recipeId={recipe.id} className="w-10 h-10 shrink-0" />
                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-bold text-[#1B2A1E] truncate">
                                  {batchQuality === 'quality'
                                    ? `Kaliteli ${recipe.name}`
                                    : recipe.name}
                                </p>
                                <p className="text-xs text-[#5A6B5C] tabular-nums truncate">
                                  {ingredients
                                    .map((ing) => {
                                      const prod = PRODUCT_CATALOG[ing.productId];
                                      const avail = getRawStock(
                                        state.products,
                                        state.qualityProducts,
                                        ing.productId,
                                        batchQuality,
                                      );
                                      return `${avail} ${prod.unit} ${prod.name}`;
                                    })
                                    .join(', ')}{' '}
                                  · Maks {maxCraftable}x
                                </p>
                              </div>
                            </button>

                            <span className="font-mono text-xs font-bold text-[#1F7A4C] tabular-nums shrink-0">
                              {unitSellPrice} Altın
                            </span>
                          </div>

                          {isSelected && (
                            <div className="mt-2.5 pt-2.5 border-t border-[#D7E8DC] flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs text-[#3C5C43] tabular-nums">
                                Tüketilecek:{' '}
                                <strong className="font-mono">
                                  {ingredients
                                    .map((ing) => {
                                      const prod = PRODUCT_CATALOG[ing.productId];
                                      return `${ing.amount * chosen} ${prod.unit} ${
                                        batchQuality === 'quality' ? 'Kaliteli ' : ''
                                      }${prod.name}`;
                                    })
                                    .join(', ')}
                                </strong>
                              </span>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateRecipeBatch(recipe.id, chosen - 1, maxCraftable)
                                  }
                                  disabled={chosen <= 1}
                                  aria-label="Üretim miktarını azalt"
                                  className="min-w-[36px] min-h-[36px] rounded-lg border border-[#C8DEC9] bg-white hover:bg-[#EFF5EB] disabled:opacity-45 flex items-center justify-center text-[#1B2A1E]"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="min-w-[44px] text-center font-mono text-xs font-bold text-[#1B2A1E] tabular-nums">
                                  {chosen}x
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateRecipeBatch(recipe.id, chosen + 1, maxCraftable)
                                  }
                                  disabled={chosen >= maxCraftable}
                                  aria-label="Üretim miktarını artır"
                                  className="min-w-[36px] min-h-[36px] rounded-lg border border-[#C8DEC9] bg-white hover:bg-[#EFF5EB] disabled:opacity-45 flex items-center justify-center text-[#1B2A1E]"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                                {maxCraftable > 1 && chosen !== maxCraftable && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateRecipeBatch(recipe.id, maxCraftable, maxCraftable)
                                    }
                                    className="min-h-[36px] px-2.5 rounded-lg border border-[#C8DEC9] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#1F7A4C] tabular-nums"
                                  >
                                    Maks ({maxCraftable})
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </>
          ) : step === 'confirm' ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#C8DEC9] bg-[#F3FBF5] p-3.5 space-y-2.5">
                <p className="text-xs font-bold text-[#1F7A4C] uppercase tracking-wide">
                  Üretilecek Ürünler ({selectedEntries.length} tarif · {summaryTotals.totalProducts}{' '}
                  adet)
                </p>
                <div className="space-y-2">
                  {selectedEntries.map((item) => (
                    <div
                      key={item.recipe.id}
                      className="flex items-center justify-between gap-2 text-xs py-1 border-b border-[#DCECE0] last:border-b-0"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <DeliEmblem recipeId={item.recipe.id} className="w-7 h-7 shrink-0" />
                        <span className="font-semibold text-[#1B2A1E] truncate">
                          {item.batches}x{' '}
                          {batchQuality === 'quality'
                            ? `Kaliteli ${item.recipe.name}`
                            : item.recipe.name}
                        </span>
                      </div>
                      <span className="font-mono font-semibold text-[#1F7A4C] tabular-nums shrink-0">
                        +{(item.batches * item.unitSellPrice).toLocaleString('tr-TR')} Altın değer
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E5D4B5] bg-[#FFF7E8] p-3.5 space-y-1.5">
                <p className="text-xs font-bold text-[#8A5600]">Ambardan Kullanılacak Malzemeler</p>
                <ul className="text-xs text-[#6F532A] space-y-1 tabular-nums">
                  {summaryTotals.consumedIngredients.map((ing) => {
                    const prod = PRODUCT_CATALOG[ing.productId];
                    return (
                      <li key={ing.productId} className="flex items-center justify-between gap-2">
                        <span>
                          {batchQuality === 'quality' ? 'Kaliteli ' : ''}
                          {prod.name}
                        </span>
                        <strong className="font-mono text-[#1B2A1E]">
                          -{ing.amount} {prod.unit}
                        </strong>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              <div className="rounded-2xl border border-[#9FD3B1] bg-[#EEF8F1] p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#1F7A4C]">
                    {craftedSessionTotals.craftedCount} adet şarküteri ürünü üretildi
                  </p>
                  <p className="text-[11px] text-[#4F6151] tabular-nums">
                    Toplam tezgah değeri:{' '}
                    <strong className="font-mono text-[#1B2A1E]">
                      {craftedSessionTotals.craftedValue.toLocaleString('tr-TR')} Altın
                    </strong>
                  </p>
                </div>
                <span className="font-mono text-xs font-bold text-[#1F7A4C] bg-white border border-[#B8DFC6] px-2.5 py-1 rounded-xl tabular-nums">
                  Vitrinde: {totalVitrineCount} adet
                </span>
              </div>

              <div className="space-y-2.5">
                {craftedSession.map((item) => {
                  const recipe = DELI_RECIPES[item.recipeId];
                  const liveStock =
                    item.quality === 'quality'
                      ? state.qualityDeliStock[item.recipeId] || 0
                      : state.deliStock[item.recipeId] || 0;
                  const sellValue = liveStock * item.unitPrice;
                  return (
                    <div
                      key={`${item.recipeId}:${item.quality}`}
                      className="rounded-2xl border border-[#DCE5D2] bg-[#FAFBF7] p-3 flex flex-wrap items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <DeliEmblem recipeId={item.recipeId} className="w-10 h-10 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#1B2A1E] truncate">
                            {item.quality === 'quality' ? `Kaliteli ${recipe.name}` : recipe.name}
                          </p>
                          <p className="text-xs text-[#5A6B5C] tabular-nums">
                            +{item.batches} üretildi ·{' '}
                            <strong className="text-[#1B2A1E]">Vitrinde: {liveStock}</strong>
                          </p>
                        </div>
                      </div>

                      {liveStock > 0 ? (
                        <button
                          type="button"
                          onClick={() => sellDeliProduct(item.recipeId, liveStock, item.quality)}
                          className="game-btn-green min-h-[38px] px-3.5 py-1.5 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-1.5 tabular-nums whitespace-nowrap shrink-0"
                        >
                          <Store className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Sat (+{sellValue.toLocaleString('tr-TR')} Altın)</span>
                        </button>
                      ) : (
                        <span className="min-h-[34px] px-3 py-1 rounded-xl bg-[#E1F2E7] border border-[#B8DFC6] text-xs font-bold text-[#1F7A4C] inline-flex items-center gap-1 shrink-0">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Satıldı</span>
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3.5 sm:px-5 sm:py-4 pb-safe border-t border-[#EEE6D5] bg-[#FAFBF7] flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
          {step === 'select' ? (
            <>
              <div className="text-xs text-[#4F6151] tabular-nums">
                {selectedEntries.length > 0 ? (
                  <span>
                    <strong className="text-[#1B2A1E]">{selectedEntries.length} tarif</strong> (
                    {summaryTotals.totalProducts} ürün ·{' '}
                    {summaryTotals.totalCounterGold.toLocaleString('tr-TR')} Altın tezgah değeri)
                  </span>
                ) : (
                  <span>Üretmek istediğin hazır tarifleri yukarıdan işaretle.</span>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#4F6151]"
                >
                  Vazgeç
                </button>
                <button
                  type="button"
                  disabled={selectedEntries.length === 0 || !summaryTotals.hasAllRawStock}
                  onClick={() => setStep('confirm')}
                  className="min-h-[44px] flex-1 sm:flex-none px-4 py-2 rounded-xl bg-[#1F7A4C] hover:bg-[#19633D] disabled:bg-[#CBD5C5] disabled:text-[#5A6B5C] shadow-[0_3px_0_0_#134E30] disabled:shadow-none text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <span>Onaya Geç ({summaryTotals.totalProducts})</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </>
          ) : step === 'confirm' ? (
            <>
              <button
                type="button"
                onClick={() => setStep('select')}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#4F6151]"
              >
                Geri Dön
              </button>
              <button
                type="button"
                disabled={!summaryTotals.hasAllRawStock || executeLockRef.current}
                onClick={handleConfirmCraft}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-[#1F7A4C] hover:bg-[#19633D] disabled:bg-[#CBD5C5] disabled:text-[#5A6B5C] shadow-[0_3px_0_0_#134E30] disabled:shadow-none active:translate-y-[1px] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <CheckSquare className="w-4 h-4" aria-hidden="true" />
                <span>Onayla ve Üret ({summaryTotals.totalProducts} Adet)</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#4F6151]"
              >
                {totalVitrineCount > 0 ? 'Vitrinde Tut ve Kapat' : 'Kapat'}
              </button>
              <button
                type="button"
                onClick={sellAllDeliProducts}
                disabled={totalVitrineCount <= 0}
                className="game-btn-gold min-h-[44px] px-4 py-2 rounded-xl disabled:!bg-[#CBD5C5] disabled:!bg-none disabled:!border-[#B8C4B0] disabled:text-[#5A6B5C] disabled:!shadow-none text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap tabular-nums"
              >
                <CoinMedallion className="w-4 h-4 shrink-0" />
                <span>
                  {totalVitrineCount > 0
                    ? `Tüm Vitrini Sat (+${metrics.deliTotalValueGold.toLocaleString('tr-TR')} Altın)`
                    : 'Vitrin Satıldı'}
                </span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalNode, document.body) : modalNode;
};

interface DeliRecipeCardProps {
  recipe: DeliRecipe;
  globalQuality: ProductQuality;
  qualitySyncTick: number;
  focusedPulse: boolean;
  craftPulseMap: Record<string, CraftPulseEntry>;
  animatingLockKeys: Set<string>;
  onCraftTriggered: (recipeId: DeliProductId, batches: number, quality: ProductQuality) => void;
}

const DeliRecipeCard: React.FC<DeliRecipeCardProps> = ({
  recipe,
  globalQuality,
  qualitySyncTick,
  focusedPulse,
  craftPulseMap,
  animatingLockKeys,
  onCraftTriggered,
}) => {
  const { state, sellDeliProduct, setActiveTab, navigateToHousing } = useGame();
  const [selectedQuality, setSelectedQuality] = useState<ProductQuality>(globalQuality);

  useEffect(() => {
    setSelectedQuality(globalQuality);
  }, [globalQuality, qualitySyncTick]);

  const ingredients = useMemo(() => getRecipeIngredients(recipe), [recipe]);
  const stdReady = state.deliStock[recipe.id] || 0;
  const qualReady = state.qualityDeliStock[recipe.id] || 0;
  const qualRawMain = state.qualityProducts[recipe.inputProductId] || 0;
  const hasAnyQuality = qualRawMain > 0 || qualReady > 0;

  const activeQuality: ProductQuality = selectedQuality;
  const maxCraftable = getMaxCraftableForRecipe(
    state.products,
    state.qualityProducts,
    recipe,
    activeQuality,
  );
  const readyStock = activeQuality === 'quality' ? qualReady : stdReady;

  const inputProduct = PRODUCT_CATALOG[recipe.inputProductId];
  const sellPrice =
    activeQuality === 'quality' ? getQualityDeliPrice(recipe.id) : recipe.sellPriceGold;
  const rawUnitPrice =
    activeQuality === 'quality'
      ? getQualityProductPrice(recipe.inputProductId)
      : inputProduct.priceGold;
  const bonusGold = sellPrice - recipe.inputAmount * rawUnitPrice;

  const pulseKey = `${recipe.id}:${activeQuality}`;
  const pulseEntry = craftPulseMap[pulseKey];
  const isAnimatingThis = animatingLockKeys.has(pulseKey);

  return (
    <article
      id={`deli-recipe-${recipe.id}`}
      className={`game-panel rounded-3xl p-3.5 sm:p-4 flex flex-col justify-between gap-3 transition-all ${
        isAnimatingThis ? 'animate-deli-card-craft' : ''
      } ${
        focusedPulse
          ? 'ring-2 ring-[#D97706] !border-[#D97706]'
          : maxCraftable >= 1 || readyStock > 0
            ? '!border-[#72B88E]'
            : ''
      }`}
    >
      <div className="space-y-2.5">
        {/* Top Row: Emblem + Title + Value */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="relative shrink-0">
              <div
                key={pulseEntry ? `emb-${pulseEntry.pulseId}` : 'emb-idle'}
                className={`rounded-2xl ${
                  activeQuality === 'quality'
                    ? 'ring-2 ring-[#DFAF3E]/70 shadow-[0_0_10px_rgba(245,158,11,0.18)]'
                    : ''
                } ${pulseEntry ? 'animate-deli-emblem-pop' : ''}`}
              >
                <DeliEmblem recipeId={recipe.id} className="w-12 h-12" />
              </div>
              {pulseEntry && (
                <span
                  key={`delta-${pulseEntry.pulseId}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-2 -right-2 px-1.5 py-0.5 rounded-md bg-[#1F7A4C] text-white font-mono text-[11px] font-bold shadow-sm tabular-nums animate-deli-stock-rise"
                >
                  +{pulseEntry.added}
                </span>
              )}
            </div>

            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#1B2A1E] leading-snug">
                {activeQuality === 'quality' ? `Kaliteli ${recipe.name}` : recipe.name}
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5A6B5C] tabular-nums">
                <span className="font-medium text-[#8A5600]">
                  {recipe.inputAmount} {inputProduct.unit}{' '}
                  {activeQuality === 'quality' ? 'Kaliteli ' : ''}
                  {inputProduct.name}
                </span>
                {maxCraftable >= 1 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-[#1F7A4C]">
                      {maxCraftable}x üretilebilir
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <p className="font-mono text-base font-bold text-[#1F7A4C] tabular-nums">
              {sellPrice} Altın
            </p>
            <p className="text-[11px] font-medium text-[#6B5A42] tabular-nums">
              +{bonusGold} Altın ek kâr
            </p>
          </div>
        </div>

        <p className="text-xs text-[#4F6151] leading-snug line-clamp-2">{recipe.description}</p>

        {/* Per-card Quality Switch (shown when quality stock exists or global mode is quality) */}
        {(hasAnyQuality || activeQuality === 'quality') && (
          <div className="grid grid-cols-2 gap-1 p-1 game-tab-tray rounded-xl">
            <button
              type="button"
              onClick={() => setSelectedQuality('standard')}
              className={`min-h-[38px] px-2 py-1 rounded-lg text-xs font-semibold transition-all tabular-nums ${
                activeQuality === 'standard'
                  ? 'bg-[#FFFDF8] text-[#1B2A1E] shadow-xs'
                  : 'text-[#4F6151] hover:text-[#1B2A1E]'
              }`}
            >
              Normal ({state.products[recipe.inputProductId] || 0} ham · {stdReady} rafta)
            </button>
            <button
              type="button"
              onClick={() => setSelectedQuality('quality')}
              className={`min-h-[38px] px-2 py-1 rounded-lg text-xs font-semibold transition-all tabular-nums ${
                activeQuality === 'quality'
                  ? 'bg-[#FFFDF8] text-[#8A5600] shadow-xs'
                  : 'text-[#4F6151] hover:text-[#1B2A1E]'
              }`}
            >
              Kaliteli ({qualRawMain} ham · {qualReady} rafta)
            </button>
          </div>
        )}

        {/* Ingredient Readiness Bars & Accurate Source Navigation */}
        <div className="pt-2.5 border-t border-[#EEE6D5] space-y-2.5">
          {ingredients.map((ing) => {
            const ingProduct = PRODUCT_CATALOG[ing.productId];
            const available = getRawStock(
              state.products,
              state.qualityProducts,
              ing.productId,
              activeQuality,
            );
            const missing = Math.max(0, ing.amount - available);
            const isEnough = available >= ing.amount;
            const fillPct = Math.min(100, Math.round((available / ing.amount) * 100));
            const sourceHousingId = getProductSourceHousing(ing.productId);
            const sourceHousing = HOUSING_CATALOG[sourceHousingId];

            return (
              <div key={ing.productId} className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                  <span className="text-[#4F6151] font-medium">
                    {activeQuality === 'quality' ? `Kaliteli ${ingProduct.name}` : ingProduct.name}:{' '}
                    <strong
                      className={`font-mono ${isEnough ? 'text-[#1F7A4C]' : 'text-[#8A5600]'}`}
                    >
                      {available}/{ing.amount}
                    </strong>{' '}
                    {ingProduct.unit}
                  </span>

                  <span
                    className={`text-[11px] font-semibold ${
                      isEnough ? 'text-[#1F7A4C]' : 'text-[#B45309]'
                    }`}
                  >
                    {isEnough
                      ? `Hazır (${Math.floor(available / ing.amount)}x)`
                      : `${missing} ${ingProduct.unit} eksik`}
                  </span>
                </div>

                {/* Progress Bar */}
                <div
                  className="h-2 w-full rounded-full bg-[#EAEFE4] overflow-hidden"
                  role="progressbar"
                  aria-valuenow={Math.min(available, ing.amount)}
                  aria-valuemin={0}
                  aria-valuemax={ing.amount}
                  aria-label={`${ingProduct.name} malzeme doluluğu`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      isEnough ? 'bg-[#1F7A4C]' : 'bg-[#D97706]'
                    }`}
                    style={{ width: `${fillPct}%` }}
                  />
                </div>

                {/* Source Shortcuts when missing */}
                {!isEnough && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <span className="text-[11px] text-[#5A6B5C]">
                      Kaynak: <strong className="text-[#1B2A1E]">{sourceHousing.name}</strong> &amp; Ambar
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => navigateToHousing(sourceHousingId, 'barns')}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D7E0CB] bg-[#F6F8F3] hover:bg-[#EAEFE4] text-[11px] font-semibold text-[#1B2A1E] inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Warehouse className="w-3 h-3 text-[#1F7A4C]" aria-hidden="true" />
                        <span>{sourceHousing.name}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab(TabId.WAREHOUSE)}
                        className="min-h-[34px] px-2.5 py-1 rounded-lg border border-[#D7E0CB] bg-[#F6F8F3] hover:bg-[#EAEFE4] text-[11px] font-semibold text-[#1B2A1E] inline-flex items-center gap-1 whitespace-nowrap"
                      >
                        <Package className="w-3 h-3 text-[#8A5600]" aria-hidden="true" />
                        <span>Ambar</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex items-center justify-between text-xs text-[#5A6B5C] tabular-nums pt-0.5">
            <span>
              Vitrinde hazır:{' '}
              <strong
                className={`font-mono ${readyStock > 0 ? 'text-[#1F7A4C]' : 'text-[#5A6B5C]'}`}
              >
                {readyStock}
              </strong>{' '}
              adet
            </span>
            {readyStock > 0 && (
              <span className="font-mono text-[11px] text-[#6B5A42]">
                Toplam {(readyStock * sellPrice).toLocaleString('tr-TR')} Altın
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Craft & Sell Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onCraftTriggered(recipe.id, 1, activeQuality)}
            disabled={maxCraftable < 1 || isAnimatingThis}
            className="min-h-[44px] flex-1 px-3 py-2 rounded-xl bg-[#273829] hover:bg-[#1B2A1E] disabled:bg-[#CBD5C5] disabled:text-[#5A6B5C] shadow-[0_2px_0_0_#131D14] disabled:shadow-none active:translate-y-[1px] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>1x Üret</span>
          </button>
          {maxCraftable > 1 && (
            <button
              type="button"
              onClick={() => onCraftTriggered(recipe.id, maxCraftable, activeQuality)}
              disabled={isAnimatingThis}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-[#D4DEC8] bg-white hover:bg-[#EFF5EB] disabled:opacity-55 text-[#1B2A1E] text-xs font-semibold tabular-nums whitespace-nowrap shadow-xs"
            >
              Maks ({maxCraftable})
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => sellDeliProduct(recipe.id, readyStock, activeQuality)}
          disabled={readyStock <= 0}
          className="game-btn-green min-h-[44px] px-3 py-2 rounded-xl disabled:!bg-[#EAEFE4] disabled:!bg-none disabled:!border-[#D2DAC8] disabled:text-[#7A8A7B] disabled:!shadow-none text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all tabular-nums whitespace-nowrap"
        >
          <Store className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {readyStock > 0
              ? `Sat (+${(readyStock * sellPrice).toLocaleString('tr-TR')} Altın)`
              : 'Tezgah Boş'}
          </span>
        </button>
      </div>
    </article>
  );
};

export const DeliView: React.FC = () => {
  const {
    state,
    metrics,
    themeMode,
    craftDeliProduct,
    sellAllDeliProducts,
    setActiveTab,
    deliOrderStatus,
    fulfillDeliOrder,
    rerollDeliOrders,
    uiClockNow,
  } = useGame();

  const [globalQuality, setGlobalQuality] = useState<ProductQuality>('standard');
  const [orderQualities, setOrderQualities] = useState<Record<number, ProductQuality>>({});
  const [qualitySyncTick, setQualitySyncTick] = useState(0);
  const [mobileSection, setMobileSection] = useState<'craft' | 'orders'>('craft');
  const [filterMode, setFilterMode] = useState<RecipeFilterMode>('all');
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [focusedRecipeId, setFocusedRecipeId] = useState<DeliProductId | null>(null);
  const [craftPulseMap, setCraftPulseMap] = useState<Record<string, CraftPulseEntry>>({});
  const [animatingLockKeys, setAnimatingLockKeys] = useState<Set<string>>(() => new Set());

  const craftingLockRef = useRef<Set<string>>(new Set());
  const pulseCounterRef = useRef(1);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      for (const timerId of timersRef.current) {
        window.clearTimeout(timerId);
      }
      timersRef.current = [];
    };
  }, []);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    if (typeof window === 'undefined') {
      return;
    }
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((item) => item !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  const triggerCraftFeedback = useCallback(
    (entries: Array<{ recipeId: DeliProductId; quality: ProductQuality; batches: number }>) => {
      const reduced = prefersReducedMotion();
      const pulseId = pulseCounterRef.current++;
      const keys = entries.map((e) => `${e.recipeId}:${e.quality}`);

      setCraftPulseMap((prev) => {
        const next = { ...prev };
        for (const entry of entries) {
          next[`${entry.recipeId}:${entry.quality}`] = { pulseId, added: entry.batches };
        }
        return next;
      });

      if (!reduced) {
        setAnimatingLockKeys((prev) => {
          const next = new Set(prev);
          for (const key of keys) {
            next.add(key);
          }
          return next;
        });

        scheduleTimer(() => {
          for (const key of keys) {
            craftingLockRef.current.delete(key);
          }
          setAnimatingLockKeys((prev) => {
            const next = new Set(prev);
            for (const key of keys) {
              next.delete(key);
            }
            return next;
          });
        }, 380);
      } else {
        for (const key of keys) {
          craftingLockRef.current.delete(key);
        }
      }

      scheduleTimer(() => {
        setCraftPulseMap((prev) => {
          const next = { ...prev };
          for (const key of keys) {
            if (next[key]?.pulseId === pulseId) {
              delete next[key];
            }
          }
          return next;
        });
      }, reduced ? 250 : 1100);
    },
    [scheduleTimer],
  );

  const handleCardCraft = useCallback(
    (recipeId: DeliProductId, batches: number, quality: ProductQuality) => {
      const key = `${recipeId}:${quality}`;
      if (craftingLockRef.current.has(key)) {
        return;
      }
      craftingLockRef.current.add(key);
      const ok = craftDeliProduct(recipeId, batches, quality);
      if (!ok) {
        craftingLockRef.current.delete(key);
        return;
      }
      triggerCraftFeedback([{ recipeId, quality, batches }]);
    },
    [craftDeliProduct, triggerCraftFeedback],
  );

  const handleGlobalQualitySwitch = (nextQuality: ProductQuality) => {
    setGlobalQuality(nextQuality);
    setQualitySyncTick((t) => t + 1);
  };

  const handleShelfItemClick = (item: ShelfStockItem) => {
    setMobileSection('craft');
    setFilterMode('all');
    setGlobalQuality(item.quality);
    setQualitySyncTick((t) => t + 1);
    setFocusedRecipeId(item.recipe.id);

    scheduleTimer(() => {
      if (typeof document !== 'undefined') {
        const el = document.getElementById(`deli-recipe-${item.recipe.id}`);
        el?.scrollIntoView({
          behavior: prefersReducedMotion() ? 'auto' : 'smooth',
          block: 'center',
        });
      }
    }, 30);

    scheduleTimer(() => {
      setFocusedRecipeId((curr) => (curr === item.recipe.id ? null : curr));
    }, 1400);
  };

  // Stocked items currently displayed on the wooden showcase shelf (only count > 0)
  const stockedShelfItems = useMemo<ShelfStockItem[]>(() => {
    const items: ShelfStockItem[] = [];
    for (const recipe of DELI_RECIPE_LIST) {
      const stdCount = state.deliStock[recipe.id] || 0;
      const qualCount = state.qualityDeliStock[recipe.id] || 0;
      if (stdCount > 0) {
        items.push({
          key: `${recipe.id}:standard`,
          recipe,
          quality: 'standard',
          count: stdCount,
          unitPrice: recipe.sellPriceGold,
        });
      }
      if (qualCount > 0) {
        items.push({
          key: `${recipe.id}:quality`,
          recipe,
          quality: 'quality',
          count: qualCount,
          unitPrice: getQualityDeliPrice(recipe.id),
        });
      }
    }
    return items;
  }, [state.deliStock, state.qualityDeliStock]);

  const totalDeliItems = stockedShelfItems.reduce((sum, item) => sum + item.count, 0);

  const stdReadyRecipesCount = useMemo(
    () =>
      DELI_RECIPE_LIST.filter(
        (r) => getMaxCraftableForRecipe(state.products, state.qualityProducts, r, 'standard') >= 1,
      ).length,
    [state.products, state.qualityProducts],
  );

  const qualReadyRecipesCount = useMemo(
    () =>
      DELI_RECIPE_LIST.filter(
        (r) => getMaxCraftableForRecipe(state.products, state.qualityProducts, r, 'quality') >= 1,
      ).length,
    [state.products, state.qualityProducts],
  );

  const activeReadyCount =
    globalQuality === 'quality' ? qualReadyRecipesCount : stdReadyRecipesCount;

  const readyOrdersCount = useMemo(() => {
    const slots = state.deliOrders?.slots ?? [];
    return slots.filter(
      (slot) =>
        slot.order &&
        (canFulfillDeliOrderWithQuality(state, slot.order, 'standard') ||
          canFulfillDeliOrderWithQuality(state, slot.order, 'quality')),
    ).length;
  }, [state]);

  const visibleRecipes = useMemo(() => {
    const base =
      filterMode === 'all'
        ? [...DELI_RECIPE_LIST]
        : DELI_RECIPE_LIST.filter(
            (r) =>
              getMaxCraftableForRecipe(state.products, state.qualityProducts, r, globalQuality) >= 1,
          );
    return base.sort((a, b) => {
      const craftA = getMaxCraftableForRecipe(state.products, state.qualityProducts, a, globalQuality);
      const craftB = getMaxCraftableForRecipe(state.products, state.qualityProducts, b, globalQuality);
      if ((craftA > 0) !== (craftB > 0)) {
        return craftB > 0 ? 1 : -1;
      }
      if (craftA !== craftB) {
        return craftB - craftA;
      }
      const stockA =
        globalQuality === 'quality' ? state.qualityDeliStock[a.id] || 0 : state.deliStock[a.id] || 0;
      const stockB =
        globalQuality === 'quality' ? state.qualityDeliStock[b.id] || 0 : state.deliStock[b.id] || 0;
      if ((stockA > 0) !== (stockB > 0)) {
        return stockB > 0 ? 1 : -1;
      }
      return 0;
    });
  }, [filterMode, state.products, state.qualityProducts, state.deliStock, state.qualityDeliStock, globalQuality]);

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* 1. Deli Counter Hero */}
      <section className="game-wood-frame relative rounded-3xl overflow-hidden">
        <div className="relative h-[116px] sm:h-[164px] w-full overflow-hidden">
          <GameImage
            src={FARM_ASSETS.deliCounter}
            alt={`${GAME_BRAND.name} Şarküteri tezgahı`}
            eager
            className="w-full h-full"
            fallbackLabel="Çiftlik Şarküterisi"
          />
          <WarmWindowLights active={themeMode === 'night'} variant="building" />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#1F140A]/90 via-[#281A0E]/30 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 px-4 pb-2.5 sm:px-6 sm:pb-3.5 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold text-[#FCE7B2]">
                Katma Değerli İşleme Tezgahı
              </p>
              <h1 className="font-display text-xl sm:text-3xl font-bold text-white leading-tight [text-wrap:balance]">
                Çiftlik Şarküterisi
              </h1>
            </div>
            <p className="text-xs font-mono font-semibold text-[#FDE68A] tabular-nums">
              {stdReadyRecipesCount + qualReadyRecipesCount > 0
                ? `${activeReadyCount} hazır tarif · ${totalDeliItems} vitrinde`
                : `${totalDeliItems} vitrinde`}
            </p>
          </div>
        </div>

        <div className="p-3.5 sm:px-6 sm:py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 border-t border-white/15 bg-black/25">
          <p className="text-xs sm:text-sm text-[#FFF4DC]/90 leading-snug max-w-xl">
            Ham çiftlik ürünlerini peynir, tereyağı, bal kavanozu ve sucuğa dönüştürüp tezgâh
            vitrininde sergileyerek daha yüksek fiyata sat.
          </p>

          {totalDeliItems > 0 ? (
            <button
              type="button"
              onClick={sellAllDeliProducts}
              className="game-btn-gold min-h-[42px] px-4 py-2 rounded-2xl text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
            >
              <CoinMedallion className="w-4 h-4 shrink-0" />
              <span className="tabular-nums">
                Tezgahı Sat (+{metrics.deliTotalValueGold.toLocaleString('tr-TR')} Altın)
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setActiveTab(TabId.WAREHOUSE)}
              className="min-h-[40px] px-3.5 py-2 rounded-2xl bg-black/35 hover:bg-black/50 border border-white/25 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Package className="w-4 h-4" aria-hidden="true" />
              <span>Ambar Stoklarını Gör</span>
            </button>
          )}
        </div>
      </section>

      {/* 2. Live Wooden Display Shelf / Vitrine */}
      <section
        aria-label="Şarküteri Vitrini"
        className="deli-wood-cabinet rounded-3xl border-2 overflow-hidden"
      >
        {stockedShelfItems.length === 0 ? (
          <div className="px-4 py-3 sm:px-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Store className="w-4 h-4 text-[#FDE68A] shrink-0" aria-hidden="true" />
              <span className="font-display text-sm sm:text-base font-bold text-[#FFF8EB]">
                Ahşap Tezgâh Vitrini
              </span>
              <span className="text-xs text-[#F5DEC0]/85 hidden sm:inline">
                · Üretim yaptıkça bu rafa dizilir
              </span>
            </div>
            <span className="text-xs font-semibold text-[#FDE68A]/90">Vitrin boş</span>
          </div>
        ) : (
          <>
            <div className="px-4 pt-3.5 pb-2.5 sm:px-5 sm:pt-4 flex flex-wrap items-center justify-between gap-2 border-b border-white/10">
              <div className="flex items-center gap-2 min-w-0">
                <Store className="w-4 h-4 text-[#FDE68A] shrink-0" aria-hidden="true" />
                <h2 className="font-display text-base sm:text-lg font-bold text-[#FFF8EB] truncate">
                  Ahşap Tezgâh Vitrini
                </h2>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#F5DEC0] tabular-nums">
                <span>
                  {stockedShelfItems.length} çeşit · {totalDeliItems} adet
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-bold text-[#FDE68A]">
                  {metrics.deliTotalValueGold.toLocaleString('tr-TR')} Altın
                </span>
              </div>
            </div>

            <div className="p-3.5 sm:p-5">
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
                {stockedShelfItems.map((item) => {
                  const pulse = craftPulseMap[item.key];
                  const isQuality = item.quality === 'quality';
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => handleShelfItemClick(item)}
                      className={`relative text-left rounded-2xl border p-2.5 sm:p-3 transition-transform active:scale-[0.98] hover:-translate-y-0.5 min-h-[76px] flex items-center gap-2.5 ${
                        isQuality ? 'deli-shelf-tray-quality' : 'deli-shelf-tray'
                      } ${pulse ? 'animate-deli-shelf-arrive' : ''}`}
                    >
                      <div className="relative shrink-0">
                        <DeliEmblem recipeId={item.recipe.id} className="w-10 h-10" />
                        {isQuality && (
                          <span
                            title="Kaliteli Ürün"
                            className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-[#D97706] text-white border border-[#FEF3C7] flex items-center justify-center shadow-xs"
                          >
                            <Award className="w-3 h-3" aria-hidden="true" />
                          </span>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-[#1B2A1E] truncate">
                          {item.recipe.name}
                        </p>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] tabular-nums">
                          <span className="font-mono font-bold text-[#1F7A4C]">
                            ×{item.count}
                          </span>
                          <span aria-hidden="true" className="text-[#8A775D]">
                            ·
                          </span>
                          <span
                            className={`font-semibold truncate ${
                              isQuality ? 'text-[#8A5600]' : 'text-[#5A6B5C]'
                            }`}
                          >
                            {isQuality ? 'Kaliteli' : 'Normal'}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-[10px] font-semibold text-[#6B5A42] tabular-nums">
                          {item.unitPrice} Altın/adet
                        </p>
                      </div>

                      {pulse && (
                        <span
                          key={`shelf-add-${pulse.pulseId}`}
                          aria-hidden="true"
                          className="pointer-events-none absolute -top-2 right-2 px-1.5 py-0.5 rounded-md bg-[#1F7A4C] text-white font-mono text-[11px] font-bold shadow-sm tabular-nums animate-deli-stock-rise"
                        >
                          +{pulse.added}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Wooden Shelf Plank Ledge */}
              <div aria-hidden="true" className="deli-wood-plank h-3.5 rounded-xl" />
            </div>
          </div>
          </>
        )}
      </section>

      {/* Mobile Section Switcher (keeps both sections in DOM for desktop & SSR) */}
      <div
        role="tablist"
        aria-label="Şarküteri bölümleri"
        className="lg:hidden grid grid-cols-2 gap-1 p-1 game-tab-tray rounded-2xl"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mobileSection === 'craft'}
          onClick={() => setMobileSection('craft')}
          className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold transition-all tabular-nums ${
            mobileSection === 'craft'
              ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
              : 'text-[#4F6151] hover:text-[#1B2A1E]'
          }`}
        >
          Üretim Tezgahı ({activeReadyCount} hazır)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileSection === 'orders'}
          onClick={() => setMobileSection('orders')}
          className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-bold transition-all tabular-nums ${
            mobileSection === 'orders'
              ? 'bg-[#FFFDF8] text-[#8A5600] shadow-xs'
              : 'text-[#4F6151] hover:text-[#1B2A1E]'
          }`}
        >
          Köy Siparişleri (
          {readyOrdersCount > 0
            ? `${readyOrdersCount} Hazır`
            : `${deliOrderStatus.completedToday}/${deliOrderStatus.maxDailyOrders}`}
          )
        </button>
      </div>

      {/* 2b. Village Deli Orders (+15% Bonus Gold + XP + Optional Feed) */}
      <section
        aria-label="Köy Siparişleri"
        className={`game-panel rounded-3xl p-4 sm:p-5 space-y-3.5 ${
          mobileSection === 'orders' ? 'block' : 'hidden lg:block'
        }`}
      >
        {(() => {
          const slots = state.deliOrders?.slots ?? [];
          const rerollMins = Math.floor(deliOrderStatus.rerollCooldownRemainingSeconds / 60);
          const rerollSecs = deliOrderStatus.rerollCooldownRemainingSeconds % 60;
          const rerollClock = `${rerollMins}:${String(rerollSecs).padStart(2, '0')}`;

          return (
            <>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-[#EEE6D5]">
                <div className="flex items-start gap-3">
                  <span className="w-10 h-10 rounded-2xl bg-[#FEF3C7] border border-[#EED083] text-[#8A5600] flex items-center justify-center shrink-0">
                    <Truck className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-base sm:text-lg font-bold text-[#1B2A1E]">
                        Köy Siparişleri
                      </h2>
                      <span className="font-mono text-[11px] font-bold text-[#1F7A4C] bg-[#E1F2E7] border border-[#B8DFC6] px-2 py-0.5 rounded-lg tabular-nums">
                        +{Math.round((DELI_ORDER_CONFIG.orderBonusMultiplier - 1) * 100)}% Altın Bonusu
                      </span>
                    </div>
                    <p className="text-xs text-[#5A6B5C]">
                      Günlük teslimat: {deliOrderStatus.completedToday}/{deliOrderStatus.maxDailyOrders}{' '}
                      · Teslimat ekstra altın ve Çiftçi XP kazandırır.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={rerollDeliOrders}
                  disabled={!deliOrderStatus.canReroll}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#EFF5EB] disabled:bg-[#F3F5EE] disabled:text-[#6B7B6D] text-xs font-semibold text-[#1B2A1E] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 tabular-nums transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#1F7A4C]" aria-hidden="true" />
                  <span>
                    {deliOrderStatus.rerollCooldownRemainingSeconds > 0
                      ? `Yenile (${rerollClock})`
                      : 'Siparişleri Yenile'}
                  </span>
                </button>
              </div>

              {deliOrderStatus.dailyLimitReached ? (
                <div className="rounded-2xl border border-[#B8DFC6] bg-[#EEF8F1] px-4 py-3 text-xs font-semibold text-[#1F7A4C]">
                  Bugünkü {deliOrderStatus.maxDailyOrders} bonus köy siparişi hakkının tamamı
                  kullanıldı. Yarın yeni siparişler açılacak; normal şarküteri satışın sınırsız
                  devam eder.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {slots.map((slot) => {
                    const order = slot.order;
                    if (!order) {
                      const remainingSec = slot.cooldownUntil
                        ? Math.max(0, Math.ceil((slot.cooldownUntil - uiClockNow) / 1000))
                        : 0;
                      const mins = Math.floor(remainingSec / 60);
                      const secs = remainingSec % 60;
                      return (
                        <div
                          key={`order-slot-${slot.slotIndex}`}
                          className="rounded-2xl border border-[#E4D3B1] bg-[#FAFBF7] p-4 flex flex-col items-center justify-center text-center gap-1.5 min-h-[144px]"
                        >
                          <Clock className="w-5 h-5 text-[#8A5600]" aria-hidden="true" />
                          <p className="text-xs font-bold text-[#1B2A1E]">
                            Yeni Köy Siparişi Hazırlanıyor
                          </p>
                          <p className="font-mono text-sm font-bold text-[#8A5600] tabular-nums">
                            {mins}:{String(secs).padStart(2, '0')}
                          </p>
                        </div>
                      );
                    }

                    const canStd = canFulfillDeliOrderWithQuality(state, order, 'standard');
                    const canQual = canFulfillDeliOrderWithQuality(state, order, 'quality');
                    const hasAnyQualStock = order.requirements.some(
                      (req) => (state.qualityDeliStock[req.recipeId] || 0) > 0,
                    );
                    const preferredQuality: ProductQuality =
                      orderQualities[slot.slotIndex] ?? (canQual && !canStd ? 'quality' : 'standard');
                    const canFulfillSelected =
                      preferredQuality === 'quality' ? canQual : canStd;
                    const payout = getDeliOrderPayoutGold(order, preferredQuality);

                    const rawPool =
                      preferredQuality === 'quality' ? state.qualityProducts : state.products;
                    const stockPool =
                      preferredQuality === 'quality' ? state.qualityDeliStock : state.deliStock;
                    const missingReqs = order.requirements
                      .map((req) => ({
                        recipeId: req.recipeId,
                        need: Math.max(0, req.amount - (stockPool[req.recipeId] || 0)),
                      }))
                      .filter((item) => item.need > 0);
                    const totalMissingUnits = missingReqs.reduce((s, item) => s + item.need, 0);
                    const neededRawByProduct = new Map<ProductId, number>();
                    for (const missing of missingReqs) {
                      const recipe = DELI_RECIPES[missing.recipeId];
                      neededRawByProduct.set(
                        recipe.inputProductId,
                        (neededRawByProduct.get(recipe.inputProductId) || 0) +
                          recipe.inputAmount * missing.need,
                      );
                    }
                    const canCraftAllMissing =
                      missingReqs.length > 0 &&
                      Array.from(neededRawByProduct.entries()).every(
                        ([prodId, reqAmt]) => (rawPool[prodId] || 0) >= reqAmt,
                      );

                    return (
                      <article
                        key={order.id}
                        className={`game-panel-soft rounded-2xl p-3.5 flex flex-col justify-between gap-3 ${
                          canFulfillSelected
                            ? '!border-[#72B88E]'
                            : ''
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[11px] font-semibold text-[#8A5600]">
                                Sipariş #{slot.slotIndex + 1}
                              </p>
                              <h3 className="font-display text-sm sm:text-base font-bold text-[#1B2A1E] truncate">
                                {order.customerTitle}
                              </h3>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="font-mono text-sm font-bold text-[#1F7A4C] tabular-nums">
                                +{payout.finalGold.toLocaleString('tr-TR')} Altın
                              </p>
                              <p className="text-[10px] text-[#6B5A42] font-mono tabular-nums">
                                ({payout.baseGold} + {payout.bonusGold} bonus)
                              </p>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            {order.requirements.map((req) => {
                              const recipe = DELI_RECIPES[req.recipeId];
                              const have = stockPool[req.recipeId] || 0;
                              const enough = have >= req.amount;
                              return (
                                <div
                                  key={req.recipeId}
                                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E8E2D2] bg-white px-2.5 py-1.5"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <DeliEmblem recipeId={req.recipeId} className="w-7 h-7 shrink-0" />
                                    <span className="text-xs font-semibold text-[#1B2A1E] truncate">
                                      {preferredQuality === 'quality' ? 'Kaliteli ' : ''}
                                      {recipe.name}
                                    </span>
                                  </div>
                                  <span
                                    className={`font-mono text-xs font-bold tabular-nums shrink-0 ${
                                      enough ? 'text-[#1F7A4C]' : 'text-[#B45309]'
                                    }`}
                                  >
                                    {have}/{req.amount}
                                  </span>
                                </div>
                              );
                            })}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] tabular-nums">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-md bg-[#E1F2E7] text-[#1F7A4C] font-mono font-bold">
                                +{order.rewardXp} XP
                              </span>
                              {order.rewardFeed > 0 && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FEF3C7] text-[#8A5600] font-mono font-bold">
                                  <Wheat className="w-3 h-3" aria-hidden="true" />
                                  +{order.rewardFeed} Yem
                                </span>
                              )}
                            </div>

                            {hasAnyQualStock && (
                              <div className="inline-flex rounded-lg p-0.5 bg-[#E5ECD9] border border-[#D2DEC5]">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOrderQualities((prev) => ({
                                      ...prev,
                                      [slot.slotIndex]: 'standard',
                                    }))
                                  }
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                                    preferredQuality === 'standard'
                                      ? 'bg-white text-[#1B2A1E]'
                                      : 'text-[#4F6151]'
                                  }`}
                                >
                                  Normal
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setOrderQualities((prev) => ({
                                      ...prev,
                                      [slot.slotIndex]: 'quality',
                                    }))
                                  }
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                                    preferredQuality === 'quality'
                                      ? 'bg-white text-[#8A5600]'
                                      : 'text-[#4F6151]'
                                  }`}
                                >
                                  Kaliteli
                                </button>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          {!canFulfillSelected && canCraftAllMissing && (
                            <button
                              type="button"
                              onClick={() => {
                                const craftedEntries: Array<{
                                  recipeId: DeliProductId;
                                  quality: ProductQuality;
                                  batches: number;
                                }> = [];
                                for (const item of missingReqs) {
                                  if (craftDeliProduct(item.recipeId, item.need, preferredQuality)) {
                                    craftedEntries.push({
                                      recipeId: item.recipeId,
                                      quality: preferredQuality,
                                      batches: item.need,
                                    });
                                  }
                                }
                                if (craftedEntries.length > 0) {
                                  triggerCraftFeedback(craftedEntries);
                                }
                              }}
                              className="min-h-[38px] w-full px-3.5 py-1.5 rounded-xl border border-[#DFAF3E] bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#7A4D00] text-xs font-bold inline-flex items-center justify-center gap-1.5 tabular-nums transition-colors"
                            >
                              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Malzemeden Hazırla (+{totalMissingUnits})</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => fulfillDeliOrder(slot.slotIndex, preferredQuality)}
                            disabled={!canFulfillSelected}
                            className="game-btn-green min-h-[40px] w-full px-3.5 py-2 rounded-xl disabled:!bg-[#EAEFE4] disabled:!bg-none disabled:!border-[#D2DAC8] disabled:text-[#6B7B6D] disabled:!shadow-none text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 tabular-nums transition-all"
                          >
                            <Truck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {canFulfillSelected
                                ? `Teslim Et (+${payout.finalGold.toLocaleString('tr-TR')} Altın)`
                                : 'Stok Eksik'}
                            </span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          );
        })()}
      </section>

      {/* 3. Workbench Controls + 4. Recipe Cards */}
      <div className={mobileSection === 'craft' ? 'space-y-4' : 'hidden lg:block space-y-4'}>
      <section
        aria-label="Şarküteri Üretim Kontrolleri"
        className="game-panel rounded-2xl p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          {/* Global Quality Mode Switch */}
          <div
            role="group"
            aria-label="Üretim kalitesi seçimi"
            className="grid grid-cols-2 gap-1 p-1 game-tab-tray rounded-xl"
          >
            <button
              type="button"
              onClick={() => handleGlobalQualitySwitch('standard')}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap tabular-nums ${
                globalQuality === 'standard'
                  ? 'bg-[#FFFDF8] text-[#1B2A1E] shadow-xs'
                  : 'text-[#4F6151] hover:text-[#1B2A1E]'
              }`}
            >
              Normal ({stdReadyRecipesCount} hazır)
            </button>
            <button
              type="button"
              onClick={() => handleGlobalQualitySwitch('quality')}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap tabular-nums ${
                globalQuality === 'quality'
                  ? 'bg-[#FFFDF8] text-[#8A5600] shadow-xs'
                  : 'text-[#4F6151] hover:text-[#1B2A1E]'
              }`}
            >
              Kaliteli ({qualReadyRecipesCount} hazır)
            </button>
          </div>

          {/* Ready Recipes Filter */}
          <div
            role="group"
            aria-label="Tarif filtresi"
            className="grid grid-cols-2 gap-1 p-1 game-tab-tray rounded-xl"
          >
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap tabular-nums ${
                filterMode === 'all'
                  ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
                  : 'text-[#4F6151] hover:text-[#1B2A1E]'
              }`}
            >
              Tüm Tarifler ({DELI_RECIPE_LIST.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('craftable')}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap tabular-nums ${
                filterMode === 'craftable'
                  ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
                  : 'text-[#4F6151] hover:text-[#1B2A1E]'
              }`}
            >
              Üretilebilir ({activeReadyCount})
            </button>
          </div>
        </div>

        {/* Safe Batch Craft Entry Button (never crafts blindly on 1 click) */}
        <button
          type="button"
          onClick={() => setBatchModalOpen(true)}
          disabled={stdReadyRecipesCount === 0 && qualReadyRecipesCount === 0}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#273829] hover:bg-[#1B2A1E] disabled:bg-[#CBD5C5] disabled:text-[#5A6B5C] shadow-[0_2px_0_0_#131D14] disabled:shadow-none active:translate-y-[1px] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0 tabular-nums"
        >
          <Layers className="w-4 h-4" aria-hidden="true" />
          <span>
            {activeReadyCount > 0
              ? `Toplu Üretim Seç (${activeReadyCount} hazır)`
              : stdReadyRecipesCount + qualReadyRecipesCount > 0
                ? 'Toplu Üretim Seç'
                : 'Hazır Tarif Yok'}
          </span>
        </button>
      </section>

      {/* 4. Deli Recipe Cards */}
      {visibleRecipes.length === 0 ? (
        <div className="bg-[#FFFDF8] rounded-3xl border border-[#E4D3B1] shadow-[0_4px_0_0_#E3D7BF] p-6 text-center space-y-3">
          <p className="text-sm font-semibold text-[#1B2A1E]">
            {globalQuality === 'quality' ? 'Kaliteli' : 'Normal'} üretim için şu an hazır tarif
            bulunmuyor.
          </p>
          <p className="text-xs text-[#5A6B5C] max-w-md mx-auto">
            Ham ürünlerin birikmesini bekleyebilir veya tüm tarifleri açarak hangi malzemenin
            eksik olduğunu görebilirsin.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1F7A4C] hover:bg-[#19633D] text-white text-xs font-semibold"
            >
              Tüm Tarifleri Göster
            </button>
            {globalQuality === 'quality' && stdReadyRecipesCount > 0 && (
              <button
                type="button"
                onClick={() => handleGlobalQualitySwitch('standard')}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D4DEC8] bg-white hover:bg-[#EFF5EB] text-[#1B2A1E] text-xs font-semibold tabular-nums"
              >
                Normal Tariflere Geç ({stdReadyRecipesCount} hazır)
              </button>
            )}
            {globalQuality === 'standard' && qualReadyRecipesCount > 0 && (
              <button
                type="button"
                onClick={() => handleGlobalQualitySwitch('quality')}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E5D3A7] bg-[#FFF7E8] hover:bg-[#FEF3C7] text-[#8A5600] text-xs font-semibold tabular-nums"
              >
                Kaliteli Tariflere Geç ({qualReadyRecipesCount} hazır)
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visibleRecipes.map((recipe) => (
            <DeliRecipeCard
              key={recipe.id}
              recipe={recipe}
              globalQuality={globalQuality}
              qualitySyncTick={qualitySyncTick}
              focusedPulse={focusedRecipeId === recipe.id}
              craftPulseMap={craftPulseMap}
              animatingLockKeys={animatingLockKeys}
              onCraftTriggered={handleCardCraft}
            />
          ))}
        </div>
      )}
      </div>

      {/* Batch Craft Modal with Explicit Selection + Confirmation */}
      <BatchCraftModal
        open={batchModalOpen}
        initialQuality={
          activeReadyCount > 0
            ? globalQuality
            : qualReadyRecipesCount > 0
              ? 'quality'
              : 'standard'
        }
        onClose={() => setBatchModalOpen(false)}
        onCraftCompleted={triggerCraftFeedback}
      />
    </div>
  );
};
