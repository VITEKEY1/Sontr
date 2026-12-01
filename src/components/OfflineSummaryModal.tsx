import React from 'react';
import { Clock, HeartHandshake, Package, Sparkles, Wheat, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useGame } from '../context/GameContext';
import { PRODUCT_CATALOG } from '../economy/config';
import { formatDuration } from '../economy/engine';
import { TabId } from '../types/game';
import { CoinMedallion, ProductEmblem } from './farmTheme';

export const OfflineSummaryModal: React.FC = () => {
  const { offlineSummary, dismissOfflineSummary, setActiveTab, navigateToHousing } = useGame();

  return (
    <AnimatePresence>
      {offlineSummary && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="offline-summary-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="game-panel w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 shadow-2xl max-h-[88vh] overflow-y-auto"
          >
            <div className="w-10 h-1 bg-[#C8B58D] rounded-full mx-auto mb-3 sm:hidden" aria-hidden="true" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-b from-[#E1F2E7] to-[#C8E7D3] border border-[#9FD3B1] text-[#1F7A4C] flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 id="offline-summary-title" className="font-display text-xl font-bold text-[#1B2A1E]">
                    Hoş Geldin, Çiftçi!
                  </h2>
                  <p className="text-xs text-[#5A6B5C] inline-flex items-center gap-1.5 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[#1F7A4C]" aria-hidden="true" />
                    <span>
                      Yokluğunda {formatDuration(offlineSummary.elapsedSeconds)} işlendi
                      {offlineSummary.cappedAtMax ? ' (6 sa sınırı)' : ''}
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={dismissOfflineSummary}
                aria-label="Özeti kapat"
                className="min-w-[40px] min-h-[40px] -mr-1 -mt-1 flex items-center justify-center rounded-xl text-[#5A6B5C] hover:bg-[#EFF4EA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Key Summary Counters */}
            <div className="mt-4 grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl border border-[#C9DEC9] bg-[#FAFDF9] p-3">
                <p className="text-[11px] font-semibold text-[#5A6B5C] flex items-center gap-1">
                  <Package className="w-3.5 h-3.5 text-[#1F7A4C]" aria-hidden="true" />
                  <span>Üretilen</span>
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-[#1F7A4C] tabular-nums">
                  +{offlineSummary.totalProduced}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E6D4B5] bg-[#FFFDF8] p-3">
                <p className="text-[11px] font-semibold text-[#6F532A] flex items-center gap-1">
                  <Wheat className="w-3.5 h-3.5 text-[#B45309]" aria-hidden="true" />
                  <span>Tüketilen Yem</span>
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-[#8A5600] tabular-nums">
                  {offlineSummary.feedConsumed.toFixed(1)}
                </p>
              </div>

              <div className="rounded-2xl border border-[#E5D3A7] bg-[#FEF9E3] p-3">
                <p className="text-[11px] font-semibold text-[#6F5829] flex items-center gap-1">
                  <CoinMedallion className="w-3.5 h-3.5 shrink-0" />
                  <span>Tahmini Değer</span>
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-[#7A4D00] tabular-nums">
                  +{offlineSummary.estimatedGoldValue.toLocaleString('tr-TR')}
                </p>
              </div>
            </div>

            {/* Produced Products Breakdown */}
            {offlineSummary.producedProducts.length > 0 && (
              <div className="mt-4 space-y-2">
                <p className="text-xs font-semibold text-[#4F6151]">Üretim Ambarına Eklenenler</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {offlineSummary.producedProducts.map((item) => {
                    const product = PRODUCT_CATALOG[item.productId];
                    const total = item.standard + item.quality;
                    return (
                      <div
                        key={item.productId}
                        className="rounded-2xl border border-[#D7E0CB] bg-[#FAFBF7] px-3 py-2 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ProductEmblem productId={item.productId} className="w-9 h-9 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#1B2A1E] truncate">
                              {product.name}
                            </p>
                            {item.quality > 0 && (
                              <p className="text-[11px] font-semibold text-[#1F7A4C] tabular-nums">
                                {item.quality} Kaliteli
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="font-mono text-sm font-bold text-[#1F7A4C] tabular-nums shrink-0">
                          +{total} {product.unit}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Offspring Growth Notice */}
            {offlineSummary.offspringCompleted > 0 && (
              <div className="mt-3 rounded-2xl border border-[#9FD3B1] bg-[#EEF8F1] px-3.5 py-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1F7A4C]">
                  <HeartHandshake className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    {offlineSummary.offspringCompleted} yavru büyümesini tamamladı ve çiftliğe katılmaya hazır!
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    dismissOfflineSummary();
                    navigateToHousing('all', 'breeding');
                  }}
                  className="text-xs font-bold text-[#1F7A4C] underline whitespace-nowrap shrink-0"
                >
                  Gör
                </button>
              </div>
            )}

            <div className="mt-5 flex flex-col-reverse sm:flex-row gap-2.5 sm:justify-end">
              {offlineSummary.totalProduced > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    dismissOfflineSummary();
                    setActiveTab(TabId.WAREHOUSE);
                  }}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-[#D4DEC8] bg-white hover:bg-[#EFF5EB] text-sm font-semibold text-[#1B2A1E] transition-colors whitespace-nowrap"
                >
                  Üretim Ambarına Git
                </button>
              )}
              <button
                type="button"
                onClick={dismissOfflineSummary}
                className="game-btn-green min-h-[44px] px-5 py-2.5 rounded-xl text-white text-sm font-semibold transition-all whitespace-nowrap"
              >
                Çiftliğe Dön
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
