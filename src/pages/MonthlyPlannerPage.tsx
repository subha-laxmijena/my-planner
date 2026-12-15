import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Calendar as CalendarIcon,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Flag,
  Plus,
  Sparkles,
  Star,
  Target,
  Trash2,
  Wallet,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { CircularProgress } from '../components/ui/CircularProgress';
import { MonthlyCalendarPanel } from '../components/planner/MonthlyCalendarPanel';
import {
  MONTH_SHORT_NAMES,
  calculateMonthlyOverviewStats,
  formatCurrency,
  formatDisplayDate,
  formatMonthYearHeading,
  getMonthKey,
  getMonthWeeks,
  shiftMonthKey,
} from '../utils/plannerMath';
import { generateId } from '../utils/storage';
import type {
  MonthlyMilestoneItem,
  MonthlyPriorityCategory,
  PriorityLevel,
} from '../types/planner';

const PRIORITY_CATEGORIES: MonthlyPriorityCategory[] = [
  'Personal',
  'Career',
  'Academic',
  'Finance',
  'Health',
  'Lifestyle',
];

const MILESTONE_TAGS: MonthlyMilestoneItem['tag'][] = [
  'Milestone',
  'Deadline',
  'Event',
  'Personal',
];

function getInitialMonthKey(plannerYear: number): string {
  const now = new Date();
  if (now.getFullYear() === plannerYear) {
    return getMonthKey(plannerYear, now.getMonth());
  }
  return getMonthKey(plannerYear, 0);
}

