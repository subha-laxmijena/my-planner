import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateYearProgress,
  calculateHabitStreaks,
  calculateFinanceSummary,
  calculateSleepDuration,
  getTimeBasedGreeting,
  deriveGoalStatus,
  getMonthKey,
  shiftMonthKey,
  formatMonthYearHeading,
  getMonthWeeks,
  calculateMonthlyOverviewStats,
  buildMonthCalendarCells,
} from './plannerMath';

test('getTimeBasedGreeting returns accurate greeting by hour', () => {
  assert.equal(getTimeBasedGreeting(7), 'Good morning');
  assert.equal(getTimeBasedGreeting(14), 'Good afternoon');
  assert.equal(getTimeBasedGreeting(20), 'Good evening');
  assert.equal(getTimeBasedGreeting(2), 'Good evening');
});

test('calculateYearProgress handles before, during, and after 2027', () => {
  const before = calculateYearProgress(new Date(2026, 11, 20), 2027);
  assert.equal(before.status, 'upcoming');
  assert.equal(before.daysCompleted, 0);
  assert.equal(before.daysRemaining, 365);
  assert.equal(before.daysUntilStart, 12);

  const janFirst = calculateYearProgress(new Date(2027, 0, 1), 2027);
  assert.equal(janFirst.status, 'active');
  assert.equal(janFirst.daysCompleted, 1);
  assert.equal(janFirst.daysRemaining, 364);

  const midYear = calculateYearProgress(new Date(2027, 6, 2), 2027);
  assert.equal(midYear.status, 'active');
  assert.equal(midYear.daysCompleted, 183);
  assert.equal(midYear.daysRemaining, 182);
  assert.equal(midYear.percentage, 50.1);

  const after = calculateYearProgress(new Date(2028, 0, 5), 2027);
  assert.equal(after.status, 'completed');
  assert.equal(after.percentage, 100);
});

test('calculateHabitStreaks tracks current streak, longest streak, and 30-day rate', () => {
  const stats = calculateHabitStreaks(
    ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-08', '2027-01-09'],
    '2027-01-10'
  );
  // Yesterday (Jan 9) and Jan 8 completed => current streak is 2
  assert.equal(stats.completedToday, false);
  assert.equal(stats.currentStreak, 2);
  assert.equal(stats.longestStreak, 4);
  assert.equal(stats.completionRate30Days, 20); // 6 / 30 = 20%

  const withToday = calculateHabitStreaks(
    ['2027-01-08', '2027-01-09', '2027-01-10'],
    '2027-01-10'
  );
  assert.equal(withToday.completedToday, true);
  assert.equal(withToday.currentStreak, 3);
  assert.equal(withToday.longestStreak, 3);
});

test('calculateSleepDuration handles overnight and same-day sleep', () => {
  assert.equal(calculateSleepDuration('23:00', '07:00'), 8);
  assert.equal(calculateSleepDuration('23:15', '07:00'), 7.75);
  assert.equal(calculateSleepDuration('01:30', '08:00'), 6.5);
  assert.equal(calculateSleepDuration('14:00', '15:30'), 1.5);
});

test('calculateFinanceSummary aggregates income, expenses, budget, and categories honestly', () => {
  const summary = calculateFinanceSummary(
    [
      {
        id: '1',
        type: 'income',
        amount: 60000,
        date: '2027-02-01',
        category: 'Salary',
        description: 'Monthly stipend',
        paymentMethod: 'Bank Transfer',
      },
      {
        id: '2',
        type: 'expense',
        amount: 4500,
        date: '2027-02-03',
        category: 'Food',
        description: 'Groceries & cafe',
        paymentMethod: 'UPI',
      },
      {
        id: '3',
        type: 'expense',
        amount: 5500,
        date: '2027-02-05',
        category: 'Education',
        description: 'Online course',
        paymentMethod: 'Card',
      },
    ],
    20000,
    '2027-02'
  );

  assert.equal(summary.totalIncome, 60000);
  assert.equal(summary.totalExpenses, 10000);
  assert.equal(summary.netBalance, 50000);
  assert.equal(summary.budgetRemaining, 10000);
  assert.equal(summary.budgetUsedPercent, 50);
  assert.equal(summary.byCategory.length, 2);
  assert.equal(summary.byCategory[0].category, 'Education');
  assert.equal(summary.byCategory[0].amount, 5500);
});

test('deriveGoalStatus maps progress percentage accurately', () => {
  assert.equal(deriveGoalStatus(0), 'Not Started');
  assert.equal(deriveGoalStatus(45), 'In Progress');
  assert.equal(deriveGoalStatus(100), 'Completed');
});

test('shiftMonthKey and formatMonthYearHeading handle year rollovers cleanly', () => {
  assert.equal(getMonthKey(2027, 0), '2027-01');
  assert.equal(shiftMonthKey('2027-01', -1), '2026-12');
  assert.equal(shiftMonthKey('2027-12', 1), '2028-01');
  assert.equal(formatMonthYearHeading('2027-05'), 'May 2027');
});

