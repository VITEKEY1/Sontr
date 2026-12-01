import React from 'react';
import { Clock, Play } from 'lucide-react';
import { useGame } from '../context/GameContext';
import { MAX_AD_ARTIFACT_THRESHOLD } from '../economy/adCollection';
import { formatAdCooldown } from '../economy/rewardedAds';
import { TabId } from '../types/game';
import { CoinMedallion } from './farmTheme';

interface FreeGoldAdCardProps {
  hideCollectionLink?: boolean;
}

export const FreeGoldAdCard: React.FC<FreeGoldAdCardProps> = ({
  hideCollectionLink = false,
}) => {
  const {
    rewardedAdStatus,
    adAvailability,
    adBusy,
    watchRewardedAd,
    nextAdArtifact,
    adArtifacts,
    effectiveTotalAdWatched,
    setActiveTab,
  } = useGame();

  const {
    remainingDaily,
    maxDaily,
    cooldownRemainingSeconds,
    nextRewardGold,
    farmerLevel,
    canWatch,
    blockReason,
  } = rewardedAdStatus;

  const isButtonDisabled = !canWatch || !adAvailability.ready || adBusy;
  const lifetimeWatched = effectiveTotalAdWatched;
  const unlockedArtifactsCount = adArtifacts.filter((item) => item.unlocked).length;

  let statusText = `Hazır · İzle ve +${nextRewardGold} Altın kazan`;
  if (!adAvailability.ready) {
    statusText = 'Reklam şu anda hazır değil';
  } else if (blockReason === 'daily_limit') {
    statusText = "Bugünkü 3 hak doldu · 00:00'da yenilenir";
  } else if (blockReason === 'cooldown') {
    statusText = `Sonraki reklam: ${formatAdCooldown(cooldownRemainingSeconds)}`;
  }

  let buttonLabel = `Reklam İzle (+${nextRewardGold} Altın)`;
  if (adBusy) {
    buttonLabel = 'Reklam Oynatılıyor...';
  } else if (!adAvailability.ready) {
    buttonLabel = 'Reklam Hazır Değil';
  } else if (blockReason === 'daily_limit') {
    buttonLabel = 'Günlük Hak Doldu';
  } else if (blockReason === 'cooldown') {
    buttonLabel = `Bekle (${formatAdCooldown(cooldownRemainingSeconds)})`;
  }

  if (adAvailability.mode === 'unavailable') {
    return (
      <section
        aria-label="Ücretsiz Altın Ödüllü Reklam"
        className="game-panel-soft rounded-2xl px-4 py-3.5 sm:px-5 space-y-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <h2 className="font-display text-base font-bold text-[#1B2A1E]">
              Ücretsiz Altın
            </h2>
            <span className="px-2 py-0.5 rounded-lg bg-[#EFF4EA] border border-[#DECFA9] text-[11px] font-semibold text-[#4F6151]">
              Reklam Hazır Değil
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
            <span className="text-[#5A6B5C]">
              Kalan Günlük Hak:{' '}
              <strong className="font-mono text-[#1B2A1E]">{`${remainingDaily} / ${maxDaily}`}</strong>
            </span>
            {!hideCollectionLink && (
              <button
                type="button"
                onClick={() => setActiveTab(TabId.PROFILE)}
                className="font-semibold text-[#1F7A4C] hover:underline whitespace-nowrap"
              >
                Koleksiyon
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5A6B5C]">
          <span>
            {nextAdArtifact ? (
              <>
                Çiftlik Evleri · Sonraki:{' '}
                <strong className="text-[#1B2A1E]">{nextAdArtifact.artifact.name}</strong> (
                <span className="font-mono tabular-nums">
                  {`${nextAdArtifact.currentAds} / ${nextAdArtifact.requiredAds}`}
                </span>
                )
              </>
            ) : (
              <>
                Çiftlik Evleri ·{' '}
                <strong className="text-[#1F7A4C]">
                  {`${unlockedArtifactsCount} / ${adArtifacts.length} Ev Tamamlandı`}
                </strong>
              </>
            )}
          </span>
          <span className="font-mono text-[11px] font-semibold text-[#7A4D00] tabular-nums">
            Ödül: +{nextRewardGold} Altın (Sv.{farmerLevel})
          </span>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Ücretsiz Altın Ödüllü Reklam"
      className="game-panel rounded-3xl p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-bold text-[#1B2A1E]">
              Ücretsiz Altın
            </h2>
            <span className="px-2 py-0.5 rounded-lg bg-[#EFF4EA] border border-[#DECFA9] text-[11px] font-semibold text-[#4F6151]">
              İsteğe Bağlı
            </span>
            {adAvailability.isDevMock && (
              <span className="px-2 py-0.5 rounded-lg bg-[#FEF3C7] border border-[#E6C775] text-[11px] font-semibold text-[#8A5600]">
                Test Modu
              </span>
            )}
          </div>
          <p className="mt-1 text-xs sm:text-sm text-[#5A6B5C] leading-relaxed">
            Kısa bir ödüllü video izleyerek çiftlik bütçene{' '}
            <strong className="font-mono text-[#7A4D00]">
              +{nextRewardGold} Altın
            </strong>{' '}
            (Sv.{farmerLevel}) ekleyebilirsin.
          </p>
        </div>

        <div className="game-coin-badge px-3.5 py-2 rounded-2xl inline-flex items-center gap-2 self-start sm:self-center shrink-0">
          <CoinMedallion className="w-4 h-4 shrink-0" />
          <span className="font-mono text-sm font-bold text-[#6F4300] tabular-nums">
            +{nextRewardGold} Altın
          </span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl border border-[#E5ECD9] bg-[#FAFBF7] px-3.5 py-2.5 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#5A6B5C]">Kalan Günlük Hak</span>
          <span className="font-mono text-sm font-bold text-[#1B2A1E] tabular-nums">
            {`${remainingDaily} / ${maxDaily}`}
          </span>
        </div>

        <div className="rounded-2xl border border-[#E5ECD9] bg-[#FAFBF7] px-3.5 py-2.5 flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#5A6B5C] inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#5A6B5C]" aria-hidden="true" />
            <span>Sonraki Reklam</span>
          </span>
          <span className="font-mono text-xs sm:text-sm font-bold text-[#1B2A1E] tabular-nums text-right">
            {!adAvailability.ready
              ? 'Hazır değil'
              : blockReason === 'daily_limit'
                ? "00:00'da yenilenir"
                : cooldownRemainingSeconds > 0
                  ? formatAdCooldown(cooldownRemainingSeconds)
                  : 'Hazır'}
          </span>
        </div>
      </div>

      {/* Çiftlik Evleri Koleksiyonu İlerleme Bilgisi */}
      <div className="mt-3 rounded-2xl border border-[#E5ECD9] bg-[#FAFBF7] px-3.5 py-2.5 space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#4F6151] min-w-0">
            {nextAdArtifact ? (
              <>
                Çiftlik Evleri · Sonraki:{' '}
                <strong className="text-[#1B2A1E]">{nextAdArtifact.artifact.name}</strong>
              </>
            ) : (
              <>
                Çiftlik Evleri Koleksiyonu ·{' '}
                <strong className="text-[#1F7A4C]">
                  {`${unlockedArtifactsCount} / ${adArtifacts.length} Ev Tamamlandı`}
                </strong>
              </>
            )}
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <span className="font-mono font-bold text-[#1B2A1E] tabular-nums">
              {nextAdArtifact
                ? `${nextAdArtifact.currentAds} / ${nextAdArtifact.requiredAds}`
                : `${lifetimeWatched} / ${MAX_AD_ARTIFACT_THRESHOLD}`}
            </span>
            {!hideCollectionLink && (
              <button
                type="button"
                onClick={() => setActiveTab(TabId.PROFILE)}
                className="text-xs font-semibold text-[#1F7A4C] hover:underline whitespace-nowrap"
              >
                Koleksiyon
              </button>
            )}
          </div>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#E5ECD9] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#1F7A4C] transition-[width] duration-300"
            style={{ width: `${nextAdArtifact ? nextAdArtifact.percent : 100}%` }}
          />
        </div>
      </div>

      <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-[#E8EEE1]">
        <p className="text-xs text-[#5A6B5C] leading-relaxed">{statusText}</p>

        <button
          type="button"
          onClick={() => void watchRewardedAd()}
          disabled={isButtonDisabled}
          className="game-btn-gold min-h-[44px] px-4 py-2.5 rounded-xl disabled:!bg-[#CBD5C5] disabled:!bg-none disabled:!border-[#B8C4B0] disabled:text-[#5A6B5C] disabled:!shadow-none text-white text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-all shrink-0"
        >
          <Play className="w-4 h-4" aria-hidden="true" />
          <span>{buttonLabel}</span>
        </button>
      </div>

      <p className="mt-2.5 text-[11px] text-[#5A6B5C] leading-relaxed">
        Reklam tamamlanmadan kapatılırsa veya yüklenemezse ödül verilmez ve günlük hakkın eksilmez.
        XP, görev veya başarım ilerlemesi sağlamaz.
      </p>
    </section>
  );
};
