import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  Download,
  Gift,
  Lock,
  RotateCcw,
  Sparkles,
  Upload,
  User,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import {
  createInitialFarmerState,
  getAllAvailableCosmetics,
  getEquippedDecorationIds,
  getRewardForLevel,
} from '../economy/farmerProfile';
import { FarmerCosmeticKind } from '../types/game';
import { AdArtifactCollectionSection } from './AdArtifactCollectionSection';
import { CosmeticIcon } from './FarmerVisuals';
import { ProgressSubNav } from './ProgressSubNav';
import { CoinMedallion } from './farmTheme';

const KIND_TABS: { id: 'all' | FarmerCosmeticKind; label: string }[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'title', label: 'Unvanlar' },
  { id: 'badge', label: 'Rozetler' },
  { id: 'sign', label: 'Tabelalar' },
  { id: 'decoration', label: 'Çiftlik Süsleri' },
];

interface FarmerProfileViewProps {
  onOpenReset?: () => void;
}

export const FarmerProfileView: React.FC<FarmerProfileViewProps> = ({ onOpenReset }) => {
  const {
    state,
    farmerProgress,
    equippedTitle,
    equippedBadge,
    equippedSign,
    equippedDecorations,
    equipCosmetic,
    unequipCosmetic,
    exportSaveJson,
    importSaveJson,
  } = useGame();

  const [kindFilter, setKindFilter] = useState<'all' | FarmerCosmeticKind>('all');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const farmer = state.farmer || createInitialFarmerState();
  const unlockedSet = new Set(farmer.unlockedCosmeticIds);
  const equippedDecorationSet = new Set(getEquippedDecorationIds(farmer));

  const nextLevel = farmerProgress.level + 1;
  const nextReward = useMemo(() => getRewardForLevel(nextLevel), [nextLevel]);

  const allCosmetics = useMemo(
    () => getAllAvailableCosmetics(farmerProgress.level),
    [farmerProgress.level],
  );

  const filteredCosmetics = useMemo(
    () =>
      kindFilter === 'all'
        ? allCosmetics
        : allCosmetics.filter((item) => item.kind === kindFilter),
    [allCosmetics, kindFilter],
  );

  const roadmapLevels = useMemo(() => {
    const levels: number[] = [];
    for (let lvl = 2; lvl <= 15; lvl++) {
      levels.push(lvl);
    }
    if (farmerProgress.level >= 15) {
      for (let lvl = 16; lvl <= farmerProgress.level + 3; lvl++) {
        levels.push(lvl);
      }
    }
    return levels;
  }, [farmerProgress.level]);

  const isCosmeticEquipped = (id: string) =>
    farmer.equippedTitleId === id ||
    farmer.equippedBadgeId === id ||
    farmer.equippedSignId === id ||
    equippedDecorationSet.has(id);

  return (
    <div className="space-y-6">
      <ProgressSubNav />

      {/* Farmer Profile Overview Card */}
      <section className="game-panel rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-[#FFF4C8] to-[#FDE38F] border border-[#DFAF3E] shadow-[0_3px_0_0_#CE9E30] flex flex-col items-center justify-center shrink-0">
              <User className="w-5 h-5 text-[#8A5600]" aria-hidden="true" />
              <span className="font-mono text-xs font-bold text-[#6F4300] leading-none mt-0.5">
                Sv.{farmerProgress.level}
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-bold text-[#1B2A1E]">
                  Çiftçi Profili
                </h1>
                {equippedBadge && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#8A5600] bg-[#FEF3C7] border border-[#F2D58B] px-2 py-0.5 rounded-lg">
                    <CosmeticIcon iconKey={equippedBadge.iconKey} className="w-3.5 h-3.5" />
                    <span>{equippedBadge.name}</span>
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-sm text-[#5A6B5C]">
                Etkin Unvan:{' '}
                <strong className="text-[#1B2A1E]">
                  {equippedTitle?.name || 'Yeni Çiftçi'}
                </strong>{' '}
                · Tabela: <span className="text-[#1B2A1E]">{equippedSign?.name}</span>
                {equippedDecorations.length > 0
                  ? ` · Süsler: ${equippedDecorations.map((d) => d.name).join(', ')}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0 bg-[#F5F8F0] border border-[#D7E0CB] rounded-2xl px-3.5 py-2.5">
            <div>
              <p className="text-[11px] font-semibold text-[#5A6B5C]">Toplam XP</p>
              <p className="font-mono text-base sm:text-lg font-bold text-[#1F7A4C] tabular-nums">
                {farmerProgress.totalXp.toLocaleString('tr-TR')}
              </p>
            </div>
            <div className="border-l border-[#D7E0CB] pl-2.5 sm:pl-3">
              <p className="text-[11px] font-semibold text-[#5A6B5C]">Kalan XP</p>
              <p className="font-mono text-base sm:text-lg font-bold text-[#8A5600] tabular-nums">
                {farmerProgress.xpRemaining.toLocaleString('tr-TR')}
              </p>
            </div>
            <div className="border-l border-[#D7E0CB] pl-2.5 sm:pl-3">
              <p className="text-[11px] font-semibold text-[#5A6B5C]">Açılan Ödül</p>
              <p className="font-mono text-base sm:text-lg font-bold text-[#1B2A1E] tabular-nums">
                {farmer.unlockedCosmeticIds.length}
              </p>
            </div>
          </div>
        </div>

        {/* Horizontal Level Progress Bar */}
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#4F6151] mb-1.5 tabular-nums">
            <span>
              Seviye {farmerProgress.level} —{' '}
              {farmerProgress.currentLevelXp.toLocaleString('tr-TR')} /{' '}
              {farmerProgress.xpForNextLevel.toLocaleString('tr-TR')} XP
            </span>
            <span className="font-mono text-[#1F7A4C]">%{farmerProgress.percent}</span>
          </div>
          <div className="h-3 w-full rounded-full bg-[#E5ECD9] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#1F7A4C] transition-[width] duration-300"
              style={{ width: `${farmerProgress.percent}%` }}
            />
          </div>
        </div>
      </section>

      {/* Next Level Reward Preview Card */}
      <section className="rounded-3xl border border-[#DFAF3E] bg-gradient-to-r from-[#FFFDF7] to-[#FEF7DF] shadow-[0_4px_0_0_#E6D9B8] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-b from-[#FFF6D6] to-[#FDE7A2] border border-[#DFAF3E] text-[#8A5600] flex items-center justify-center shrink-0">
            <Gift className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#8A5600]">
              Bir Sonraki Seviye Ödülü · Seviye {nextLevel}
            </p>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#1B2A1E]">
              {nextReward.summary}
            </h2>
            <p className="text-xs text-[#5A6B5C] mt-0.5 tabular-nums">
              Seviye {nextLevel} için {farmerProgress.xpRemaining.toLocaleString('tr-TR')} XP kaldı.
              Seviye atlamak altın harcamaz.
            </p>
          </div>
        </div>

        <span className="game-coin-badge font-mono text-xs font-bold text-[#6F4300] px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 self-start sm:self-auto shrink-0 tabular-nums">
          <CoinMedallion className="w-4 h-4 shrink-0" />
          <span>+{nextReward.gold.toLocaleString('tr-TR')} Altın</span>
        </span>
      </section>

      {/* Cosmetics & Titles Customization */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1B2A1E]">
              Unvanlar, Rozetler ve Çiftlik Özelleştirme
            </h2>
            <p className="text-xs text-[#5A6B5C]">
              Seviye atlayarak kazandığın tabela ve süsleri çiftlik avlusunda hemen etkinleştir.
            </p>
          </div>

          <div className="flex flex-wrap gap-1 p-1 game-tab-tray rounded-2xl">
            {KIND_TABS.map((tab) => {
              const active = kindFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setKindFilter(tab.id)}
                  className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[#FFFDF8] text-[#1F7A4C] shadow-xs'
                      : 'text-[#4F6151] hover:text-[#1B2A1E]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredCosmetics.map((item) => {
            const isUnlocked = unlockedSet.has(item.id);
            const isEquipped = isCosmeticEquipped(item.id);
            const canUnequip = isEquipped && (item.kind === 'badge' || item.kind === 'decoration');

            const kindLabel =
              item.kind === 'title'
                ? 'Unvan'
                : item.kind === 'badge'
                  ? 'Rozet'
                  : item.kind === 'sign'
                    ? 'Tabela'
                    : 'Dekorasyon';

            return (
              <article
                key={item.id}
                className={`rounded-2xl p-4 flex items-center justify-between gap-3 transition-colors ${
                  isEquipped
                    ? 'game-panel !border-[#72B88E]'
                    : isUnlocked
                      ? 'game-panel'
                      : 'game-panel-soft opacity-85'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                      isUnlocked
                        ? 'bg-[#E1F2E7] border-[#B8DFC6] text-[#1F7A4C]'
                        : 'bg-[#EAEFE3] border-[#D2DAC8] text-[#6E7F70]'
                    }`}
                  >
                    <CosmeticIcon iconKey={item.iconKey} className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-display text-sm sm:text-base font-bold text-[#1B2A1E] truncate">
                        {item.name}
                      </h3>
                      <span className="text-[11px] font-medium text-[#5A6B5C] shrink-0">
                        {kindLabel}
                      </span>
                    </div>
                    <p className="text-xs text-[#5A6B5C] mt-0.5 leading-snug">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="shrink-0">
                  {!isUnlocked ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#667668] whitespace-nowrap">
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sv.{item.unlockLevel}</span>
                    </span>
                  ) : canUnequip ? (
                    <button
                      type="button"
                      onClick={() =>
                        unequipCosmetic(item.kind === 'decoration' ? item.id : item.kind)
                      }
                      className="min-h-[36px] px-3 py-1.5 rounded-xl border border-[#9FD3B1] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#1F7A4C] whitespace-nowrap"
                    >
                      {item.kind === 'decoration' ? 'Çiftlikte Gizle' : 'Kaldır'}
                    </button>
                  ) : isEquipped ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1F7A4C] whitespace-nowrap">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      <span>Etkin</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => equipCosmetic(item.id)}
                      className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#1F7A4C] hover:bg-[#19633D] shadow-[0_2px_0_0_#134E30] text-white text-xs font-semibold whitespace-nowrap transition-all"
                    >
                      {item.kind === 'decoration' ? 'Çiftlikte Göster' : 'Kullan'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Çiftlik Eserleri Koleksiyonu (Ödüllü Reklam Koleksiyonu - Tamamen Kozmetik) */}
      <AdArtifactCollectionSection />

      {/* Level Rewards Roadmap */}
      <section className="game-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1B2A1E]">
              Seviye Ödülleri Yolculuğu
            </h2>
            <p className="text-xs text-[#5A6B5C]">
              Her seviye atlayışında ödüller otomatik olarak bir kez verilir; 15. seviyeden sonra
              prestij ödülleri sonsuza kadar devam eder.
            </p>
          </div>
          <Sparkles className="w-5 h-5 text-[#C47F08] shrink-0" aria-hidden="true" />
        </div>

        <ul className="divide-y divide-[#EDF2E8]">
          {roadmapLevels.map((lvl) => {
            const reward = getRewardForLevel(lvl);
            const reached = farmerProgress.level >= lvl;
            const claimed = farmer.claimedRewards.includes(lvl);

            return (
              <li
                key={lvl}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`font-mono text-xs font-bold w-12 text-center py-1 rounded-lg border shrink-0 tabular-nums ${
                      reached
                        ? 'bg-[#E1F2E7] border-[#9FD3B1] text-[#1F7A4C]'
                        : 'bg-[#EFF2EA] border-[#D7E0CB] text-[#5A6B5C]'
                    }`}
                  >
                    Sv.{lvl}
                  </span>
                  <span className="text-xs sm:text-sm font-medium text-[#1B2A1E] truncate">
                    {reward.summary}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
                  {claimed ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1F7A4C]">
                      <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Alındı</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#5A6B5C]">
                      <Crown className="w-3.5 h-3.5 opacity-60" aria-hidden="true" />
                      <span>Kilitli</span>
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Kayıt Yönetimi ve Yedekleme */}
      <section
        aria-label="Kayıt Yönetimi ve Yedekleme"
        className="game-panel rounded-3xl p-5 sm:p-6 space-y-4"
      >
        <div>
          <h2 className="font-display text-lg font-bold text-[#1B2A1E]">
            Kayıt Yönetimi ve Yedekleme
          </h2>
          <p className="text-xs text-[#5A6B5C] mt-0.5 leading-relaxed">
            Çiftlik ilerlemeni JSON yedeği olarak cihazına indirebilir, daha önce aldığın bir yedeği
            geri yükleyebilir veya gerektiğinde çiftliği sıfırlayabilirsin.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) {
              return;
            }
            void file.text().then((text) => {
              importSaveJson(text);
            });
          }}
        />

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (typeof document === 'undefined' || typeof URL === 'undefined') {
                return;
              }
              const json = exportSaveJson();
              const blob = new Blob([json], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const datePart = new Date().toISOString().slice(0, 10);
              const link = document.createElement('a');
              link.href = url;
              link.download = `neseli-ciftlik-yedek-${datePart}.json`;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              URL.revokeObjectURL(url);
            }}
            className="game-btn-green min-h-[42px] px-4 py-2 rounded-xl text-white text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Kaydı İndir (JSON)</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-[#D7E0CB] bg-white hover:bg-[#EFF5EB] text-xs font-semibold text-[#1B2A1E] inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Upload className="w-4 h-4 text-[#1F7A4C]" aria-hidden="true" />
            <span>Yedek Yükle (.json)</span>
          </button>

          {onOpenReset && (
            <button
              type="button"
              onClick={onOpenReset}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E8A09A] bg-[#FEF3F2] hover:bg-[#FEE4E2] text-xs font-semibold text-[#B42318] inline-flex items-center gap-2 whitespace-nowrap sm:ml-auto"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>Çiftliği Sıfırla</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
};
