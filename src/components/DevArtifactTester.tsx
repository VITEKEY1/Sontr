import React from 'react';
import { Eye, FlaskConical, RotateCcw } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { getAdArtifactById } from '../economy/adCollection';
import { DEV_ARTIFACT_TEST_THRESHOLDS } from '../economy/devArtifactSandbox';
import { TabId } from '../types/game';

export const DevArtifactTester: React.FC = () => {
  const {
    state,
    devArtifactSandbox,
    toggleDevArtifactSandbox,
    setDevArtifactSandboxAds,
    setActiveTab,
  } = useGame();

  const isActive = Boolean(devArtifactSandbox?.active);
  const realTotalWatched = Math.max(0, Math.floor(state.adRewards?.totalWatched ?? 0));
  const simulatedWatched = devArtifactSandbox?.simulatedTotalWatched ?? realTotalWatched;

  return (
    <div
      data-dev-artifact-tester="true"
      className="rounded-2xl border border-dashed border-[#EED083] bg-[#FEF9E3] p-4 space-y-3"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-[#FEF3C7] border border-[#F2D58B] text-[#7A4D00] flex items-center justify-center shrink-0">
            <FlaskConical className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#7A4D00]">
              Geliştirici Koleksiyon Testi (Yalnızca DEV · RAM)
            </p>
            <p className="text-[11px] text-[#6F5829] leading-snug mt-0.5">
              Gerçek kaydı, altını, DP’yi, günlük reklam hakkını ve ayarları değiştirmez. Sayfa
              yenilenince sıfırlanır.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => toggleDevArtifactSandbox(!isActive)}
          className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all shrink-0 ${
            isActive
              ? 'bg-[#8A5600] text-white hover:bg-[#6E4500]'
              : 'bg-white border border-[#EED083] text-[#7A4D00] hover:bg-[#FDF6E8]'
          }`}
        >
          {isActive ? 'Test Modundan Çık' : 'Test Modunu Aç'}
        </button>
      </div>

      {isActive && (
        <div className="pt-2.5 border-t border-[#EED083] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6F5829]">
            <span>
              Gerçek Kayıt:{' '}
              <strong className="font-mono tabular-nums text-[#7A4D00]">
                {`${realTotalWatched} reklam`}
              </strong>
            </span>
            <span>
              Geçici Simülasyon:{' '}
              <strong className="font-mono tabular-nums text-[#1F7A4C]">
                {`${simulatedWatched} reklam`}
              </strong>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {DEV_ARTIFACT_TEST_THRESHOLDS.map((threshold) => {
              const selected = simulatedWatched === threshold;
              return (
                <button
                  key={threshold}
                  type="button"
                  onClick={() => setDevArtifactSandboxAds(threshold)}
                  className={`min-h-[34px] px-3 py-1 rounded-xl font-mono text-xs font-bold tabular-nums transition-all ${
                    selected
                      ? 'bg-[#1F7A4C] text-white shadow-[0_2px_0_0_#134E30]'
                      : 'bg-white border border-[#EED083] text-[#7A4D00] hover:bg-[#FDF6E8]'
                  }`}
                >
                  {threshold === 0 ? '0 (Sıfırla)' : `${threshold} Reklam`}
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setDevArtifactSandboxAds(0)}
              className="min-h-[34px] px-2.5 py-1 rounded-xl bg-white border border-[#EED083] text-[#7A4D00] hover:bg-[#FDF6E8] text-xs font-semibold inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Temizle</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab(TabId.HOME)}
              className="min-h-[34px] px-3 py-1 rounded-xl bg-[#1F7A4C] hover:bg-[#19633D] text-white text-xs font-semibold inline-flex items-center gap-1.5 ml-auto"
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Ana Çiftlikte Gör</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const DevArtifactHomeBanner: React.FC = () => {
  const { devArtifactSandbox, toggleDevArtifactSandbox, setActiveTab } = useGame();

  if (!devArtifactSandbox?.active) {
    return null;
  }

  const estate = getAdArtifactById(devArtifactSandbox.collection.equippedEstateId);
  const estateName = estate?.name ?? 'Klasik Çiftlik';
  const unlockedCount = devArtifactSandbox.collection.unlockedIds.length;

  return (
    <div
      data-dev-artifact-banner="true"
      className="rounded-2xl border border-dashed border-[#EED083] bg-[#FEF9E3] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <FlaskConical className="w-4 h-4 text-[#7A4D00] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-xs text-[#7A4D00] min-w-0">
          <p className="font-bold">
            {`DEV Ev Önizleme Modu (${devArtifactSandbox.simulatedTotalWatched} reklam simüle ediliyor)`}
          </p>
          <p className="text-[11px] text-[#6F5829] truncate mt-0.5">
            {`Aktif Ev: ${estateName}${estate ? ` (${estate.architectureRegion})` : ''} · Açık Ev: ${unlockedCount}/10`}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab(TabId.PROFILE)}
          className="min-h-[32px] px-3 py-1 rounded-xl bg-white border border-[#EED083] text-[#7A4D00] hover:bg-[#FDF6E8] text-xs font-semibold whitespace-nowrap"
        >
          Koleksiyona Dön
        </button>
        <button
          type="button"
          onClick={() => toggleDevArtifactSandbox(false)}
          className="min-h-[32px] px-3 py-1 rounded-xl bg-[#8A5600] hover:bg-[#6E4500] text-white text-xs font-semibold whitespace-nowrap"
        >
          Testten Çık
        </button>
      </div>
    </div>
  );
};
