import React, { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Coins,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { CoinMedallion, THEME_PALETTE } from './farmTheme';
import { ProgressSubNav } from './ProgressSubNav';

function formatGold(value: number): string {
  return value.toLocaleString('tr-TR');
}

function formatSignedGold(value: number): string {
  if (value > 0) return `+${value.toLocaleString('tr-TR')}`;
  if (value < 0) return value.toLocaleString('tr-TR');
  return '0';
}

export const EconomyStatsView: React.FC = () => {
  const { economySummary, themeMode } = useGame();
  const palette = THEME_PALETTE[themeMode];

  const days = economySummary.days;
  const [selectedIdx, setSelectedIdx] = useState<number>(() => Math.max(0, days.length - 1));
  const safeSelectedIdx = Math.min(Math.max(0, selectedIdx), Math.max(0, days.length - 1));
  const selectedDay = days[safeSelectedIdx];

  const chartModel = useMemo(() => {
    const svgW = 640;
    const svgH = 240;
    const padL = 48;
    const padR = 16;
    const padT = 18;
    const padB = 34;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;

    const maxPositive = Math.max(
      100,
      ...days.map((d) => Math.max(d.income, d.expense, d.net)),
    );
    const minNegative = Math.min(0, ...days.map((d) => d.net));
    const range = Math.max(100, maxPositive - minNegative);

    const valueToY = (val: number) => padT + ((maxPositive - val) / range) * plotH;
    const zeroY = valueToY(0);

    const slotW = plotW / Math.max(1, days.length);
    const barW = Math.min(18, Math.max(10, slotW * 0.24));
    const barGap = 4;

    const gridTicks = [maxPositive, Math.round(maxPositive / 2), 0];
    if (minNegative < -10) {
      gridTicks.push(minNegative);
    }

    const points = days.map((d, i) => {
      const centerX = padL + slotW * (i + 0.5);
      const incomeTopY = valueToY(d.income);
      const incomeH = Math.max(0, zeroY - incomeTopY);
      const expenseTopY = valueToY(d.expense);
      const expenseH = Math.max(0, zeroY - expenseTopY);
      const netY = valueToY(d.net);

      return {
        day: d,
        index: i,
        centerX,
        incomeX: centerX - barW - barGap / 2,
        incomeY: incomeTopY,
        incomeH,
        expenseX: centerX + barGap / 2,
        expenseY: expenseTopY,
        expenseH,
        barW,
        netY,
      };
    });

    const netPath = points
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.centerX.toFixed(1)} ${p.netY.toFixed(1)}`)
      .join(' ');

    return {
      svgW,
      svgH,
      padL,
      padR,
      padT,
      padB,
      zeroY,
      slotW,
      gridTicks,
      valueToY,
      points,
      netPath,
    };
  }, [days]);

  return (
    <div className="space-y-6">
      <ProgressSubNav />

      {/* Header */}
      <section className="game-panel rounded-3xl p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#E1F2E7] border border-[#B8DFC6] text-[#1F7A4C] flex items-center justify-center shrink-0">
              <BarChart3 className="w-6 h-6" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#1B2A1E]">
                Ekonomi İstatistikleri (Son 7 Gün)
              </h1>
              <p className="mt-0.5 text-sm text-[#5A6B5C]">
                Gerçek altın gelir-gider hareketlerin günlük bazda kaydedilir. Kayıt bulunmayan günler
                sıfır olarak gösterilir.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold shrink-0">
            <span className="inline-flex items-center gap-1.5 text-[#1B2A1E]">
              <span
                className="w-3 h-3 rounded-xs inline-block"
                style={{ backgroundColor: palette.chartIncome }}
              />
              Gelir
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#1B2A1E]">
              <span
                className="w-3 h-3 rounded-xs inline-block"
                style={{ backgroundColor: palette.chartExpense }}
              />
              Gider
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#1B2A1E]">
              <span
                className="w-3 h-1 rounded-full inline-block"
                style={{ backgroundColor: palette.chartNet }}
              />
              Net Kazanç
            </span>
          </div>
        </div>

        {/* Selected Day Inspection Pill */}
        {selectedDay && (
          <div className="mt-4 rounded-2xl border border-[#D7E0CB] bg-[#F5F8F0] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#1B2A1E]">
              {selectedDay.fullLabel}
              {!selectedDay.hasData && (
                <span className="ml-2 font-normal text-[#5A6B5C]">(Bu gün için kayıtlı işlem yok)</span>
              )}
            </span>
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 font-mono font-bold tabular-nums">
              <span style={{ color: palette.chartIncome }}>
                Gelir: +{formatGold(selectedDay.income)}
              </span>
              <span style={{ color: palette.chartExpense }}>
                Gider: -{formatGold(selectedDay.expense)}
              </span>
              <span style={{ color: palette.chartNet }}>
                Net: {formatSignedGold(selectedDay.net)} Altın
              </span>
            </div>
          </div>
        )}

        {/* Responsive Grouped-Bar + Net Trend SVG Chart */}
        <div className="mt-4 w-full">
          <svg
            viewBox={`0 0 ${chartModel.svgW} ${chartModel.svgH}`}
            className="w-full h-auto max-h-[280px] select-none overflow-visible"
            role="img"
            aria-label="Son 7 günlük altın gelir, gider ve net kazanç grafiği"
          >
            {/* Horizontal grid lines */}
            {chartModel.gridTicks.map((tick, idx) => {
              const y = chartModel.valueToY(tick);
              const isZero = tick === 0;
              return (
                <g key={`${tick}-${idx}`}>
                  <line
                    x1={chartModel.padL}
                    y1={y}
                    x2={chartModel.svgW - chartModel.padR}
                    y2={y}
                    stroke={palette.chartGrid}
                    strokeWidth={isZero ? 1.5 : 1}
                    strokeDasharray={isZero ? undefined : '3 3'}
                  />
                  <text
                    x={chartModel.padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10"
                    fill={palette.chartAxisText}
                    className="font-mono"
                  >
                    {tick.toLocaleString('tr-TR')}
                  </text>
                </g>
              );
            })}

            {/* Day columns (clickable for mobile/desktop inspection) */}
            {chartModel.points.map((pt) => {
              const isSelected = pt.index === safeSelectedIdx;
              return (
                <g
                  key={pt.day.dateKey}
                  className="cursor-pointer"
                  onClick={() => setSelectedIdx(pt.index)}
                >
                  {/* Selection highlight band */}
                  <rect
                    x={pt.centerX - chartModel.slotW * 0.44}
                    y={chartModel.padT}
                    width={chartModel.slotW * 0.88}
                    height={chartModel.svgH - chartModel.padT - chartModel.padB}
                    rx="8"
                    fill={isSelected ? palette.chartGrid : 'transparent'}
                    opacity={isSelected ? 0.55 : 0}
                  />

                  {/* Income bar */}
                  <rect
                    x={pt.incomeX}
                    y={pt.incomeH > 0 ? pt.incomeY : chartModel.zeroY - 2}
                    width={pt.barW}
                    height={pt.incomeH > 0 ? Math.max(3, pt.incomeH) : 2}
                    rx="4"
                    fill={palette.chartIncome}
                    opacity={pt.day.hasData ? 0.92 : 0.25}
                  />

                  {/* Expense bar */}
                  <rect
                    x={pt.expenseX}
                    y={pt.expenseH > 0 ? pt.expenseY : chartModel.zeroY - 2}
                    width={pt.barW}
                    height={pt.expenseH > 0 ? Math.max(3, pt.expenseH) : 2}
                    rx="4"
                    fill={palette.chartExpense}
                    opacity={pt.day.hasData ? 0.92 : 0.25}
                  />

                  {/* Day label */}
                  <text
                    x={pt.centerX}
                    y={chartModel.svgH - 12}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight={isSelected ? '700' : '500'}
                    fill={palette.chartAxisText}
                  >
                    {pt.day.shortLabel}
                  </text>
                </g>
              );
            })}

            {/* Net Profit Trend Line & Dots */}
            <path
              d={chartModel.netPath}
              fill="none"
              stroke={palette.chartNet}
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {chartModel.points.map((pt) => (
              <circle
                key={`net-${pt.day.dateKey}`}
                cx={pt.centerX}
                cy={pt.netY}
                r={pt.index === safeSelectedIdx ? 5 : 3.5}
                fill={palette.chartNet}
                stroke={themeMode === 'night' ? '#151E3B' : '#FFFDF8'}
                strokeWidth="1.5"
                className="cursor-pointer"
                onClick={() => setSelectedIdx(pt.index)}
              />
            ))}
          </svg>
        </div>

        {/* Mobile-friendly quick day tap pills */}
        <div className="mt-2 grid grid-cols-7 gap-1">
          {days.map((d, idx) => {
            const active = idx === safeSelectedIdx;
            return (
              <button
                key={d.dateKey}
                type="button"
                onClick={() => setSelectedIdx(idx)}
                className={`min-h-[34px] px-1 py-1 rounded-lg text-[11px] font-medium transition-colors truncate ${
                  active
                    ? 'bg-[#E1F2E7] text-[#1F7A4C] font-bold'
                    : 'text-[#5A6B5C] hover:bg-[#EFF5EB]'
                }`}
              >
                {d.shortLabel}
              </button>
            );
          })}
        </div>

        {!economySummary.hasAnyData && (
          <p className="mt-3 text-xs text-[#5A6B5C] bg-[#F5F8F0] border border-[#D7E0CB] rounded-xl px-3.5 py-2.5">
            Henüz son 7 gün içinde kaydedilmiş altın işlemi bulunmuyor. Hayvan alımı, yem alımı,
            ürün veya şarküteri satışı yaptıkça gerçek verilerin burada anlık olarak görünecek.
          </p>
        )}
      </section>

      {/* 3 Totals Summary Cards */}
      <section
        aria-label="7 günlük ekonomi özeti"
        className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-4"
      >
        <div className="game-panel rounded-2xl p-4 !border-[#72B88E]">
          <div className="flex items-center justify-between text-xs font-semibold text-[#3C5C43]">
            <span>7 Günlük Toplam Gelir</span>
            <span className="w-7 h-7 rounded-xl bg-[#E1F2E7] border border-[#B8DFC6] flex items-center justify-center shrink-0">
              <TrendingUp className="w-4 h-4 text-[#1F7A4C]" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#1F7A4C] tabular-nums inline-flex items-center gap-1.5">
            <CoinMedallion className="w-4 h-4 shrink-0" />
            <span>+{formatGold(economySummary.totalIncome)}</span>
          </p>
          <p className="mt-1 text-xs text-[#5A6B5C]">Satışlar, görev/başarım ve reklam destekleri</p>
        </div>

        <div className="game-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#6F532A]">
            <span>7 Günlük Toplam Gider</span>
            <span className="w-7 h-7 rounded-xl bg-[#FDEFD9] border border-[#EED09D] flex items-center justify-center shrink-0">
              <TrendingDown className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#B45309] tabular-nums inline-flex items-center gap-1.5">
            <CoinMedallion className="w-4 h-4 shrink-0" />
            <span>-{formatGold(economySummary.totalExpense)}</span>
          </p>
          <p className="mt-1 text-xs text-[#5A6B5C]">Yem, hayvan, bakım ve tesis yatırımları</p>
        </div>

        <div className="game-panel rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-[#4F6151]">
            <span>7 Günlük Net Kazanç</span>
            <span className="w-7 h-7 rounded-xl bg-[#EFF4EA] border border-[#D7E0CB] flex items-center justify-center shrink-0">
              {economySummary.totalNet >= 0 ? (
                <ArrowUpRight className="w-4 h-4 text-[#1F7A4C]" aria-hidden="true" />
              ) : (
                <ArrowDownRight className="w-4 h-4 text-[#B42318]" aria-hidden="true" />
              )}
            </span>
          </div>
          <p
            className={`mt-2 font-mono text-2xl font-bold tabular-nums inline-flex items-center gap-1.5 ${
              economySummary.totalNet >= 0 ? 'text-[#1F7A4C]' : 'text-[#B42318]'
            }`}
          >
            <CoinMedallion className="w-4 h-4 shrink-0" />
            <span>{formatSignedGold(economySummary.totalNet)}</span>
          </p>
          <p className="mt-1 text-xs text-[#5A6B5C]">Son 7 gün gelir - gider farkı</p>
        </div>
      </section>

      {/* Top Income & Top Expense Activities */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <section className="game-panel rounded-3xl p-5">
          <h2 className="font-display text-lg font-bold text-[#1B2A1E]">
            En Fazla Gelir Sağlayan Faaliyetler
          </h2>
          <p className="text-xs text-[#5A6B5C] mt-0.5">
            Son 7 gündeki gerçek gelir kaynaklarının dağılımı
          </p>

          {economySummary.topIncomeCategories.length === 0 ? (
            <p className="mt-4 text-sm text-[#5A6B5C]">Henüz kaydedilmiş gelir faaliyeti yok.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {economySummary.topIncomeCategories.map((item) => (
                <li key={item.category}>
                  <div className="flex items-center justify-between text-xs font-semibold mb-1 gap-2">
                    <span className="text-[#1B2A1E] truncate">{item.label}</span>
                    <span className="font-mono text-[#1F7A4C] tabular-nums shrink-0">
                      +{formatGold(item.amount)} Altın (%{item.sharePercent})
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#E5ECD9] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width] duration-300"
                      style={{
                        width: `${Math.max(4, item.sharePercent)}%`,
                        backgroundColor: palette.chartIncome,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="game-panel rounded-3xl p-5">
          <h2 className="font-display text-lg font-bold text-[#1B2A1E]">
            En Fazla Altın Harcanan Faaliyetler
          </h2>
          <p className="text-xs text-[#5A6B5C] mt-0.5">
            Son 7 gündeki gerçek harcama kalemlerinin dağılımı
          </p>

          {economySummary.topExpenseCategories.length === 0 ? (
            <p className="mt-4 text-sm text-[#5A6B5C]">Henüz kaydedilmiş harcama faaliyeti yok.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {economySummary.topExpenseCategories.map((item) => (
                <li key={item.category}>
                  <div className="flex items-center justify-between text-xs font-semibold mb-1 gap-2">
                    <span className="text-[#1B2A1E] truncate">{item.label}</span>
                    <span className="font-mono text-[#B45309] tabular-nums shrink-0">
                      -{formatGold(item.amount)} Altın (%{item.sharePercent})
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#E5ECD9] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-[width] duration-300"
                      style={{
                        width: `${Math.max(4, item.sharePercent)}%`,
                        backgroundColor: palette.chartExpense,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
