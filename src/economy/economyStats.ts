import {
  DailyEconomyChartPoint,
  DailyEconomyRecord,
  EconomyCategory,
  EconomyCategoryTotal,
  EconomyStatsSummary,
  FarmGameState,
} from '../types/game';

export const ECONOMY_CATEGORY_LABELS: Record<EconomyCategory, string> = {
  product_sales: 'Ham Ürün Satışı',
  deli_sales: 'Şarküteri Satışı',
  quest_achievement_rewards: 'Görev & Başarım Ödülleri',
  animal_purchases: 'Hayvan Alımı',
  feed_purchases: 'Yem Alımı',
  facility_expansion: 'Tesis & Arazi Geliştirme',
  animal_care_breeding: 'Hayvan Seviyesi & Yetiştiricilik',
  ad_rewards: 'Ödüllü Reklam Desteği',
};

const MAX_LEDGER_DAYS = 14;
const MAX_RECORDED_TX_IDS = 40;

export function getLocalDateKey(timestamp: number = Date.now()): string {
  const d = new Date(timestamp);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLastNDaysKeys(count: number = 7, now: number = Date.now()): string[] {
  const base = new Date(now);
  base.setHours(12, 0, 0, 0);
  const keys: string[] = [];
  for (let offset = count - 1; offset >= 0; offset--) {
    const d = new Date(base);
    d.setDate(base.getDate() - offset);
    keys.push(getLocalDateKey(d.getTime()));
  }
  return keys;
}

function formatDayLabels(dateKey: string): { shortLabel: string; fullLabel: string } {
  const [y, m, d] = dateKey.split('-').map((n) => parseInt(n, 10));
  const date = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
  const shortLabel = date.toLocaleDateString('tr-TR', { weekday: 'short' });
  const fullLabel = date.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'short',
    weekday: 'short',
  });
  return { shortLabel, fullLabel };
}

export interface GoldTransactionInput {
  txId: string;
  amount: number;
  category: EconomyCategory;
  timestamp?: number;
}

export function pruneEconomyLedger(
  ledger: Record<string, DailyEconomyRecord>,
  now: number = Date.now(),
): Record<string, DailyEconomyRecord> {
  const keepKeys = new Set(getLastNDaysKeys(MAX_LEDGER_DAYS, now));
  const pruned: Record<string, DailyEconomyRecord> = {};
  for (const [key, rec] of Object.entries(ledger)) {
    if (keepKeys.has(key)) {
      pruned[key] = rec;
    }
  }
  return pruned;
}

export function recordGoldTransaction(
  state: FarmGameState,
  input: GoldTransactionInput,
): FarmGameState {
  const amount = Math.round(input.amount);
  if (!Number.isFinite(amount) || amount === 0) {
    return state;
  }

  const existingTxIds = state.recordedTxIds || [];
  if (input.txId && existingTxIds.includes(input.txId)) {
    return state;
  }

  const timestamp = input.timestamp ?? Date.now();
  const dateKey = getLocalDateKey(timestamp);
  const prevLedger = state.economyLedger || {};
  const existingDay: DailyEconomyRecord = prevLedger[dateKey] || {
    dateKey,
    income: 0,
    expense: 0,
    txCount: 0,
    incomeByCategory: {},
    expenseByCategory: {},
  };

  let nextDay: DailyEconomyRecord;
  if (amount > 0) {
    nextDay = {
      ...existingDay,
      income: existingDay.income + amount,
      txCount: existingDay.txCount + 1,
      incomeByCategory: {
        ...existingDay.incomeByCategory,
        [input.category]: (existingDay.incomeByCategory[input.category] || 0) + amount,
      },
    };
  } else {
    const absAmount = Math.abs(amount);
    nextDay = {
      ...existingDay,
      expense: existingDay.expense + absAmount,
      txCount: existingDay.txCount + 1,
      expenseByCategory: {
        ...existingDay.expenseByCategory,
        [input.category]: (existingDay.expenseByCategory[input.category] || 0) + absAmount,
      },
    };
  }

  const nextLedger = pruneEconomyLedger(
    {
      ...prevLedger,
      [dateKey]: nextDay,
    },
    timestamp,
  );

  const nextTxIds = input.txId
    ? [...existingTxIds, input.txId].slice(-MAX_RECORDED_TX_IDS)
    : existingTxIds;

  return {
    ...state,
    economyLedger: nextLedger,
    recordedTxIds: nextTxIds,
  };
}

function rankCategoryTotals(
  totalsMap: Partial<Record<EconomyCategory, number>>,
  grandTotal: number,
): EconomyCategoryTotal[] {
  return (Object.entries(totalsMap) as [EconomyCategory, number][])
    .filter(([, amount]) => amount > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([category, amount]) => ({
      category,
      label: ECONOMY_CATEGORY_LABELS[category] || category,
      amount,
      sharePercent: grandTotal > 0 ? Math.round((amount / grandTotal) * 100) : 0,
    }));
}

export function compute7DayEconomySummary(
  state: FarmGameState,
  now: number = Date.now(),
): EconomyStatsSummary {
  const keys = getLastNDaysKeys(7, now);
  const ledger = state.economyLedger || {};

  let totalIncome = 0;
  let totalExpense = 0;
  let hasAnyData = false;
  const incomeCatTotals: Partial<Record<EconomyCategory, number>> = {};
  const expenseCatTotals: Partial<Record<EconomyCategory, number>> = {};

  const days: DailyEconomyChartPoint[] = keys.map((dateKey) => {
    const rec = ledger[dateKey];
    const { shortLabel, fullLabel } = formatDayLabels(dateKey);
    if (!rec || rec.txCount <= 0) {
      return {
        dateKey,
        shortLabel,
        fullLabel,
        income: 0,
        expense: 0,
        net: 0,
        hasData: false,
      };
    }

    hasAnyData = true;
    totalIncome += rec.income;
    totalExpense += rec.expense;

    for (const [cat, val] of Object.entries(rec.incomeByCategory || {}) as [
      EconomyCategory,
      number,
    ][]) {
      if (val > 0) {
        incomeCatTotals[cat] = (incomeCatTotals[cat] || 0) + val;
      }
    }

    for (const [cat, val] of Object.entries(rec.expenseByCategory || {}) as [
      EconomyCategory,
      number,
    ][]) {
      if (val > 0) {
        expenseCatTotals[cat] = (expenseCatTotals[cat] || 0) + val;
      }
    }

    return {
      dateKey,
      shortLabel,
      fullLabel,
      income: rec.income,
      expense: rec.expense,
      net: rec.income - rec.expense,
      hasData: true,
    };
  });

  return {
    days,
    totalIncome,
    totalExpense,
    totalNet: totalIncome - totalExpense,
    topIncomeCategories: rankCategoryTotals(incomeCatTotals, totalIncome),
    topExpenseCategories: rankCategoryTotals(expenseCatTotals, totalExpense),
    hasAnyData,
  };
}
