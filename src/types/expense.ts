export type TabKey = 'home' | 'expenses' | 'analytics' | 'profile';

export type ExpenseCategory =
  | 'food'
  | 'shopping'
  | 'transport'
  | 'bills'
  | 'health'
  | 'travel'
  | 'entertainment'
  | 'education'
  | 'other'
  | string;

export interface Expense {
  id: string;
  title: string;
  date: string;
  amount: string; // e.g. "-₹250.00"
  category: ExpenseCategory;
  iconBgColor: string;
}

export interface CategoryOption {
  id: string;
  name: string;
  iconColor: string;
  badgeBgColor: string;
}

export const CATEGORIES_DATA: CategoryOption[] = [
  {
    id: 'food',
    name: 'Food & Dining',
    iconColor: '#E58A38',
    badgeBgColor: '#352115',
  },
  {
    id: 'shopping',
    name: 'Shopping',
    iconColor: '#D8B4E2',
    badgeBgColor: '#38222E',
  },
  {
    id: 'transport',
    name: 'Transport',
    iconColor: '#38BDF8',
    badgeBgColor: '#12304A',
  },
  {
    id: 'bills',
    name: 'Bills & Utilities',
    iconColor: '#E58A38',
    badgeBgColor: '#352216',
  },
  {
    id: 'health',
    name: 'Health & Fitness',
    iconColor: '#FFFFFF',
    badgeBgColor: '#4A1526',
  },
  {
    id: 'travel',
    name: 'Travel',
    iconColor: '#E0F2FE',
    badgeBgColor: '#1B2C52',
  },
  {
    id: 'entertainment',
    name: 'Entertainment',
    iconColor: '#34D399',
    badgeBgColor: '#153C35',
  },
  {
    id: 'education',
    name: 'Education',
    iconColor: '#E9D5FF',
    badgeBgColor: '#3E2232',
  },
  {
    id: 'other',
    name: 'Other',
    iconColor: '#A1A1AA',
    badgeBgColor: '#26262B',
  },
];

export const FILTER_CATEGORIES = [
  { id: 'all', label: 'All' },
  { id: 'food', label: 'Food' },
  { id: 'shopping', label: 'Shopping' },
  { id: 'transport', label: 'Transport' },
  { id: 'bills', label: 'Bills' },
  { id: 'entertainment', label: 'Entertainment' },
  { id: 'health', label: 'Health' },
  { id: 'travel', label: 'Travel' },
  { id: 'education', label: 'Education' },
  { id: 'other', label: 'Other' },
];

export type TimeRange = 'month' | 'year' | 'all';

export interface CategoryBreakdownItem {
  categoryKey: string;
  label: string;
  amount: number;
  formattedAmount: string;
  percentage: number;
  color: string;
}

export const CATEGORY_COLOR_MAP: Record<string, string> = {
  food: '#4EA8DE',
  shopping: '#E06D8C',
  transport: '#C5A862',
  bills: '#88A774',
  entertainment: '#5B6BB0',
  health: '#EC4899',
  travel: '#38BDF8',
  education: '#A855F7',
  other: '#9D78BD',
};

const CATEGORY_LABEL_MAP: Record<string, string> = {
  food: 'Food',
  shopping: 'Shopping',
  transport: 'Transport',
  bills: 'Bills & Utilities',
  entertainment: 'Entertainment',
  health: 'Health & Fitness',
  travel: 'Travel',
  education: 'Education',
  other: 'Others',
};

export function parseNumericAmount(amount: string): number {
  return parseFloat(amount.replace(/[^0-9.]/g, '')) || 0;
}

export function formatRupee(value: number): string {
  return `₹${value.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDisplayDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatCurrentMonthTitle(): string {
  return new Date().toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export function filterExpensesByTimeRange(
  expenses: Expense[],
  timeRange: TimeRange
): Expense[] {
  if (timeRange === 'all') return expenses;
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  return expenses.filter((item) => {
    const parsed = new Date(item.date);
    if (isNaN(parsed.getTime())) {
      // Fallback: keep item if date string cannot be parsed cleanly
      return true;
    }
    if (timeRange === 'month') {
      return (
        parsed.getMonth() === currentMonth &&
        parsed.getFullYear() === currentYear
      );
    }
    return parsed.getFullYear() === currentYear;
  });
}

export function computeAnalyticsBreakdown(
  expenses: Expense[],
  timeRange: TimeRange = 'all'
): {
  total: number;
  formattedTotal: string;
  breakdown: CategoryBreakdownItem[];
} {
  const scopedExpenses = filterExpensesByTimeRange(expenses, timeRange);
  const totalsByCat: Record<string, number> = {};
  let grandTotal = 0;

  scopedExpenses.forEach((item) => {
    const numeric = parseNumericAmount(item.amount);
    if (numeric <= 0) return;

    const rawCat = (item.category || 'other').toLowerCase();
    const mappedKey = CATEGORY_COLOR_MAP[rawCat] ? rawCat : 'other';

    totalsByCat[mappedKey] = (totalsByCat[mappedKey] || 0) + numeric;
    grandTotal += numeric;
  });

  if (grandTotal === 0) {
    return { total: 0, formattedTotal: '₹0.00', breakdown: [] };
  }

  const breakdown: CategoryBreakdownItem[] = Object.entries(totalsByCat)
    .map(([key, amt]) => ({
      categoryKey: key,
      label: CATEGORY_LABEL_MAP[key] || 'Others',
      amount: amt,
      formattedAmount: `₹${amt.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      percentage: Math.round((amt / grandTotal) * 100),
      color: CATEGORY_COLOR_MAP[key] || '#9D78BD',
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    total: grandTotal,
    formattedTotal: `₹${grandTotal.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`,
    breakdown,
  };
}
