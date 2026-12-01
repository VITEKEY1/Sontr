import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Sparkles, X } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { AdArtifactCollectionSection } from './AdArtifactCollectionSection';
import { AdArtifactThumbnail } from './FarmArtifactVisuals';
import { FreeGoldAdCard } from './FreeGoldAdCard';
import { ArtifactCollectionEmblem } from './farmTheme';

interface ArtifactCollectionModalProps {
  open: boolean;
  onClose: () => void;
}

export const ArtifactCollectionModal: React.FC<ArtifactCollectionModalProps> = ({
  open,
  onClose,
}) => {
  const { adArtifacts, nextAdArtifact, themeMode } = useGame();

  useEffect(() => {
    if (!open || typeof document === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const unlockedCount = adArtifacts.filter((item) => item.unlocked).length;

  const modalContent = (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4 pb-safe"
      role="dialog"
      aria-modal="true"
      aria-labelledby="artifact-collection-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-3xl max-h-[90dvh] game-panel rounded-t-3xl sm:rounded-3xl border-b-0 sm:border-b-2 flex flex-col overflow-hidden shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Sticky Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-[#E5ECD9] bg-[#FAFBF7] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FEF3C7] border border-[#DFAF3E] flex items-center justify-center shrink-0">
              <ArtifactCollectionEmblem className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="artifact-collection-modal-title"
                className="font-display text-base sm:text-lg font-bold text-[#1B2A1E] truncate"
              >
                Çiftlik Evleri Koleksiyonu
              </h2>
              <p className="font-mono text-[11px] font-semibold text-[#1F7A4C] tabular-nums">
                {`${unlockedCount} / ${adArtifacts.length} Ev Açıldı`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Koleksiyon penceresini kapat"
            className="min-w-[40px] min-h-[40px] rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#EFF5EB] text-[#4F6151] hover:text-[#1B2A1E] flex items-center justify-center shrink-0 transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Next House Spotlight */}
          {nextAdArtifact ? (
            <section
              aria-label="Sıradaki Çiftlik Evi"
              className="rounded-2xl border border-[#DFAF3E] bg-gradient-to-r from-[#FFFDF7] to-[#FEF7DF] p-3.5 sm:p-4 flex items-start gap-3.5"
            >
              <AdArtifactThumbnail
                artifactId={nextAdArtifact.artifact.id}
                themeMode={themeMode}
                alt={nextAdArtifact.artifact.name}
                className="w-24 h-14 sm:w-28 sm:h-16 shrink-0"
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#8A5600]">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{`Sıradaki Çiftlik Evi · ${nextAdArtifact.artifact.architectureRegion}`}</span>
                  </span>
                  <span className="font-mono text-xs font-bold text-[#1F7A4C] tabular-nums">
                    {`${nextAdArtifact.currentAds} / ${nextAdArtifact.requiredAds} reklam`}
                  </span>
                </div>
                <h3 className="font-display text-sm sm:text-base font-bold text-[#1B2A1E] leading-snug">
                  {nextAdArtifact.artifact.name}
                </h3>
                <p className="text-xs text-[#5A6B5C] leading-snug">
                  {nextAdArtifact.artifact.description}
                </p>
                <div className="space-y-1 pt-0.5">
                  <div className="h-2 w-full rounded-full bg-[#E5ECD9] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#1F7A4C] transition-[width] duration-300"
                      style={{ width: `${nextAdArtifact.percent}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-medium text-[#8A5600] tabular-nums">
                    {`Kilidi açmak için ${nextAdArtifact.remainingAds} reklam kaldı`}
                  </p>
                </div>
              </div>
            </section>
          ) : (
            <section
              aria-label="Koleksiyon Tamamlandı"
              className="rounded-2xl border border-[#9FD3B1] bg-[#EEF8F1] px-4 py-3 flex items-center justify-between gap-3"
            >
              <div>
                <p className="font-display text-sm font-bold text-[#1F7A4C]">
                  Tüm Çiftlik Evleri Açıldı
                </p>
                <p className="text-xs text-[#4F6151] mt-0.5">
                  Koleksiyondaki tüm köy evlerini, konakları ve büyük çiftlik sarayını istediğin zaman
                  ana sahnede kullanabilirsin.
                </p>
              </div>
              <span className="font-mono text-xs font-bold text-[#1F7A4C] shrink-0 tabular-nums">
                {`${unlockedCount} / ${adArtifacts.length}`}
              </span>
            </section>
          )}

          {/* Existing Rewarded Ad System */}
          <FreeGoldAdCard hideCollectionLink />

          {/* Full Houses Collection & Equip Controls */}
          <div className="pt-1 border-t border-[#E5ECD9]">
            <AdArtifactCollectionSection variant="embedded" onAfterNavigateHome={onClose} />
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') {
    return modalContent;
  }

  return createPortal(modalContent, document.body);
};
