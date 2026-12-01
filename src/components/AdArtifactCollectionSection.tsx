import React, { Suspense } from 'react';
import { CheckCircle2, Home, Lock } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { MAX_AD_ARTIFACT_THRESHOLD } from '../economy/adCollection';
import { TabId } from '../types/game';
import { AdArtifactThumbnail } from './FarmArtifactVisuals';

const DevArtifactTesterLazy =
  typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV
    ? React.lazy(() =>
        import('./DevArtifactTester').then((mod) => ({ default: mod.DevArtifactTester })),
      )
    : null;

interface AdArtifactCollectionSectionProps {
  variant?: 'card' | 'embedded';
  onAfterNavigateHome?: () => void;
}

export const AdArtifactCollectionSection: React.FC<AdArtifactCollectionSectionProps> = ({
  variant = 'card',
  onAfterNavigateHome,
}) => {
  const {
    adArtifacts,
    equippedAdEstate,
    equipAdArtifact,
    unequipAdArtifact,
    effectiveTotalAdWatched,
    themeMode,
    setActiveTab,
  } = useGame();

  const lifetimeWatched = effectiveTotalAdWatched;
  const unlockedHousesCount = adArtifacts.filter((item) => item.unlocked).length;
  const collectionPercent = Math.min(
    100,
    Math.round((lifetimeWatched / MAX_AD_ARTIFACT_THRESHOLD) * 100),
  );

  const handleViewOnFarm = () => {
    setActiveTab(TabId.HOME);
    onAfterNavigateHome?.();
  };

  return (
    <section
      aria-label="Çiftlik Evleri Koleksiyonu"
      className={
        variant === 'card'
          ? 'game-panel rounded-3xl p-5 sm:p-6 space-y-4'
          : 'space-y-4'
      }
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1B2A1E]">
            Çiftlik Evleri Koleksiyonu
          </h2>
          <p className="text-xs text-[#5A6B5C] mt-0.5 leading-relaxed">
            Yalnızca başarıyla tamamlanan ödüllü reklamlarla kalıcı olarak açılır. Tamamen
            kozmetiktir; açtığın köy evlerinden büyük konaklara kadar dilediğin çiftlik evini
            seçip ana sahnede kullanabilir veya istediğin zaman Klasik Çiftliğe dönebilirsin.
          </p>
        </div>
        <div className="text-left sm:text-right shrink-0">
          <p className="font-mono text-sm font-bold text-[#1F7A4C] tabular-nums">
            {`${unlockedHousesCount} / ${adArtifacts.length} Ev Açıldı`}
          </p>
          <p className="font-mono text-xs text-[#5A6B5C] tabular-nums">
            {`Toplam Reklam: ${lifetimeWatched} / ${MAX_AD_ARTIFACT_THRESHOLD}`}
          </p>
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="h-2.5 w-full rounded-full bg-[#E5ECD9] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#1F7A4C] transition-[width] duration-300"
            style={{ width: `${collectionPercent}%` }}
          />
        </div>

        <div className="rounded-2xl border border-[#DCE4D2] bg-[#FAFBF7] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-[#E1F2E7] border border-[#9FD3B1] text-[#1F7A4C] flex items-center justify-center shrink-0">
              <Home className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
            <p className="text-[#4F6151] min-w-0 truncate">
              Aktif Çiftlik Evi:{' '}
              <strong className="text-[#1B2A1E]">
                {equippedAdEstate ? equippedAdEstate.name : 'Klasik Çiftlik'}
              </strong>
              {equippedAdEstate && (
                <span className="text-[#5A6B5C] font-medium">
                  {` · ${equippedAdEstate.architectureRegion}`}
                </span>
              )}
            </p>
          </div>

          {equippedAdEstate ? (
            <button
              type="button"
              onClick={() => unequipAdArtifact('estate')}
              className="min-h-[32px] px-3 py-1 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#1F7A4C] whitespace-nowrap transition-colors"
            >
              Klasik Çiftliğe Dön
            </button>
          ) : (
            <span className="font-mono text-[11px] font-semibold text-[#4F6151] tabular-nums">
              Varsayılan Tema Etkin
            </span>
          )}
        </div>
      </div>

      {DevArtifactTesterLazy && (
        <Suspense fallback={null}>
          <DevArtifactTesterLazy />
        </Suspense>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {adArtifacts.map((item) => {
          const { definition, unlocked, equipped, progress, remaining, percent } = item;

          return (
            <article
              key={definition.id}
              data-house-card={definition.id}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                equipped
                  ? 'bg-[#EEF8F1] border-[#9FD3B1] shadow-[0_3px_0_0_#CCE4D4]'
                  : unlocked
                    ? 'bg-[#FFFDF8] border-[#D7E0CB] shadow-[0_3px_0_0_#DCE4D2]'
                    : 'bg-[#F8F9F4] border-[#D8DFCF]'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="relative shrink-0">
                  <AdArtifactThumbnail
                    artifactId={definition.id}
                    themeMode={themeMode}
                    alt={definition.name}
                    className={`w-24 h-14 sm:w-28 sm:h-16 ${!unlocked ? 'opacity-65 grayscale-[35%]' : ''}`}
                  />
                  {!unlocked && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-xl bg-black/30 flex items-center justify-center"
                    >
                      <Lock className="w-4 h-4 text-white drop-shadow-xs" />
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-sm sm:text-base font-bold text-[#1B2A1E] leading-snug">
                    {definition.name}
                  </h3>
                  <p className="text-[11px] font-semibold text-[#6F5829] mt-0.5">
                    {definition.architectureRegion}
                  </p>
                  <p className="text-xs text-[#5A6B5C] mt-1 leading-snug">
                    {definition.description}
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between gap-2 text-xs tabular-nums">
                  <span className="font-mono font-semibold text-[#4F6151]">
                    {`${progress} / ${definition.requiredAds} reklam`}
                  </span>
                  {unlocked ? (
                    <span className="font-semibold text-[#1F7A4C]">
                      {equipped ? 'Çiftlikte Etkin' : 'Kalıcı Açıldı'}
                    </span>
                  ) : (
                    <span className="font-medium text-[#667668]">
                      {`${remaining} reklam kaldı`}
                    </span>
                  )}
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#E5ECD9] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ${
                      unlocked ? 'bg-[#1F7A4C]' : 'bg-[#94A88B]'
                    }`}
                    style={{ width: `${percent}%` }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  {!unlocked ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#667668] whitespace-nowrap">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{`${definition.requiredAds} Reklamda Açılır`}</span>
                    </span>
                  ) : equipped ? (
                    <>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1F7A4C] whitespace-nowrap mr-auto">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        <span>Etkin Ev</span>
                      </span>
                      <button
                        type="button"
                        onClick={handleViewOnFarm}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-[#E1F2E7] hover:bg-[#D2EBD9] text-xs font-semibold text-[#1F7A4C] whitespace-nowrap transition-colors"
                      >
                        Çiftlikte Gör
                      </button>
                      <button
                        type="button"
                        onClick={() => unequipAdArtifact('estate')}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[#9FD3B1] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#1F7A4C] whitespace-nowrap"
                      >
                        Klasik Çiftliğe Dön
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => equipAdArtifact(definition.id)}
                      className="min-h-[36px] px-4 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all bg-[#1F7A4C] hover:bg-[#19633D] shadow-[0_2px_0_0_#134E30] active:scale-[0.98] text-white"
                    >
                      Evi Seç
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
