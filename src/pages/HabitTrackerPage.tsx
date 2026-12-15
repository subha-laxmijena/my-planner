import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Code2,
  Droplets,
  Dumbbell,
  Feather,
  Flame,
  Heart,
  Moon,
  Plus,
  Sparkles,
  Sun,
  Target,
  Trash2,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePlanner } from '../context/PlannerContext';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import {
  addDaysISO,
  calculateHabitStreaks,
  getTodayISO,
} from '../utils/plannerMath';
import { generateId } from '../utils/storage';
import type { HabitCategory, HabitItem } from '../types/planner';

const HABIT_ICONS: Record<string, LucideIcon> = {
  Sun,
  Droplets,
  Dumbbell,
  BookOpen,
  Sparkles,
  Feather,
  Moon,
  Code2,
  Heart,
  Target,
};

const HABIT_CATEGORIES: HabitCategory[] = [
  'Morning',
  'Health',
  'Study',
  'Self-Care',
  'Mindfulness',
  'Career',
  'Evening',
];

const QUICK_HABIT_IDEAS: { name: string; icon: string; category: HabitCategory }[] = [
  { name: 'Wake up early', icon: 'Sun', category: 'Morning' },
  { name: 'Drink 8 glasses of water', icon: 'Droplets', category: 'Health' },
  { name: 'Move body / exercise', icon: 'Dumbbell', category: 'Health' },
  { name: 'Study 1 focused hour', icon: 'Target', category: 'Study' },
  { name: 'Read 20 pages', icon: 'BookOpen', category: 'Mindfulness' },
  { name: 'Skincare ritual', icon: 'Sparkles', category: 'Self-Care' },
  { name: 'Evening journal', icon: 'Feather', category: 'Evening' },
  { name: 'Practice coding', icon: 'Code2', category: 'Career' },
];

