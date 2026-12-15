import type {
  CalendarEvent,
  CurrencyCode,
  DateFormatOption,
  ExpenseCategory,
  FinanceTransaction,
  GoalItem,
  GoalStatus,
  HabitItem,
  MonthlyPlanRecord,
} from '../types/planner';

export function formatDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayISO(now: Date = new Date()): string {
  return formatDateISO(now);
}

export function addDaysISO(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return formatDateISO(dt);
}

export function getTimeBasedGreeting(hour: number): string {
  if (hour >= 5 && hour < 12) return 'Good morning';
  if (hour >= 12 && hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export interface YearProgressResult {
  targetYear: number;
  totalDays: number;
  daysCompleted: number;
  daysRemaining: number;
  percentage: number;
  status: 'upcoming' | 'active' | 'completed';
  daysUntilStart: number;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Computes progress for a planner year (e.g. 2027) from any reference date.
 * Before the year starts: 0 days completed, full year remaining, plus daysUntilStart.
 * During the year: inclusive current day of year completed.
 * After the year ends: 100% completed.
 */
export function calculateYearProgress(
  now: Date,
  targetYear: number
): YearProgressResult {
  const totalDays = isLeapYear(targetYear) ? 366 : 365;
  const startOfYear = new Date(targetYear, 0, 1);
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msPerDay = 86_400_000;
  const diffDays = Math.round((todayLocal.getTime() - startOfYear.getTime()) / msPerDay);

  if (diffDays < 0) {
    return {
      targetYear,
      totalDays,
      daysCompleted: 0,
      daysRemaining: totalDays,
      percentage: 0,
      status: 'upcoming',
      daysUntilStart: Math.abs(diffDays),
    };
  }

  if (diffDays >= totalDays) {
    return {
      targetYear,
      totalDays,
      daysCompleted: totalDays,
      daysRemaining: 0,
      percentage: 100,
      status: 'completed',
      daysUntilStart: 0,
    };
  }

  const daysCompleted = diffDays + 1;
  const daysRemaining = Math.max(0, totalDays - daysCompleted);
  const percentage = Math.round((daysCompleted / totalDays) * 1000) / 10;

  return {
    targetYear,
    totalDays,
    daysCompleted,
    daysRemaining,
    percentage,
    status: 'active',
    daysUntilStart: 0,
  };
}

export interface HabitStreakStats {
  currentStreak: number;
  longestStreak: number;
  completionRate30Days: number;
  completedToday: boolean;
}

/**
 * Calculates current streak, longest streak, and 30-day completion rate for a habit.
 * If today is not yet checked off, currentStreak still counts consecutive days up through yesterday.
 */
export function calculateHabitStreaks(
  completedDates: string[],
  todayISO: string
): HabitStreakStats {
  const uniqueSorted = Array.from(new Set(completedDates)).sort();
  const dateSet = new Set(uniqueSorted);
  const completedToday = dateSet.has(todayISO);

  // Current streak: start at today if completed, otherwise yesterday
  let currentStreak = 0;
  let cursor = completedToday ? todayISO : addDaysISO(todayISO, -1);
  while (dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = addDaysISO(cursor, -1);
  }

  // Longest streak across all recorded dates
  let longestStreak = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of uniqueSorted) {
    if (prev && addDaysISO(prev, 1) === d) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prev = d;
  }

  // 30-day completion percentage (today and 29 days prior)
  let hits30 = 0;
  for (let i = 0; i < 30; i += 1) {
    if (dateSet.has(addDaysISO(todayISO, -i))) {
      hits30 += 1;
    }
  }
  const completionRate30Days = Math.round((hits30 / 30) * 100);

  return {
    currentStreak,
    longestStreak,
    completionRate30Days,
    completedToday,
  };
}

export function calculateOverallHabitSummary(habits: HabitItem[], todayISO: string) {
  if (habits.length === 0) {
    return {
      completedToday: 0,
      totalHabits: 0,
      currentStreak: 0,
      bestStreak: 0,
    };
  }

  const completedToday = habits.filter((h) => h.completedDates.includes(todayISO)).length;

  // Overall daily streak: consecutive days where at least 1 habit was completed
  const allActiveDays = new Set<string>();
  for (const h of habits) {
    for (const d of h.completedDates) {
      allActiveDays.add(d);
    }
  }
  const overallStats = calculateHabitStreaks(Array.from(allActiveDays), todayISO);

  return {
    completedToday,
    totalHabits: habits.length,
    currentStreak: overallStats.currentStreak,
    bestStreak: overallStats.longestStreak,
  };
}

export function deriveGoalStatus(progress: number): GoalStatus {
  if (progress >= 100) return 'Completed';
  if (progress > 0) return 'In Progress';
  return 'Not Started';
}

export function calculateGoalSummary(goals: GoalItem[]) {
  const total = goals.length;
  const completed = goals.filter((g) => g.status === 'Completed' || g.progress >= 100).length;
  const inProgress = goals.filter((g) => g.status === 'In Progress').length;
  const notStarted = goals.filter((g) => g.status === 'Not Started').length;
  const avgProgress =
    total === 0
      ? 0
      : Math.round(goals.reduce((acc, g) => acc + Math.min(100, Math.max(0, g.progress)), 0) / total);
  const completionPercent = total === 0 ? 0 : Math.round((completed / total) * 100);

  return { total, completed, inProgress, notStarted, avgProgress, completionPercent };
}

/**
 * Calculates sleep duration in hours between bedtime and wakeTime (both HH:mm),
 * supporting overnight wrap-around (e.g. 23:15 -> 07:00 = 7.75 hours).
 */
export function calculateSleepDuration(bedtime: string, wakeTime: string): number {
  if (!bedtime || !wakeTime || !bedtime.includes(':') || !wakeTime.includes(':')) {
    return 0;
  }
  const [bh, bm] = bedtime.split(':').map(Number);
  const [wh, wm] = wakeTime.split(':').map(Number);
  if ([bh, bm, wh, wm].some((n) => Number.isNaN(n))) return 0;

  const bedMinutes = bh * 60 + bm;
  let wakeMinutes = wh * 60 + wm;
  if (wakeMinutes <= bedMinutes) {
    wakeMinutes += 24 * 60;
  }
  return Math.round(((wakeMinutes - bedMinutes) / 60) * 100) / 100;
}

export interface FinanceSummary {
  totalIncome: number;
  totalExpenses: number;
  netBalance: number;
  budgetRemaining: number;
  budgetUsedPercent: number;
  byCategory: { category: ExpenseCategory; amount: number }[];
  byMonth: { month: string; income: number; expense: number }[];
}

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Food',
  'Shopping',
  'Education',
  'Transport',
  'Entertainment',
  'Health',
  'Subscriptions',
  'Others',
];

export function calculateFinanceSummary(
  transactions: FinanceTransaction[],
  monthlyBudget: number,
  activeMonthPrefix?: string // e.g. '2027-01' or omitted for all
): FinanceSummary {
  const scoped = activeMonthPrefix
    ? transactions.filter((t) => t.date.startsWith(activeMonthPrefix))
    : transactions;

  let totalIncome = 0;
  let totalExpenses = 0;
  const catMap = new Map<ExpenseCategory, number>();
  for (const cat of EXPENSE_CATEGORIES) {
    catMap.set(cat, 0);
  }

  for (const tx of scoped) {
    if (tx.type === 'income') {
      totalIncome += tx.amount;
    } else {
      totalExpenses += tx.amount;
      const cat = EXPENSE_CATEGORIES.includes(tx.category as ExpenseCategory)
        ? (tx.category as ExpenseCategory)
        : 'Others';
      catMap.set(cat, (catMap.get(cat) ?? 0) + tx.amount);
    }
  }

  // Monthly aggregation across all transactions
  const monthMap = new Map<string, { income: number; expense: number }>();
  for (const tx of transactions) {
    const key = tx.date.slice(0, 7); // YYYY-MM
    const current = monthMap.get(key) ?? { income: 0, expense: 0 };
    if (tx.type === 'income') current.income += tx.amount;
    else current.expense += tx.amount;
    monthMap.set(key, current);
  }

  const byMonth = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([month, vals]) => ({
      month: formatMonthShort(month),
      income: vals.income,
      expense: vals.expense,
    }));

  const byCategory = Array.from(catMap.entries())
    .filter(([, amount]) => amount > 0)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  const netBalance = totalIncome - totalExpenses;
  const budgetRemaining = monthlyBudget - totalExpenses;
  const budgetUsedPercent =
    monthlyBudget > 0 ? Math.min(100, Math.round((totalExpenses / monthlyBudget) * 100)) : 0;

  return {
    totalIncome,
    totalExpenses,
    netBalance,
    budgetRemaining,
    budgetUsedPercent,
    byCategory,
    byMonth,
  };
}

