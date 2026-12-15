import React, { useMemo, useState } from 'react';
import {
  PiggyBank,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePlanner } from '../context/PlannerContext';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import {
  calculateFinanceSummary,
  formatCurrency,
  formatDisplayDate,
  getTodayISO,
} from '../utils/plannerMath';
import { generateId } from '../utils/storage';
import type { ExpenseCategory, FinanceTransaction, SavingsGoal } from '../types/planner';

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

const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Allowance', 'Gift', 'Other Income'] as const;

const PIE_COLORS = ['#67143F', '#A51D65', '#D52B88', '#EA4DAB', '#F28CCB', '#C8A4D9', '#8E2A68', '#4B1038'];

export const FinanceTrackerPage: React.FC = () => {
  const { data, updateData, celebrate } = usePlanner();
  const currency = data.profile.currency;
  const todayISO = getTodayISO();

  const [selectedMonth, setSelectedMonth] = useState(todayISO.slice(0, 7)); // YYYY-MM
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');

  // Transaction form state
  const [txType, setTxType] = useState<'expense' | 'income'>('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txDate, setTxDate] = useState(todayISO);
  const [txCategory, setTxCategory] = useState<FinanceTransaction['category']>('Food');
  const [txDesc, setTxDesc] = useState('');
  const [txMethod, setTxMethod] = useState<FinanceTransaction['paymentMethod']>('UPI');
  const [txError, setTxError] = useState('');

  // Savings goal form state
  const [sgTitle, setSgTitle] = useState('');
  const [sgTarget, setSgTarget] = useState('');
  const [sgSaved, setSgSaved] = useState('0');
  const [sgDate, setSgDate] = useState('2027-12-31');
  const [sgError, setSgError] = useState('');

  const summary = useMemo(
    () =>
      calculateFinanceSummary(
        data.finance.transactions,
        data.finance.monthlyBudget,
        selectedMonth
      ),
    [data.finance.transactions, data.finance.monthlyBudget, selectedMonth]
  );

  const totalSavingsAcrossGoals = useMemo(
    () => data.finance.savingsGoals.reduce((acc, g) => acc + g.savedAmount, 0),
    [data.finance.savingsGoals]
  );

  const filteredTransactions = useMemo(() => {
    return data.finance.transactions
      .filter((t) => t.date.startsWith(selectedMonth))
      .filter((t) => (typeFilter === 'all' ? true : t.type === typeFilter))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data.finance.transactions, selectedMonth, typeFilter]);

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(txAmount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setTxError('Enter a valid amount greater than 0.');
      return;
    }
    if (!txDesc.trim()) {
      setTxError('Please add a brief description.');
      return;
    }
    const created: FinanceTransaction = {
      id: generateId('tx'),
      type: txType,
      amount: numeric,
      date: txDate || todayISO,
      category: txCategory,
      description: txDesc.trim(),
      paymentMethod: txMethod,
    };
    updateData((prev) => ({
      ...prev,
      finance: {
        ...prev.finance,
        transactions: [created, ...prev.finance.transactions],
      },
    }));
    setTxAmount('');
    setTxDesc('');
    setTxError('');
    setTxModalOpen(false);
  };

  const handleAddSavingsGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(sgTarget);
    const saved = Math.max(0, Number(sgSaved) || 0);
    if (!sgTitle.trim()) {
      setSgError('Enter a savings goal name.');
      return;
    }
    if (!Number.isFinite(target) || target <= 0) {
      setSgError('Enter a target amount greater than 0.');
      return;
    }
    const created: SavingsGoal = {
      id: generateId('sg'),
      title: sgTitle.trim(),
      targetAmount: target,
      savedAmount: saved,
      targetDate: sgDate || '2027-12-31',
    };
    updateData((prev) => ({
      ...prev,
      finance: {
        ...prev.finance,
        savingsGoals: [...prev.finance.savingsGoals, created],
      },
    }));
    setSgTitle('');
    setSgTarget('');
    setSgSaved('0');
    setSgError('');
    setGoalModalOpen(false);
  };

  const handleContributeGoal = (id: string, delta: number) => {
    let hitTargetTitle: string | null = null;
    updateData((prev) => ({
      ...prev,
      finance: {
        ...prev.finance,
        savingsGoals: prev.finance.savingsGoals.map((g) => {
          if (g.id !== id) return g;
          const next = Math.max(0, g.savedAmount + delta);
          if (g.savedAmount < g.targetAmount && next >= g.targetAmount) {
            hitTargetTitle = g.title;
          }
          return { ...g, savedAmount: next };
        }),
      },
    }));
    if (hitTargetTitle) {
      celebrate(`Savings milestone reached: "${hitTargetTitle}"!`);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-3xl font-semibold text-[var(--text-primary)]">
            Finance Tracker
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Private personal ledger for monthly budgets, spending, income, and savings goals
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
            aria-label="Select finance month"
            className="planner-input px-3 py-2 rounded-xl text-xs tabular-nums"
          />
          <button
            type="button"
            onClick={() => {
              setTxType('expense');
              setTxCategory('Food');
              setTxDate(todayISO);
              setTxError('');
              setTxModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium text-white whitespace-nowrap"
            style={{ background: 'linear-gradient(135deg, #A51D65, #D52B88)' }}
          >
            <Plus className="w-4 h-4" />
            Add Entry
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <article className="planner-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Monthly Budget</span>
            <Wallet className="w-4 h-4 text-[var(--accent-primary)]" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <label htmlFor="monthly-budget-input" className="sr-only">
              Monthly budget amount
            </label>
            <input
              id="monthly-budget-input"
              type="number"
              min={0}
              step={500}
              value={data.finance.monthlyBudget || ''}
              placeholder="Set budget"
              onChange={(e) =>
                updateData((prev) => ({
                  ...prev,
                  finance: {
                    ...prev.finance,
                    monthlyBudget: Math.max(0, Number(e.target.value) || 0),
                  },
                }))
              }
              className="planner-input w-full px-3 py-1.5 rounded-xl font-editorial text-xl font-semibold tabular-nums"
            />
          </div>
          <p className="mt-2 text-xs text-[var(--text-muted)] tabular-nums">
            {data.finance.monthlyBudget > 0
              ? `${summary.budgetUsedPercent}% used · ${formatCurrency(summary.budgetRemaining, currency)} left`
              : 'Enter your monthly budget above'}
          </p>
        </article>

        <article className="planner-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Income ({selectedMonth})</span>
            <TrendingUp className="w-4 h-4 text-[#16A34A]" />
          </div>
          <p className="mt-2 font-editorial text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
            {formatCurrency(summary.totalIncome, currency)}
          </p>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Logged inflows this month
          </p>
        </article>

        <article className="planner-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Expenses ({selectedMonth})</span>
            <TrendingDown className="w-4 h-4 text-[var(--accent-bright)]" />
          </div>
          <p className="mt-2 font-editorial text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
            {formatCurrency(summary.totalExpenses, currency)}
          </p>
          <p className="mt-2 text-xs text-[var(--text-muted)] tabular-nums">
            Net balance: {formatCurrency(summary.netBalance, currency)}
          </p>
        </article>

        <article className="planner-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span>Savings Goals Total</span>
            <PiggyBank className="w-4 h-4 text-[var(--accent-primary)]" />
          </div>
          <p className="mt-2 font-editorial text-2xl font-semibold tabular-nums text-[var(--accent-primary)]">
            {formatCurrency(totalSavingsAcrossGoals, currency)}
          </p>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Across {data.finance.savingsGoals.length} savings targets
          </p>
        </article>
      </section>

      {/* Charts Row: Income vs Expenses + Category Spending */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <article className="lg:col-span-7 planner-card rounded-2xl p-6 min-w-0">
          <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            Income vs. Expenses
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            Monthly cashflow built strictly from your recorded entries
          </p>
          {summary.byMonth.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-[var(--text-muted)] rounded-xl bg-[var(--bg-surface-soft)] border border-dashed border-[var(--border-subtle)]">
              Log your first income or expense to view monthly trends.
            </div>
          ) : (
            <div className="h-56 w-full min-w-0">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.byMonth} margin={{ top: 6, right: 12, left: -4, bottom: 0 }} barGap={8}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(165,29,101,0.12)" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip
                    formatter={(value) => formatCurrency(Number(value ?? 0), currency)}
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Bar
                    dataKey="income"
                    name="Income"
                    fill="#A51D65"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={44}
                    isAnimationActive={false}
                  />
                  <Bar
                    dataKey="expense"
                    name="Expenses"
                    fill="#EA4DAB"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={44}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>

        <article className="lg:col-span-5 planner-card rounded-2xl p-6 min-w-0">
          <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            Category Spending
          </h3>
          <p className="text-xs text-[var(--text-muted)] mb-4">
            Breakdown for {selectedMonth}
          </p>
          {summary.byCategory.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-[var(--text-muted)] rounded-xl bg-[var(--bg-surface-soft)] border border-dashed border-[var(--border-subtle)]">
              No expenses recorded for this month yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-48 w-full min-w-[160px]">
                <ResponsiveContainer width="100%" height={192}>
                  <PieChart>
                    <Pie
                      data={summary.byCategory}
                      dataKey="amount"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={44}
                      outerRadius={74}
                      paddingAngle={summary.byCategory.length > 1 ? 3 : 0}
                      isAnimationActive={false}
                    >
                      {summary.byCategory.map((entry, idx) => (
                        <Cell
                          key={entry.category}
                          fill={PIE_COLORS[idx % PIE_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(value) => formatCurrency(Number(value ?? 0), currency)}
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-1.5 text-xs">
                {summary.byCategory.map((c, idx) => (
                  <li key={c.category} className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                      />
                      <span className="truncate text-[var(--text-primary)]">{c.category}</span>
                    </span>
                    <span className="font-semibold tabular-nums text-[var(--text-secondary)]">
                      {formatCurrency(c.amount, currency)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </article>
      </section>

      {/* Savings Goals */}
      <section className="planner-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
              Savings Goals
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Set milestones for travel, emergency cushion, education, or luxury treats
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSgError('');
              setGoalModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-[var(--accent-tint)] text-[var(--accent-primary)] hover:opacity-90 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" /> New Savings Goal
          </button>
        </div>

        {data.finance.savingsGoals.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] py-4">
            No savings targets set yet. Create one to start tracking progress.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {data.finance.savingsGoals.map((sg) => {
              const pct = Math.min(100, Math.round((sg.savedAmount / sg.targetAmount) * 100));
              return (
                <article
                  key={sg.id}
                  className="p-4 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-semibold text-sm text-[var(--text-primary)]">
                        {sg.title}
                      </h4>
                      <p className="text-xs text-[var(--text-muted)]">
                        Target {formatDisplayDate(sg.targetDate, data.profile.dateFormat)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateData((prev) => ({
                          ...prev,
                          finance: {
                            ...prev.finance,
                            savingsGoals: prev.finance.savingsGoals.filter((x) => x.id !== sg.id),
                          },
                        }))
                      }
                      aria-label={`Delete savings goal ${sg.title}`}
                      className="text-[var(--text-muted)] hover:text-[#C1125B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-baseline justify-between text-xs tabular-nums">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {formatCurrency(sg.savedAmount, currency)}
                    </span>
                    <span className="text-[var(--text-muted)]">
                      of {formatCurrency(sg.targetAmount, currency)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--bg-muted)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        background: 'linear-gradient(90deg, #A51D65, #EA4DAB)',
                      }}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleContributeGoal(sg.id, 1000)}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-bright)] tabular-nums"
                    >
                      +{formatCurrency(1000, currency)}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleContributeGoal(sg.id, 5000)}
                      className="px-2.5 py-1 rounded-lg text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-bright)] tabular-nums"
                    >
                      +{formatCurrency(5000, currency)}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Transactions Ledger */}
      <section className="planner-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            Income &amp; Expense Ledger
          </h3>
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]">
            {(['all', 'expense', 'income'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-1 rounded-lg text-xs font-medium capitalize ${
                  typeFilter === t
                    ? 'bg-[var(--accent-primary)] text-white'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {filteredTransactions.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="No entries for this month"
            description="Record your income and daily expenses to see real-time spending breakdowns and savings insights."
            actionLabel="Log First Entry"
            onAction={() => setTxModalOpen(true)}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)] text-left">
                  <th className="py-2.5 pr-4 font-medium">Date</th>
                  <th className="py-2.5 pr-4 font-medium">Description</th>
                  <th className="py-2.5 pr-4 font-medium">Category</th>
                  <th className="py-2.5 pr-4 font-medium">Method</th>
                  <th className="py-2.5 text-right font-medium">Amount</th>
                  <th className="py-2.5 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-[var(--bg-surface-soft)]/70">
                    <td className="py-3 pr-4 text-xs tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                      {formatDisplayDate(tx.date, data.profile.dateFormat)}
                    </td>
                    <td className="py-3 pr-4 font-medium text-[var(--text-primary)]">
                      {tx.description}
                    </td>
                    <td className="py-3 pr-4 text-xs text-[var(--text-secondary)]">
                      {tx.category}
                    </td>
                    <td className="py-3 pr-4 text-xs text-[var(--text-muted)]">
                      {tx.paymentMethod}
                    </td>
                    <td
                      className={`py-3 text-right font-semibold tabular-nums whitespace-nowrap ${
                        tx.type === 'income' ? 'text-[#15803D]' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {tx.type === 'income' ? '+' : '−'}
                      {formatCurrency(tx.amount, currency)}
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          updateData((prev) => ({
                            ...prev,
                            finance: {
                              ...prev.finance,
                              transactions: prev.finance.transactions.filter(
                                (x) => x.id !== tx.id
                              ),
                            },
                          }))
                        }
                        aria-label={`Delete transaction ${tx.description}`}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[#C1125B]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Add Transaction Modal */}
      <Modal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        title="Log Financial Entry"
      >
        <form onSubmit={handleAddTransaction} className="space-y-4">
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => {
                setTxType('expense');
                setTxCategory('Food');
              }}
              className={`py-2 rounded-lg text-xs font-medium ${
                txType === 'expense' ? 'bg-[var(--accent-primary)] text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => {
                setTxType('income');
                setTxCategory('Salary');
              }}
              className={`py-2 rounded-lg text-xs font-medium ${
                txType === 'income' ? 'bg-[var(--accent-primary)] text-white' : 'text-[var(--text-secondary)]'
              }`}
            >
              Income
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="tx-amount" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Amount ({currency})
              </label>
              <input
                id="tx-amount"
                type="number"
                min={1}
                step="any"
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="e.g., 1200"
                className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="tx-date" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Date
              </label>
              <input
                id="tx-date"
                type="date"
                value={txDate}
                onChange={(e) => setTxDate(e.target.value)}
                className="planner-input w-full px-3 py-2.5 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="tx-cat" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Category
              </label>
              <select
                id="tx-cat"
                value={txCategory}
                onChange={(e) => setTxCategory(e.target.value as FinanceTransaction['category'])}
                className="planner-input w-full px-3 py-2.5 rounded-xl text-sm"
              >
                {(txType === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="tx-method" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Payment Method
              </label>
              <select
                id="tx-method"
                value={txMethod}
                onChange={(e) =>
                  setTxMethod(e.target.value as FinanceTransaction['paymentMethod'])
                }
                className="planner-input w-full px-3 py-2.5 rounded-xl text-sm"
              >
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
                <option value="Cash">Cash</option>
                <option value="Bank Transfer">Bank Transfer</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="tx-desc" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Description
            </label>
            <input
              id="tx-desc"
              type="text"
              value={txDesc}
              onChange={(e) => setTxDesc(e.target.value)}
              placeholder="e.g., Matcha latte & study books"
              className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>

          {txError && (
            <p className="text-xs text-[#C1125B]" role="alert">
              {txError}
            </p>
          )}

          <div className="pt-3 border-t border-[var(--border-subtle)] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setTxModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-medium text-white"
              style={{ background: 'linear-gradient(135deg, #A51D65, #D52B88)' }}
            >
              Save Entry
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Savings Goal Modal */}
      <Modal
        open={goalModalOpen}
        onClose={() => setGoalModalOpen(false)}
        title="New Savings Goal"
      >
        <form onSubmit={handleAddSavingsGoal} className="space-y-4">
          <div>
            <label htmlFor="sg-title" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Goal name
            </label>
            <input
              id="sg-title"
              type="text"
              value={sgTitle}
              onChange={(e) => setSgTitle(e.target.value)}
              placeholder="e.g., Europe Autumn Trip"
              className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sg-target" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Target amount ({currency})
              </label>
              <input
                id="sg-target"
                type="number"
                min={1}
                value={sgTarget}
                onChange={(e) => setSgTarget(e.target.value)}
                className="planner-input w-full px-3 py-2.5 rounded-xl text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="sg-saved" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Saved so far
              </label>
              <input
                id="sg-saved"
                type="number"
                min={0}
                value={sgSaved}
                onChange={(e) => setSgSaved(e.target.value)}
                className="planner-input w-full px-3 py-2.5 rounded-xl text-sm tabular-nums"
              />
            </div>
          </div>
          <div>
            <label htmlFor="sg-date" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Target date
            </label>
            <input
              id="sg-date"
              type="date"
              value={sgDate}
              onChange={(e) => setSgDate(e.target.value)}
              className="planner-input w-full px-3 py-2.5 rounded-xl text-sm"
            />
          </div>
          {sgError && (
            <p className="text-xs text-[#C1125B]" role="alert">
              {sgError}
            </p>
          )}
          <div className="pt-3 border-t border-[var(--border-subtle)] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setGoalModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-medium text-white"
              style={{ background: 'linear-gradient(135deg, #A51D65, #D52B88)' }}
            >
              Save Goal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