test('getMonthWeeks generates accurate week spans for 28, 29, and 31-day months', () => {
  const feb2027 = getMonthWeeks('2027-02');
  assert.equal(feb2027.length, 4);
  assert.equal(feb2027[3].label, 'Feb 22–28');

  const feb2028Leap = getMonthWeeks('2028-02');
  assert.equal(feb2028Leap.length, 5);
  assert.equal(feb2028Leap[4].label, 'Feb 29');

  const jan2027 = getMonthWeeks('2027-01');
  assert.equal(jan2027.length, 5);
  assert.equal(jan2027[0].label, 'Jan 1–7');
  assert.equal(jan2027[4].label, 'Jan 29–31');
});

test('calculateMonthlyOverviewStats aggregates priorities, milestones, weeks, and linked month metrics', () => {
  const stats = calculateMonthlyOverviewStats(
    {
      monthKey: '2027-03',
      theme: 'Spring Clarity',
      mantra: 'Steady steps.',
      topPriorities: [
        { id: 'p1', title: 'Finish capstone', category: 'Academic', priority: 'High', completed: true },
        { id: 'p2', title: 'Run 40km', category: 'Health', priority: 'Medium', completed: false },
      ],
      weeklyFocus: [
        { weekNumber: 1, focusTitle: 'Research sprint', notes: '', completed: true },
        { weekNumber: 2, focusTitle: '', notes: '', completed: false },
      ],
      keyDates: [
        { id: 'k1', date: '2027-03-15', title: 'Draft review', tag: 'Deadline', completed: true },
      ],
      habitFocus: 'Morning reading',
      wins: '',
      lessons: '',
      monthRating: 4,
    },
    [
      {
        id: 'g1',
        title: 'Graduate with honors',
        description: '',
        category: 'Academic Goals',
        targetDate: '2027-03-28',
        priority: 'High',
        progress: 60,
        status: 'In Progress',
        notes: '',
        milestones: [],
        createdAt: '2027-01-01',
      },
    ],
    [
      {
        id: 'e1',
        title: 'Viva presentation',
        date: '2027-03-20',
        category: 'Academic',
        description: '',
      },
    ],
    [
      {
        id: 'h1',
        name: 'Read 20 pages',
        icon: 'BookOpen',
        category: 'Evening',
        frequency: 'Daily',
        completedDates: ['2027-03-01', '2027-03-02', '2027-02-28'],
        createdAt: '2027-01-01',
      },
    ],
    [
      {
        id: 't1',
        type: 'expense',
        amount: 2400,
        date: '2027-03-05',
        category: 'Food',
        description: 'Groceries',
        paymentMethod: 'UPI',
      },
      {
        id: 't2',
        type: 'expense',
        amount: 1000,
        date: '2027-02-10',
        category: 'Food',
        description: 'Last month',
        paymentMethod: 'UPI',
      },
    ],
    '2027-03'
  );

  // Trackable: 2 priorities (1 done) + 1 milestone (1 done) + 1 active week (1 done) = 3/4 = 75%
  assert.equal(stats.completedPriorities, 1);
  assert.equal(stats.totalPriorities, 2);
  assert.equal(stats.completedMilestones, 1);
  assert.equal(stats.completedWeeks, 1);
  assert.equal(stats.completionPercent, 75);
  assert.equal(stats.goalsDueCount, 1);
  assert.equal(stats.eventsCount, 1);
  assert.equal(stats.habitCheckinsCount, 2);
  assert.equal(stats.monthlyExpenses, 2400);
});

test('buildMonthCalendarCells aligns month grids accurately for Monday/Sunday starts and leap years', () => {
  // December 2026 starts on Tuesday => 1 leading blank when week starts Monday
  const dec2026 = buildMonthCalendarCells('2026-12', 'Monday');
  assert.deepEqual([...dec2026.weekdays], ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']);
  assert.equal(dec2026.leadingBlanks, 1);
  assert.equal(dec2026.days.length, 31);
  assert.equal(dec2026.days[0].iso, '2026-12-01');
  assert.equal(dec2026.days[14].iso, '2026-12-15');

  // January 2027 starts on Friday => 4 leading blanks on Monday-first, 5 on Sunday-first
  const jan2027Mon = buildMonthCalendarCells('2027-01', 'Monday');
  assert.equal(jan2027Mon.leadingBlanks, 4);
  assert.equal(jan2027Mon.days.length, 31);

  const jan2027Sun = buildMonthCalendarCells('2027-01', 'Sunday');
  assert.equal(jan2027Sun.weekdays[0], 'Su');
  assert.equal(jan2027Sun.leadingBlanks, 5);

  // February 2028 leap year => 29 days
  const feb2028 = buildMonthCalendarCells('2028-02', 'Monday');
  assert.equal(feb2028.days.length, 29);
  assert.equal(feb2028.days[28].iso, '2028-02-29');
});

