import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateYearProgress,
  calculateHabitStreaks,
  calculateFinanceSummary,
  calculateSleepDuration,
  getTimeBasedGreeting,
  deriveGoalStatus,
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