export const MonthlyPlannerPage: React.FC = () => {
  const { data, getMonthlyPlan, updateMonthlyPlan, setActivePage, celebrate } = usePlanner();

  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    getInitialMonthKey(data.profile.plannerYear)
  );

  // Priority form state
  const [priorityTitle, setPriorityTitle] = useState('');
  const [priorityCategory, setPriorityCategory] =
    useState<MonthlyPriorityCategory>('Personal');
  const [priorityLevel, setPriorityLevel] = useState<PriorityLevel>('High');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'active' | 'done'>('all');
  const [priorityError, setPriorityError] = useState('');

  // Key date / milestone form state
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneDay, setMilestoneDay] = useState('15');
  const [milestoneTag, setMilestoneTag] = useState<MonthlyMilestoneItem['tag']>('Milestone');
  const [milestoneError, setMilestoneError] = useState('');

  const [selectedYear, selectedMonthNum] = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    return [y || data.profile.plannerYear, m || 1];
  }, [selectedMonth, data.profile.plannerYear]);

  const daysInSelectedMonth = useMemo(
    () => new Date(selectedYear, selectedMonthNum, 0).getDate(),
    [selectedYear, selectedMonthNum]
  );

  const plan = getMonthlyPlan(selectedMonth);
  const weekRanges = useMemo(() => getMonthWeeks(selectedMonth), [selectedMonth]);

  // Ensure weeklyFocus entries align with weekRanges for this month
  const alignedWeeks = useMemo(
    () =>
      weekRanges.map((range) => {
        const existing = plan.weeklyFocus.find((w) => w.weekNumber === range.weekNumber);
        return {
          range,
          data: existing ?? {
            weekNumber: range.weekNumber,
            focusTitle: '',
            notes: '',
            completed: false,
          },
        };
      }),
    [weekRanges, plan.weeklyFocus]
  );

  const stats = useMemo(
    () =>
      calculateMonthlyOverviewStats(
        plan,
        data.goals,
        data.calendarEvents,
        data.habits,
        data.finance.transactions,
        selectedMonth
      ),
    [plan, data.goals, data.calendarEvents, data.habits, data.finance.transactions, selectedMonth]
  );

  const goalsInMonth = useMemo(
    () =>
      data.goals
        .filter((g) => g.targetDate.startsWith(selectedMonth))
        .sort((a, b) => a.targetDate.localeCompare(b.targetDate)),
    [data.goals, selectedMonth]
  );

  const calendarEventsInMonth = useMemo(
    () =>
      data.calendarEvents
        .filter((ev) => ev.date.startsWith(selectedMonth))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [data.calendarEvents, selectedMonth]
  );

  const sortedMilestones = useMemo(
    () => [...plan.keyDates].sort((a, b) => a.date.localeCompare(b.date)),
    [plan.keyDates]
  );

  const filteredPriorities = useMemo(() => {
    if (priorityFilter === 'active') return plan.topPriorities.filter((p) => !p.completed);
    if (priorityFilter === 'done') return plan.topPriorities.filter((p) => p.completed);
    return plan.topPriorities;
  }, [plan.topPriorities, priorityFilter]);

  const monthsWithActivity = useMemo(() => {
    const active = new Set<string>();
    for (const [k, mp] of Object.entries(data.monthlyPlans ?? {})) {
      if (
        mp.theme.trim() ||
        mp.mantra.trim() ||
        mp.topPriorities.length > 0 ||
        mp.keyDates.length > 0 ||
        mp.weeklyFocus.some((w) => w.focusTitle.trim() || w.notes.trim())
      ) {
        active.add(k);
      }
    }
    for (const ev of data.calendarEvents) {
      active.add(ev.date.slice(0, 7));
    }
    for (const g of data.goals) {
      if (g.targetDate) active.add(g.targetDate.slice(0, 7));
    }
    return active;
  }, [data.monthlyPlans, data.calendarEvents, data.goals]);

  const handleAddPriority = (e: React.FormEvent) => {
    e.preventDefault();
    if (!priorityTitle.trim()) {
      setPriorityError('Please enter a priority for this month.');
      return;
    }
    setPriorityError('');
    updateMonthlyPlan(selectedMonth, (curr) => ({
      ...curr,
      topPriorities: [
        ...curr.topPriorities,
        {
          id: generateId('mprio'),
          title: priorityTitle.trim(),
          category: priorityCategory,
          priority: priorityLevel,
          completed: false,
        },
      ],
    }));
    setPriorityTitle('');
  };

  const handleTogglePriority = (id: string) => {
    let completedNow = false;
    updateMonthlyPlan(selectedMonth, (curr) => ({
      ...curr,
      topPriorities: curr.topPriorities.map((p) => {
        if (p.id !== id) return p;
        completedNow = !p.completed;
        return { ...p, completed: !p.completed };
      }),
    }));
    if (completedNow) celebrate('Monthly priority completed!');
  };

  const handleDeletePriority = (id: string) => {
    updateMonthlyPlan(selectedMonth, (curr) => ({
      ...curr,
      topPriorities: curr.topPriorities.filter((p) => p.id !== id),
    }));
  };

  const handleUpdateWeek = (
    weekNumber: number,
    patch: { focusTitle?: string; notes?: string; completed?: boolean }
  ) => {
    let celebratedWeek = false;
    updateMonthlyPlan(selectedMonth, (curr) => {
      const existing = curr.weeklyFocus.find((w) => w.weekNumber === weekNumber);
      const nextList = weekRanges.map((r) => {
        const prev = curr.weeklyFocus.find((w) => w.weekNumber === r.weekNumber) ?? {
          weekNumber: r.weekNumber,
          focusTitle: '',
          notes: '',
          completed: false,
        };
        if (r.weekNumber !== weekNumber) return prev;
        if (patch.completed && !existing?.completed) celebratedWeek = true;
        return { ...prev, ...patch };
      });
      return { ...curr, weeklyFocus: nextList };
    });
    if (celebratedWeek) celebrate(`Week ${weekNumber} focus achieved!`);
  };

  const handleAddMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!milestoneTitle.trim()) {
      setMilestoneError('Please enter a milestone or key date title.');
      return;
    }
    const dayNum = Math.min(
      daysInSelectedMonth,
      Math.max(1, Number(milestoneDay) || 1)
    );
    const isoDate = `${selectedMonth}-${String(dayNum).padStart(2, '0')}`;
    setMilestoneError('');
    updateMonthlyPlan(selectedMonth, (curr) => ({
      ...curr,
      keyDates: [
        ...curr.keyDates,
        {
          id: generateId('mkey'),
          date: isoDate,
          title: milestoneTitle.trim(),
          tag: milestoneTag,
          completed: false,
        },
      ],
    }));
    setMilestoneTitle('');
  };

  const handleToggleMilestone = (id: string) => {
    let completedNow = false;
    updateMonthlyPlan(selectedMonth, (curr) => ({
      ...curr,
      keyDates: curr.keyDates.map((k) => {
        if (k.id !== id) return k;
        completedNow = !k.completed;
        return { ...k, completed: !k.completed };
      }),
    }));
    if (completedNow) celebrate('Monthly milestone reached!');
  };

  const handleDeleteMilestone = (id: string) => {
    updateMonthlyPlan(selectedMonth, (curr) => ({
      ...curr,
      keyDates: curr.keyDates.filter((k) => k.id !== id),
    }));
  };

  const yearChoices = [
    data.profile.plannerYear - 1,
    data.profile.plannerYear,
    data.profile.plannerYear + 1,
  ];

  return (
    <div className="space-y-6">
      {/* Page Header & Month Navigator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-editorial text-3xl font-semibold text-[var(--text-primary)]">
            Monthly Planner
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            {formatMonthYearHeading(selectedMonth)} &middot; Design your month with intention and clarity
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
            aria-label="Previous month"
            className="p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <select
            aria-label="Select planner year"
            value={selectedYear}
            onChange={(e) => {
              const nextY = Number(e.target.value);
              setSelectedMonth(getMonthKey(nextY, selectedMonthNum - 1));
            }}
            className="planner-input px-3 py-2 rounded-xl text-sm font-medium tabular-nums"
          >
            {yearChoices.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
            aria-label="Next month"
            className="p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)] transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setSelectedMonth(getInitialMonthKey(data.profile.plannerYear))}
            className="px-3.5 py-2 rounded-xl text-xs font-medium bg-[var(--accent-tint)] text-[var(--accent-primary)] hover:opacity-90 whitespace-nowrap"
          >
            {data.profile.plannerYear} Start
          </button>
        </div>
      </div>

      {/* 12-Month Editorial Ribbon */}
      <nav
        aria-label="Select month of the year"
        className="planner-card rounded-2xl p-2 grid grid-cols-6 sm:grid-cols-12 gap-1.5"
      >
        {MONTH_SHORT_NAMES.map((label, idx) => {
          const mKey = getMonthKey(selectedYear, idx);
          const isActive = mKey === selectedMonth;
          const hasData = monthsWithActivity.has(mKey);
          return (
            <button
              key={mKey}
              type="button"
              onClick={() => setSelectedMonth(mKey)}
              aria-pressed={isActive}
              aria-label={`Plan ${formatMonthYearHeading(mKey)}`}
              className={`relative py-2 px-1 rounded-xl text-xs font-medium transition-all whitespace-nowrap flex flex-col items-center justify-center gap-1 ${
                isActive
                  ? 'text-white shadow-sm'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] hover:text-[var(--text-primary)]'
              }`}
              style={
                isActive
                  ? {
                      background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)',
                    }
                  : undefined
              }
            >
              <span>{label}</span>
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full ${
                  hasData
                    ? isActive
                      ? 'bg-[#FCE3F1]'
                      : 'bg-[var(--accent-bright)]'
                    : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </nav>

      {/* Interactive Monthly Calendar Grid + Inline Add Event Panel */}
      <MonthlyCalendarPanel
        selectedMonth={selectedMonth}
        onChangeMonth={setSelectedMonth}
        milestones={plan.keyDates}
        goalsInMonth={goalsInMonth}
      />

      {/* Hero Row: Monthly Theme & Intention + Completion Ring & Live Cross-Section Metrics */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Theme & Mantra Editorial Card */}
        <div
          className="lg:col-span-7 rounded-2xl p-6 text-white relative overflow-hidden flex flex-col justify-between gap-5"
          style={{
            background:
              'linear-gradient(135deg, #4B1038 0%, #67143F 52%, #A51D65 100%)',
            boxShadow: '0 14px 36px -14px rgba(75, 16, 56, 0.5)',
          }}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#F28CCB] font-medium">
                Monthly Sanctuary &middot; {formatMonthYearHeading(selectedMonth)}
              </p>
              <h3 className="font-editorial text-2xl sm:text-3xl font-semibold mt-1 text-white">
                {plan.theme.trim() ? plan.theme : `${formatMonthYearHeading(selectedMonth)} Blueprint`}
              </h3>
            </div>
            <Sparkles className="w-5 h-5 text-[#F28CCB] shrink-0" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="monthly-theme"
                className="block text-xs font-medium text-[#FCE3F1]/85 mb-1.5"
              >
                Word or Theme of the Month
              </label>
              <input
                id="monthly-theme"
                type="text"
                value={plan.theme}
                onChange={(e) =>
                  updateMonthlyPlan(selectedMonth, (curr) => ({
                    ...curr,
                    theme: e.target.value,
                  }))
                }
                placeholder="e.g., Quiet Focus, Bold Growth..."
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white/12 border border-white/20 text-white placeholder:text-[#FCE3F1]/55 focus:outline-none focus:border-[#F28CCB]"
              />
            </div>

            <div>
              <label
                htmlFor="monthly-mantra"
                className="block text-xs font-medium text-[#FCE3F1]/85 mb-1.5"
              >
                Monthly Mantra / Intention
              </label>
              <input
                id="monthly-mantra"
                type="text"
                value={plan.mantra}
                onChange={(e) =>
                  updateMonthlyPlan(selectedMonth, (curr) => ({
                    ...curr,
                    mantra: e.target.value,
                  }))
                }
                placeholder="I move calmly toward what matters most..."
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white/12 border border-white/20 text-white placeholder:text-[#FCE3F1]/55 focus:outline-none focus:border-[#F28CCB]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="monthly-habit-focus"
              className="block text-xs font-medium text-[#FCE3F1]/85 mb-1.5"
            >
              Signature Habit Focus for {MONTH_SHORT_NAMES[selectedMonthNum - 1]}
            </label>
            <input
              id="monthly-habit-focus"
              type="text"
              value={plan.habitFocus}
              onChange={(e) =>
                updateMonthlyPlan(selectedMonth, (curr) => ({
                  ...curr,
                  habitFocus: e.target.value,
                }))
              }
              placeholder="e.g., 20-min morning walk, screen-free nights, 1 chapter daily..."
              className="w-full px-3.5 py-2 rounded-xl text-sm bg-white/10 border border-white/15 text-white placeholder:text-[#FCE3F1]/55 focus:outline-none focus:border-[#F28CCB]"
            />
          </div>
        </div>

        {/* Monthly Completion Ring & Cross-Section Overview */}
        <div className="lg:col-span-5 planner-card rounded-2xl p-6 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                Monthly Momentum
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Priorities, milestones &amp; weekly focus
              </p>
              <dl className="mt-3 space-y-1 text-xs">
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[var(--text-muted)]">Priorities</dt>
                  <dd className="font-semibold tabular-nums text-[var(--text-primary)]">
                    {stats.completedPriorities} / {stats.totalPriorities}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[var(--text-muted)]">Milestones</dt>
                  <dd className="font-semibold tabular-nums text-[var(--text-primary)]">
                    {stats.completedMilestones} / {stats.totalMilestones}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <dt className="text-[var(--text-muted)]">Weeks completed</dt>
                  <dd className="font-semibold tabular-nums text-[var(--text-primary)]">
                    {stats.completedWeeks} / {stats.totalWeeks}
                  </dd>
                </div>
              </dl>
            </div>

            <CircularProgress
              percentage={stats.completionPercent}
              size={108}
              strokeWidth={9}
              label={`${stats.completionPercent}%`}
              sublabel="complete"
              gradientId="monthlyProgressRing"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setActivePage('goals')}
              className="text-left p-2.5 rounded-xl bg-[var(--bg-surface-soft)] hover:bg-[var(--bg-muted)] transition-colors"
            >
              <div className="flex items-center justify-between text-[var(--accent-primary)]">
                <Target className="w-3.5 h-3.5" />
                <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
              </div>
              <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {stats.goalsDueCount} {stats.goalsDueCount === 1 ? 'goal' : 'goals'}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">Due this month</p>
            </button>

            <button
              type="button"
              onClick={() => setActivePage('calendar')}
              className="text-left p-2.5 rounded-xl bg-[var(--bg-surface-soft)] hover:bg-[var(--bg-muted)] transition-colors"
            >
              <div className="flex items-center justify-between text-[var(--accent-primary)]">
                <CalendarIcon className="w-3.5 h-3.5" />
                <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
              </div>
              <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {stats.eventsCount} {stats.eventsCount === 1 ? 'event' : 'events'}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">On calendar</p>
            </button>

            <button
              type="button"
              onClick={() => setActivePage('habits')}
              className="text-left p-2.5 rounded-xl bg-[var(--bg-surface-soft)] hover:bg-[var(--bg-muted)] transition-colors"
            >
              <div className="flex items-center justify-between text-[var(--accent-primary)]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
              </div>
              <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                {stats.habitCheckinsCount}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">Habit check-ins</p>
            </button>

            <button
              type="button"
              onClick={() => setActivePage('finance')}
              className="text-left p-2.5 rounded-xl bg-[var(--bg-surface-soft)] hover:bg-[var(--bg-muted)] transition-colors"
            >
              <div className="flex items-center justify-between text-[var(--accent-primary)]">
                <Wallet className="w-3.5 h-3.5" />
                <ArrowUpRight className="w-3.5 h-3.5 opacity-60" />
              </div>
              <p className="mt-1 text-sm font-semibold tabular-nums text-[var(--text-primary)] truncate">
                {formatCurrency(stats.monthlyExpenses, data.profile.currency)}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">Logged spend</p>
            </button>
          </div>
        </div>
      </section>

      {/* Main 2-Column Spread */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Monthly Priorities + Week-by-Week Focus */}
        <div className="lg:col-span-7 space-y-6">
          {/* Monthly Priorities */}
          <section className="planner-card rounded-2xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                  Top Monthly Priorities
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Choose the key outcomes that will define {MONTH_SHORT_NAMES[selectedMonthNum - 1]}
                </p>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-muted)]">
                {(['all', 'active', 'done'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setPriorityFilter(tab)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors ${
                      priorityFilter === tab
                        ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] font-semibold shadow-xs'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={handleAddPriority}
              className="p-4 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] space-y-3"
            >
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="flex-1">
                  <label htmlFor="monthly-prio-title" className="sr-only">
                    Monthly priority title
                  </label>
                  <input
                    id="monthly-prio-title"
                    type="text"
                    value={priorityTitle}
                    onChange={(e) => setPriorityTitle(e.target.value)}
                    placeholder="Add a major priority for this month..."
                    className="planner-input w-full px-3.5 py-2 rounded-xl text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-white whitespace-nowrap shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)',
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Priority
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Priority category"
                  value={priorityCategory}
                  onChange={(e) =>
                    setPriorityCategory(e.target.value as MonthlyPriorityCategory)
                  }
                  className="planner-input px-3 py-1.5 rounded-xl text-xs"
                >
                  {PRIORITY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Priority level"
                  value={priorityLevel}
                  onChange={(e) => setPriorityLevel(e.target.value as PriorityLevel)}
                  className="planner-input px-3 py-1.5 rounded-xl text-xs"
                >
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="Low">Low Priority</option>
                </select>
              </div>

              {priorityError && (
                <p className="text-xs text-[#C1125B]" role="alert">
                  {priorityError}
                </p>
              )}
            </form>

            {filteredPriorities.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-5 text-center border border-dashed border-[var(--border-subtle)] rounded-xl">
                {plan.topPriorities.length === 0
                  ? `No priorities planned for ${formatMonthYearHeading(selectedMonth)} yet.`
                  : 'No priorities match this filter.'}
              </p>
            ) : (
              <ul className="space-y-2">
                {filteredPriorities.map((item) => (
                  <motion.li
                    key={item.id}
                    layout
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-colors ${
                      item.completed
                        ? 'bg-[var(--bg-surface-soft)] border-[var(--border-subtle)] opacity-80'
                        : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleTogglePriority(item.id)}
                      aria-label={
                        item.completed
                          ? `Mark monthly priority ${item.title} incomplete`
                          : `Mark monthly priority ${item.title} complete`
                      }
                      className="flex items-center gap-3 text-left flex-1 min-w-0"
                    >
                      <span
                        className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                          item.completed
                            ? 'bg-[var(--accent-bright)] border-[var(--accent-bright)] text-white'
                            : 'border-[var(--accent-primary)] bg-[var(--bg-surface)]'
                        }`}
                      >
                        {item.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium truncate ${
                            item.completed
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          {item.category} &middot; {item.priority} priority
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeletePriority(item.id)}
                      aria-label={`Delete monthly priority ${item.title}`}
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[#C1125B] shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </motion.li>
                ))}
              </ul>
            )}
          </section>

          {/* Week-by-Week Focus Breakdown */}
          <section className="planner-card rounded-2xl p-6 space-y-4">
            <div>
              <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                Week-by-Week Focus
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Break {formatMonthYearHeading(selectedMonth)} into calm, achievable weekly sprints
              </p>
            </div>

            <div className="space-y-3">
              {alignedWeeks.map(({ range, data: week }) => (
                <div
                  key={range.weekNumber}
                  className={`p-4 rounded-xl border transition-colors ${
                    week.completed
                      ? 'bg-[var(--accent-tint)]/35 border-[var(--border-strong)]'
                      : 'bg-[var(--bg-surface-soft)] border-[var(--border-subtle)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3 mb-2.5">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateWeek(range.weekNumber, {
                            completed: !week.completed,
                          })
                        }
                        aria-label={
                          week.completed
                            ? `Mark Week ${range.weekNumber} incomplete`
                            : `Mark Week ${range.weekNumber} complete`
                        }
                        className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                          week.completed
                            ? 'bg-[var(--accent-bright)] border-[var(--accent-bright)] text-white'
                            : 'border-[var(--accent-primary)] bg-[var(--bg-surface)]'
                        }`}
                      >
                        {week.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                      </button>
                      <span className="font-editorial text-base font-semibold text-[var(--text-primary)]">
                        Week {range.weekNumber}
                      </span>
                      <span className="text-xs text-[var(--text-muted)] tabular-nums">
                        {range.label}
                      </span>
                    </div>
                    {week.completed && (
                      <span className="text-[11px] font-medium text-[var(--accent-primary)]">
                        Completed
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    <input
                      type="text"
                      value={week.focusTitle}
                      onChange={(e) =>
                        handleUpdateWeek(range.weekNumber, {
                          focusTitle: e.target.value,
                        })
                      }
                      aria-label={`Week ${range.weekNumber} primary focus`}
                      placeholder={`Main focus for Week ${range.weekNumber} (${range.label})...`}
                      className="planner-input w-full px-3 py-2 rounded-xl text-sm"
                    />
                    <textarea
                      rows={2}
                      value={week.notes}
                      onChange={(e) =>
                        handleUpdateWeek(range.weekNumber, {
                          notes: e.target.value,
                        })
                      }
                      aria-label={`Week ${range.weekNumber} notes`}
                      placeholder="Key tasks, appointments, or energy notes for this week..."
                      className="planner-input w-full px-3 py-2 rounded-xl text-xs resize-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Key Dates & Milestones, Goals Due This Month, Monthly Review */}
        <div className="lg:col-span-5 space-y-6">
          {/* Key Dates & Milestones */}
          <section className="planner-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                  Key Dates &amp; Milestones
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Deadlines, celebrations &amp; anchor dates
                </p>
              </div>
              <Flag className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
            </div>

            <form
              onSubmit={handleAddMilestone}
              className="p-3.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] space-y-2.5"
            >
              <div>
                <label htmlFor="milestone-title" className="sr-only">
                  Milestone title
                </label>
                <input
                  id="milestone-title"
                  type="text"
                  value={milestoneTitle}
                  onChange={(e) => setMilestoneTitle(e.target.value)}
                  placeholder="Add an important date or milestone..."
                  className="planner-input w-full px-3 py-2 rounded-xl text-xs"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label htmlFor="milestone-day" className="text-[11px] text-[var(--text-muted)]">
                  Day
                </label>
                <input
                  id="milestone-day"
                  type="number"
                  min={1}
                  max={daysInSelectedMonth}
                  value={milestoneDay}
                  onChange={(e) => setMilestoneDay(e.target.value)}
                  className="planner-input w-16 px-2.5 py-1.5 rounded-xl text-xs tabular-nums"
                />
                <select
                  aria-label="Milestone tag"
                  value={milestoneTag}
                  onChange={(e) =>
                    setMilestoneTag(e.target.value as MonthlyMilestoneItem['tag'])
                  }
                  className="planner-input flex-1 min-w-[100px] px-2.5 py-1.5 rounded-xl text-xs"
                >
                  {MILESTONE_TAGS.map((tag) => (
                    <option key={tag} value={tag}>
                      {tag}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-xl text-xs font-medium text-white bg-[var(--accent-primary)] whitespace-nowrap"
                >
                  Add
                </button>
              </div>
              {milestoneError && (
                <p className="text-xs text-[#C1125B]" role="alert">
                  {milestoneError}
                </p>
              )}
            </form>

            {sortedMilestones.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-3 text-center">
                No milestones added for {MONTH_SHORT_NAMES[selectedMonthNum - 1]} yet.
              </p>
            ) : (
              <ul className="space-y-2">
                {sortedMilestones.map((ms) => (
                  <li
                    key={ms.id}
                    className="flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl bg-[var(--bg-surface-soft)]"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleMilestone(ms.id)}
                      aria-label={
                        ms.completed
                          ? `Mark milestone ${ms.title} incomplete`
                          : `Mark milestone ${ms.title} complete`
                      }
                      className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                          ms.completed
                            ? 'bg-[var(--accent-bright)] border-[var(--accent-bright)] text-white'
                            : 'border-[var(--border-strong)] bg-[var(--bg-surface)]'
                        }`}
                      >
                        {ms.completed && <Check className="w-3 h-3" />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium truncate ${
                            ms.completed
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {ms.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          {formatDisplayDate(ms.date, data.profile.dateFormat)} &middot; {ms.tag}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteMilestone(ms.id)}
                      aria-label={`Delete milestone ${ms.title}`}
                      className="p-1 text-[var(--text-muted)] hover:text-[#C1125B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Calendar events synced for this month */}
            {calendarEventsInMonth.length > 0 && (
              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-secondary)]">
                    From Your Calendar ({calendarEventsInMonth.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setActivePage('calendar')}
                    className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
                  >
                    Open Calendar
                  </button>
                </div>
                <ul className="space-y-1.5">
                  {calendarEventsInMonth.slice(0, 5).map((ev) => (
                    <li
                      key={ev.id}
                      className="flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-lg bg-[var(--accent-tint)]/40"
                    >
                      <span className="font-medium text-[var(--text-primary)] truncate">
                        {ev.title}
                      </span>
                      <span className="text-[var(--text-muted)] tabular-nums shrink-0">
                        {formatDisplayDate(ev.date, data.profile.dateFormat)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Goals Targeting This Month */}
          <section className="planner-card rounded-2xl p-6 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                  Goals Due in {MONTH_SHORT_NAMES[selectedMonthNum - 1]}
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Synced automatically from My Goals
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('goals')}
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline whitespace-nowrap"
              >
                Manage Goals
              </button>
            </div>

            {goalsInMonth.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-3 text-center border border-dashed border-[var(--border-subtle)] rounded-xl">
                No goals have a target date in {formatMonthYearHeading(selectedMonth)}.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {goalsInMonth.map((g) => (
                  <li
                    key={g.id}
                    className="p-3 rounded-xl bg-[var(--bg-surface-soft)] space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {g.title}
                      </span>
                      <span className="text-xs font-semibold tabular-nums text-[var(--accent-primary)] shrink-0">
                        {g.progress}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--bg-muted)] overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.min(100, Math.max(0, g.progress))}%`,
                          background: 'linear-gradient(90deg, #A51D65, #EA4DAB)',
                        }}
                      />
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      {g.category} &middot; Target {formatDisplayDate(g.targetDate, data.profile.dateFormat)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* End-of-Month Review & Reflection */}
          <section className="planner-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                  Monthly Reflection
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Capture wins, lessons &amp; your rating for {MONTH_SHORT_NAMES[selectedMonthNum - 1]}
                </p>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
                How did this month feel?
              </span>
              <div
                className="flex items-center gap-1.5"
                role="radiogroup"
                aria-label="Rate this month from 1 to 5 stars"
              >
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= plan.monthRating;
                  return (
                    <button
                      key={star}
                      type="button"
                      role="radio"
                      aria-checked={plan.monthRating === star}
                      aria-label={`Rate month ${star} out of 5`}
                      onClick={() =>
                        updateMonthlyPlan(selectedMonth, (curr) => ({
                          ...curr,
                          monthRating: curr.monthRating === star ? 0 : star,
                        }))
                      }
                      className="p-1.5 rounded-lg hover:bg-[var(--bg-muted)] transition-colors"
                    >
                      <Star
                        className={`w-5 h-5 transition-colors ${
                          active
                            ? 'fill-[#D52B88] text-[#D52B88]'
                            : 'text-[var(--border-strong)]'
                        }`}
                      />
                    </button>
                  );
                })}
                {plan.monthRating > 0 && (
                  <span className="ml-1.5 text-xs font-medium tabular-nums text-[var(--text-muted)]">
                    {plan.monthRating} / 5
                  </span>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="monthly-wins"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Biggest Wins &amp; Favourite Memories
              </label>
              <textarea
                id="monthly-wins"
                rows={3}
                value={plan.wins}
                onChange={(e) =>
                  updateMonthlyPlan(selectedMonth, (curr) => ({
                    ...curr,
                    wins: e.target.value,
                  }))
                }
                placeholder="What are you proud of achieving or experiencing this month?"
                className="planner-input w-full p-3 rounded-xl text-sm resize-none"
              />
            </div>

            <div>
              <label
                htmlFor="monthly-lessons"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
              >
                Lessons Learned &amp; Carry Forward
              </label>
              <textarea
                id="monthly-lessons"
                rows={3}
                value={plan.lessons}
                onChange={(e) =>
                  updateMonthlyPlan(selectedMonth, (curr) => ({
                    ...curr,
                    lessons: e.target.value,
                  }))
                }
                placeholder="What will you refine or bring into next month?"
                className="planner-input w-full p-3 rounded-xl text-sm resize-none"
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