export const HabitTrackerPage: React.FC = () => {
  const { data, updateData, celebrate } = usePlanner();
  const todayISO = getTodayISO();

  const now = new Date();
  const [gridMonth, setGridMonth] = useState(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  );
  const [modalOpen, setModalOpen] = useState(false);

  // Modal fields
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('Sparkles');
  const [category, setCategory] = useState<HabitCategory>('Health');
  const [frequency, setFrequency] = useState<HabitItem['frequency']>('Daily');
  const [error, setError] = useState('');

  const daysInGridMonth = useMemo(() => {
    const [y, m] = gridMonth.split('-').map(Number);
    const count = new Date(y, m, 0).getDate();
    return Array.from({ length: count }, (_, idx) => {
      const day = idx + 1;
      return {
        day,
        iso: `${gridMonth}-${String(day).padStart(2, '0')}`,
      };
    });
  }, [gridMonth]);

  // Weekly chart data (last 7 days) strictly from saved check-ins
  const weeklyData = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const iso = addDaysISO(todayISO, -i);
      const completed = data.habits.filter((h) => h.completedDates.includes(iso)).length;
      const dt = new Date(iso + 'T12:00:00');
      const label = dt.toLocaleDateString('en-US', { weekday: 'short' });
      days.push({ day: label, completed, total: data.habits.length });
    }
    return days;
  }, [data.habits, todayISO]);

  // Monthly habit consistency chart (per-habit %)
  const consistencyData = useMemo(() => {
    return data.habits.map((h) => {
      const stats = calculateHabitStreaks(h.completedDates, todayISO);
      return {
        name: h.name.length > 16 ? `${h.name.slice(0, 15)}…` : h.name,
        rate: stats.completionRate30Days,
      };
    });
  }, [data.habits, todayISO]);

  const handleToggleDate = (habitId: string, iso: string) => {
    let completedTodayAll = false;
    updateData((prev) => {
      const nextHabits = prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const exists = h.completedDates.includes(iso);
        const nextDates = exists
          ? h.completedDates.filter((d) => d !== iso)
          : [...h.completedDates, iso];
        return { ...h, completedDates: nextDates };
      });
      if (
        iso === todayISO &&
        nextHabits.length > 0 &&
        nextHabits.every((h) => h.completedDates.includes(todayISO))
      ) {
        completedTodayAll = true;
      }
      return { ...prev, habits: nextHabits };
    });
    if (completedTodayAll) {
      celebrate('Every single habit completed today!');
    }
  };

  const handleCreateHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a habit name.');
      return;
    }
    const created: HabitItem = {
      id: generateId('hab'),
      name: name.trim(),
      icon,
      category,
      frequency,
      completedDates: [],
      createdAt: todayISO,
    };
    updateData((prev) => ({ ...prev, habits: [...prev.habits, created] }));
    setName('');
    setError('');
    setModalOpen(false);
  };

  const handleQuickAdd = (idea: { name: string; icon: string; category: HabitCategory }) => {
    if (data.habits.some((h) => h.name.toLowerCase() === idea.name.toLowerCase())) return;
    updateData((prev) => ({
      ...prev,
      habits: [
        ...prev.habits,
        {
          id: generateId('hab'),
          name: idea.name,
          icon: idea.icon,
          category: idea.category,
          frequency: 'Daily',
          completedDates: [],
          createdAt: todayISO,
        },
      ],
    }));
  };

  const handleDeleteHabit = (habitId: string) => {
    updateData((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== habitId),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-3xl font-semibold text-[var(--text-primary)]">
            Habit Tracker
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Build gentle, unbreakable daily rituals — click any day to check in
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setName('');
            setError('');
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white whitespace-nowrap shrink-0"
          style={{
            background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)',
          }}
        >
          <Plus className="w-4 h-4" />
          New Habit
        </button>
      </div>

      {data.habits.length === 0 ? (
        <div className="space-y-5">
          <EmptyState
            icon={Sparkles}
            title="Start your daily rituals"
            description="Create custom habits or tap one of the classic starter ideas below to begin tracking your streaks."
            actionLabel="Create Custom Habit"
            onAction={() => setModalOpen(true)}
          />
          <section className="planner-card rounded-2xl p-5">
            <h3 className="font-editorial text-lg font-semibold text-[var(--text-primary)] mb-3">
              Quick-Add Habit Ideas
            </h3>
            <div className="flex flex-wrap gap-2">
              {QUICK_HABIT_IDEAS.map((idea) => (
                <button
                  key={idea.name}
                  type="button"
                  onClick={() => handleQuickAdd(idea)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] hover:border-[var(--accent-bright)] text-[var(--text-primary)] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  {idea.name}
                </button>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <>
          {/* Today's Habit Cards */}
          <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" aria-label="Today's habits">
            {data.habits.map((habit) => {
              const IconComp = HABIT_ICONS[habit.icon] ?? Sparkles;
              const stats = calculateHabitStreaks(habit.completedDates, todayISO);
              return (
                <article
                  key={habit.id}
                  className="planner-card planner-card-interactive rounded-2xl p-5 flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleToggleDate(habit.id, todayISO)}
                        aria-label={
                          stats.completedToday
                            ? `Uncheck ${habit.name} for today`
                            : `Complete ${habit.name} for today`
                        }
                        className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all shrink-0 ${
                          stats.completedToday
                            ? 'text-white border-transparent shadow-sm scale-[1.03]'
                            : 'bg-[var(--bg-surface-soft)] border-[var(--border-strong)] text-[var(--accent-primary)] hover:bg-[var(--accent-tint)]'
                        }`}
                        style={
                          stats.completedToday
                            ? { background: 'linear-gradient(135deg, #A51D65 0%, #EA4DAB 100%)' }
                            : undefined
                        }
                      >
                        {stats.completedToday ? (
                          <Check className="w-5 h-5 stroke-[2.5]" />
                        ) : (
                          <IconComp className="w-4 h-4" />
                        )}
                      </button>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-base text-[var(--text-primary)] truncate">
                          {habit.name}
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5">
                          {habit.category} · {habit.frequency}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteHabit(habit.id)}
                      aria-label={`Delete habit ${habit.name}`}
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[#C1125B]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-sm font-semibold tabular-nums text-[var(--text-primary)] inline-flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5 text-[var(--accent-bright)]" />
                        {stats.currentStreak}d
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">Streak</p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                        {stats.longestStreak}d
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">Longest</p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold tabular-nums text-[var(--accent-primary)]">
                        {stats.completionRate30Days}%
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">30-day rate</p>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>

          {/* Monthly Habit Grid */}
          <section className="planner-card rounded-2xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                  Monthly Habit Grid
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Tap any square to log or update completion
                </p>
              </div>
              <input
                type="month"
                value={gridMonth}
                onChange={(e) => e.target.value && setGridMonth(e.target.value)}
                aria-label="Select habit grid month"
                className="planner-input px-3 py-1.5 rounded-xl text-xs tabular-nums"
              />
            </div>

            <div className="overflow-x-auto pb-2">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr>
                    <th className="text-left py-2 pr-4 font-semibold text-[var(--text-secondary)] min-w-[160px]">
                      Habit
                    </th>
                    {daysInGridMonth.map((d) => (
                      <th
                        key={d.iso}
                        className={`px-0.5 py-2 text-center font-medium tabular-nums ${
                          d.iso === todayISO
                            ? 'text-[var(--accent-bright)] font-bold'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {d.day}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {data.habits.map((h) => (
                    <tr key={h.id}>
                      <td className="py-2.5 pr-4 font-medium text-[var(--text-primary)] truncate max-w-[180px]">
                        {h.name}
                      </td>
                      {daysInGridMonth.map((d) => {
                        const done = h.completedDates.includes(d.iso);
                        return (
                          <td key={d.iso} className="p-0.5 text-center">
                            <button
                              type="button"
                              onClick={() => handleToggleDate(h.id, d.iso)}
                              aria-label={`${h.name} on ${d.iso}: ${done ? 'completed' : 'not completed'}`}
                              className={`w-5 h-5 rounded-md mx-auto block transition-all ${
                                done
                                  ? 'shadow-xs scale-100'
                                  : 'bg-[var(--bg-muted)]/75 hover:bg-[var(--accent-soft)]/50'
                              }`}
                              style={
                                done
                                  ? { background: 'linear-gradient(135deg, #D52B88, #EA4DAB)' }
                                  : undefined
                              }
                            />
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Weekly & Monthly Progress Charts */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <article className="planner-card rounded-2xl p-6">
              <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                Weekly Completion Trend
              </h3>
              <p className="text-xs text-[var(--text-muted)] mb-4">
                Habits completed each day over the last 7 days
              </p>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(165,29,101,0.12)" />
                    <XAxis dataKey="day" tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: 'var(--text-muted)' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="completed" name="Completed" fill="#D52B88" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>

            <article className="planner-card rounded-2xl p-6">
              <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                30-Day Consistency by Habit
              </h3>
              <p className="text-xs text-[var(--text-muted)] mb-4">
                See which rituals are sticking strongest
              </p>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={consistencyData}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(165,29,101,0.12)" />
                    <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                    <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11, fill: 'var(--text-primary)' }} />
                    <Tooltip
                      formatter={(val) => [`${Number(val ?? 0)}%`, '30-day consistency']}
                      contentStyle={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-subtle)',
                        borderRadius: 12,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="rate" fill="#EA4DAB" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>
          </section>
        </>
      )}

      {/* Create Habit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create New Habit"
        subtitle="Start small and stay kind to yourself."
      >
        <form onSubmit={handleCreateHabit} className="space-y-4">
          <div>
            <label htmlFor="hab-name" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Habit name
            </label>
            <input
              id="hab-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Drink 8 glasses of water"
              className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
            {error && (
              <p className="mt-1 text-xs text-[#C1125B]" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="hab-cat" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Category
              </label>
              <select
                id="hab-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as HabitCategory)}
                className="planner-input w-full px-3 py-2.5 rounded-xl text-sm"
              >
                {HABIT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="hab-freq" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Frequency
              </label>
              <select
                id="hab-freq"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as HabitItem['frequency'])}
                className="planner-input w-full px-3 py-2.5 rounded-xl text-sm"
              >
                <option value="Daily">Daily</option>
                <option value="Weekdays">Weekdays</option>
                <option value="5x Week">5x Week</option>
                <option value="3x Week">3x Week</option>
              </select>
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
              Choose icon
            </span>
            <div className="flex flex-wrap gap-2">
              {Object.entries(HABIT_ICONS).map(([key, IconComp]) => {
                const active = icon === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setIcon(key)}
                    aria-label={`Choose ${key} icon`}
                    className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all ${
                      active
                        ? 'bg-[var(--accent-tint)] border-[var(--accent-bright)] text-[var(--accent-primary)]'
                        : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
                    }`}
                  >
                    <IconComp className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl text-sm font-medium text-white"
              style={{
                background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)',
              }}
            >
              Add Habit
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