function formatMonthShort(yyyyMm: string): string {
  const [y, m] = yyyyMm.split('-').map(Number);
  if (!y || !m) return yyyyMm;
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${names[m - 1] ?? m} '${String(y).slice(-2)}`;
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const localeMap: Record<CurrencyCode, string> = {
    INR: 'en-IN',
    USD: 'en-US',
    EUR: 'de-DE',
    GBP: 'en-GB',
  };
  return new Intl.NumberFormat(localeMap[currency], {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDisplayDate(isoDate: string, format: DateFormatOption = 'DD MMM YYYY'): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [y, m, d] = parts;
  const months = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
  ];
  const mon = months[m - 1] ?? '';
  const dd = String(d).padStart(2, '0');
  if (format === 'YYYY-MM-DD') return isoDate;
  if (format === 'MMM DD, YYYY') return `${mon} ${dd}, ${y}`;
  return `${dd} ${mon} ${y}`;
}

export function formatFullTodayHeader(now: Date = new Date()): string {
  return now.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function getDailyQuote(now: Date = new Date()): { text: string; author: string } {
  const quotes = [
    {
      text: 'She designed a life she deeply loved, one quiet morning and one intentional choice at a time.',
      author: '2027 Dream Journal',
    },
    {
      text: 'Discipline is the highest form of self-love—showing up for the woman you promised yourself you would become.',
      author: 'Daily Reflection',
    },
    {
      text: 'Small, steady rituals build the kind of momentum that transforms an ordinary year into an unforgettable chapter.',
      author: 'Evening Notes',
    },
    {
      text: 'You do not have to rush to arrive somewhere extraordinary; you only have to stay faithful to your direction.',
      author: 'Quiet Ambition',
    },
    {
      text: 'Protect your peace, invest in your mind, and celebrate every milestone—no matter how delicate its beginning.',
      author: 'Personal Manifesto',
    },
    {
      text: 'Elegance is knowing what matters today and releasing everything that distracts from it.',
      author: 'Morning Ritual',
    },
    {
      text: 'Your dreams are not too ambitious; they are simply waiting for your daily calendar to match your vision.',
      author: '2027 Intention',
    },
  ];
  const dayIndex = Math.floor(now.getTime() / 86_400_000) % quotes.length;
  return quotes[Math.abs(dayIndex)];
}

export const MONTH_SHORT_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export const MONTH_FULL_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export function getMonthKey(year: number, monthIndex0: number): string {
  const normalized = new Date(year, monthIndex0, 1);
  const y = normalized.getFullYear();
  const m = String(normalized.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return getMonthKey(y, m - 1 + deltaMonths);
}

export function formatMonthYearHeading(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return monthKey;
  return `${MONTH_FULL_NAMES[m - 1]} ${y}`;
}

export interface MonthWeekRange {
  weekNumber: number;
  startDay: number;
  endDay: number;
  label: string;
}

/**
 * Splits a month (YYYY-MM) into sequential 7-day planning weeks
 * (e.g. Week 1: Jan 1–7, Week 2: Jan 8–14, ..., Week 5: Jan 29–31).
 */
export function getMonthWeeks(monthKey: string): MonthWeekRange[] {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m || m < 1 || m > 12) return [];
  const daysInMonth = new Date(y, m, 0).getDate();
  const shortMonth = MONTH_SHORT_NAMES[m - 1];
  const weeks: MonthWeekRange[] = [];
  let start = 1;
  let weekNumber = 1;
  while (start <= daysInMonth) {
    const end = Math.min(daysInMonth, start + 6);
    weeks.push({
      weekNumber,
      startDay: start,
      endDay: end,
      label:
        start === end
          ? `${shortMonth} ${start}`
          : `${shortMonth} ${start}–${end}`,
    });
    start = end + 1;
    weekNumber += 1;
  }
  return weeks;
}

export interface MonthlyOverviewStats {
  completedPriorities: number;
  totalPriorities: number;
  completedMilestones: number;
  totalMilestones: number;
  completedWeeks: number;
  totalWeeks: number;
  completionPercent: number;
  goalsDueCount: number;
  eventsCount: number;
  habitCheckinsCount: number;
  monthlyExpenses: number;
}

export function calculateMonthlyOverviewStats(
  plan: MonthlyPlanRecord,
  goals: GoalItem[],
  calendarEvents: CalendarEvent[],
  habits: HabitItem[],
  transactions: FinanceTransaction[],
  monthKey: string
): MonthlyOverviewStats {
  const totalPriorities = plan.topPriorities.length;
  const completedPriorities = plan.topPriorities.filter((p) => p.completed).length;

  const totalMilestones = plan.keyDates.length;
  const completedMilestones = plan.keyDates.filter((k) => k.completed).length;

  const activeWeeks = plan.weeklyFocus.filter(
    (w) => w.focusTitle.trim().length > 0 || w.notes.trim().length > 0 || w.completed
  );
  const totalWeeks = activeWeeks.length;
  const completedWeeks = activeWeeks.filter((w) => w.completed).length;

  const totalTrackable = totalPriorities + totalMilestones + totalWeeks;
  const completedTrackable = completedPriorities + completedMilestones + completedWeeks;
  const completionPercent =
    totalTrackable === 0 ? 0 : Math.round((completedTrackable / totalTrackable) * 100);

  const goalsDueCount = goals.filter((g) => g.targetDate.startsWith(monthKey)).length;
  const eventsCount = calendarEvents.filter((ev) => ev.date.startsWith(monthKey)).length;

  let habitCheckinsCount = 0;
  for (const h of habits) {
    for (const d of h.completedDates) {
      if (d.startsWith(monthKey)) habitCheckinsCount += 1;
    }
  }

  const monthlyExpenses = transactions
    .filter((tx) => tx.type === 'expense' && tx.date.startsWith(monthKey))
    .reduce((sum, tx) => sum + tx.amount, 0);

  return {
    completedPriorities,
    totalPriorities,
    completedMilestones,
    totalMilestones,
    completedWeeks,
    totalWeeks,
    completionPercent,
    goalsDueCount,
    eventsCount,
    habitCheckinsCount,
    monthlyExpenses,
  };
}

export interface MonthCalendarDayCell {
  iso: string;
  day: number;
}

export interface MonthCalendarGrid {
  weekdays: readonly string[];
  leadingBlanks: number;
  days: MonthCalendarDayCell[];
}

const WEEKDAYS_MONDAY = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'] as const;
const WEEKDAYS_SUNDAY = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

/**
 * Builds the aligned calendar day cells for a YYYY-MM month with leading blank spacers
 * matching the user's preferred start of week (Monday or Sunday).
 */
export function buildMonthCalendarCells(
  monthKey: string,
  weekStartsOn: 'Monday' | 'Sunday' = 'Monday'
): MonthCalendarGrid {
  const [y, m] = monthKey.split('-').map(Number);
  const weekdays = weekStartsOn === 'Monday' ? WEEKDAYS_MONDAY : WEEKDAYS_SUNDAY;
  if (!y || !m || m < 1 || m > 12) {
    return { weekdays, leadingBlanks: 0, days: [] };
  }

  const firstDow = new Date(y, m - 1, 1).getDay(); // 0=Sun..6=Sat
  const leadingBlanks =
    weekStartsOn === 'Monday' ? (firstDow === 0 ? 6 : firstDow - 1) : firstDow;
  const daysInMonth = new Date(y, m, 0).getDate();

  const days: MonthCalendarDayCell[] = [];
  for (let day = 1; day <= daysInMonth; day += 1) {
    days.push({
      iso: `${monthKey}-${String(day).padStart(2, '0')}`,
      day,
    });
  }

  return { weekdays, leadingBlanks, days };
}

