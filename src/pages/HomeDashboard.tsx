import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  Bookmark,
  Calendar as CalendarIcon,
  Check,
  Edit3,
  Flame,
  Heart,
  Plus,
  RefreshCw,
  Smile,
  Sparkles,
  Sun,
  CloudRain,
  Zap,
  Moon,
  Wind,
  AlertCircle,
  Trash2,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { CircularProgress } from '../components/ui/CircularProgress';
import {
  calculateGoalSummary,
  calculateOverallHabitSummary,
  calculateYearProgress,
  formatDisplayDate,
  getDailyQuote,
  getTodayISO,
} from '../utils/plannerMath';
import { CURATED_ASSETS, generateId } from '../utils/storage';
import type { MoodOption } from '../types/planner';

const MOOD_OPTIONS: { mood: MoodOption; icon: React.ComponentType<{ className?: string }>; tone: string }[] = [
  { mood: 'Happy', icon: Sun, tone: '#D52B88' },
  { mood: 'Excited', icon: Sparkles, tone: '#EA4DAB' },
  { mood: 'Calm', icon: Wind, tone: '#A51D65' },
  { mood: 'Productive', icon: Zap, tone: '#67143F' },
  { mood: 'Tired', icon: Moon, tone: '#8C5678' },
  { mood: 'Anxious', icon: AlertCircle, tone: '#9D3B6F' },
  { mood: 'Sad', icon: CloudRain, tone: '#7A5488' },
  { mood: 'Grateful', icon: Heart, tone: '#D52B88' },
];

export const HomeDashboard: React.FC = () => {
  const {
    data,
    updateData,
    setActivePage,
    getDailyPlan,
    updateDailyPlan,
    celebrate,
  } = usePlanner();

  const now = new Date();
  const todayISO = getTodayISO(now);
  const dailyQuote = getDailyQuote(now);
  const yearProgress = useMemo(
    () => calculateYearProgress(now, data.profile.plannerYear),
    [data.profile.plannerYear, todayISO]
  );
  const goalSummary = useMemo(() => calculateGoalSummary(data.goals), [data.goals]);
  const habitSummary = useMemo(
    () => calculateOverallHabitSummary(data.habits, todayISO),
    [data.habits, todayISO]
  );

  // Priorities state
  const todayPlan = getDailyPlan(todayISO);
  const [newPriority, setNewPriority] = useState('');
  const [editingPriorityId, setEditingPriorityId] = useState<string | null>(null);
  const [editingPriorityText, setEditingPriorityText] = useState('');

  // Mood state
  const todayMood = data.moodEntries.find((m) => m.date === todayISO);
  const [selectedMood, setSelectedMood] = useState<MoodOption>(todayMood?.mood ?? 'Grateful');
  const [moodNote, setMoodNote] = useState(todayMood?.note ?? '');
  const [moodSavedFeedback, setMoodSavedFeedback] = useState(false);

  // Affirmation state
  const [showCustomAff, setShowCustomAff] = useState(false);
  const [customAffText, setCustomAffText] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);

  const visibleAffirmations = useMemo(() => {
    const list = favoritesOnly
      ? data.affirmations.filter((a) => a.isFavorite)
      : data.affirmations;
    return list.length > 0 ? list : data.affirmations;
  }, [data.affirmations, favoritesOnly]);

  const activeAffirmation =
    visibleAffirmations.find((a) => a.id === data.activeAffirmationId) ??
    visibleAffirmations[0] ??
    data.affirmations[0];

  const upcomingEvents = useMemo(() => {
    return data.calendarEvents
      .filter((e) => e.date >= todayISO)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 5);
  }, [data.calendarEvents, todayISO]);

  // Priority handlers
  const handleAddPriority = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newPriority.trim();
    if (!title) return;
    updateDailyPlan(todayISO, (plan) => ({
      ...plan,
      priorities: [
        ...plan.priorities,
        { id: generateId('prio'), title, completed: false, date: todayISO },
      ],
    }));
    setNewPriority('');
  };

  const handleTogglePriority = (id: string) => {
    let justCompleted = false;
    updateDailyPlan(todayISO, (plan) => ({
      ...plan,
      priorities: plan.priorities.map((p) => {
        if (p.id !== id) return p;
        justCompleted = !p.completed;
        return { ...p, completed: !p.completed };
      }),
    }));
    if (justCompleted) {
      celebrate('Priority completed — beautiful momentum today.');
    }
  };

  const handleSavePriorityEdit = (id: string) => {
    const trimmed = editingPriorityText.trim();
    if (!trimmed) {
      setEditingPriorityId(null);
      return;
    }
    updateDailyPlan(todayISO, (plan) => ({
      ...plan,
      priorities: plan.priorities.map((p) =>
        p.id === id ? { ...p, title: trimmed } : p
      ),
    }));
    setEditingPriorityId(null);
  };

  const handleDeletePriority = (id: string) => {
    updateDailyPlan(todayISO, (plan) => ({
      ...plan,
      priorities: plan.priorities.filter((p) => p.id !== id),
    }));
  };

  // Mood handler
  const handleSaveMood = (e: React.FormEvent) => {
    e.preventDefault();
    updateData((prev) => {
      const existingIdx = prev.moodEntries.findIndex((m) => m.date === todayISO);
      const entry = {
        id: existingIdx >= 0 ? prev.moodEntries[existingIdx].id : generateId('mood'),
        date: todayISO,
        mood: selectedMood,
        note: moodNote.trim(),
        createdAt: new Date().toISOString(),
      };
      const updated =
        existingIdx >= 0
          ? prev.moodEntries.map((m, i) => (i === existingIdx ? entry : m))
          : [entry, ...prev.moodEntries];
      return { ...prev, moodEntries: updated };
    });
    setMoodSavedFeedback(true);
    window.setTimeout(() => setMoodSavedFeedback(false), 2200);
  };

  // Affirmation handlers
  const handleNextAffirmation = () => {
    if (visibleAffirmations.length <= 1) return;
    const idx = visibleAffirmations.findIndex((a) => a.id === activeAffirmation?.id);
    const next = visibleAffirmations[(idx + 1) % visibleAffirmations.length];
    updateData((prev) => ({ ...prev, activeAffirmationId: next.id }));
  };

  const handleToggleFavoriteAff = () => {
    if (!activeAffirmation) return;
    updateData((prev) => ({
      ...prev,
      affirmations: prev.affirmations.map((a) =>
        a.id === activeAffirmation.id ? { ...a, isFavorite: !a.isFavorite } : a
      ),
    }));
  };

  const handleAddCustomAff = (e: React.FormEvent) => {
    e.preventDefault();
    const text = customAffText.trim();
    if (!text) return;
    const created = {
      id: generateId('aff'),
      text,
      isFavorite: true,
      isCustom: true,
    };
    updateData((prev) => ({
      ...prev,
      affirmations: [created, ...prev.affirmations],
      activeAffirmationId: created.id,
    }));
    setCustomAffText('');
    setShowCustomAff(false);
  };

  const favoriteCount = data.affirmations.filter((a) => a.isFavorite).length;

  return (
    <div className="space-y-6">
      {/* HERO WELCOME BANNER */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden rounded-3xl text-white p-7 sm:p-10 shadow-lg"
        style={{
          background:
            'linear-gradient(135deg, #4B1038 0%, #67143F 48%, #A51D65 100%)',
        }}
      >
        <img
          src={CURATED_ASSETS.heroVelvet}
          alt="Deep burgundy silk and blush peonies"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35 mix-blend-luminosity pointer-events-none"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(95deg, rgba(75,16,56,0.92) 0%, rgba(103,20,63,0.78) 55%, rgba(165,29,101,0.52) 100%)',
          }}
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-7">
            <p className="text-xs font-medium tracking-widest text-[#F28CCB] uppercase">
              Personal Sanctuary · {data.profile.plannerYear}
            </p>
            <h2 className="mt-2 font-editorial text-3xl sm:text-4xl lg:text-[44px] font-semibold leading-[1.12] text-white">
              Your {data.profile.plannerYear}, your story.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#FCE3F1]/90 max-w-xl leading-relaxed">
              A little progress every day creates a beautiful life.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setActivePage('daily-planner')}
                className="px-5 py-2.5 rounded-xl text-sm font-medium text-white shadow-md transition-all hover:opacity-95 whitespace-nowrap"
                style={{
                  background: 'linear-gradient(135deg, #D52B88 0%, #EA4DAB 100%)',
                }}
              >
                Plan Today
              </button>
              <button
                type="button"
                onClick={() => setActivePage('goals')}
                className="px-5 py-2.5 rounded-xl text-sm font-medium text-[#FFF0F7] bg-white/12 hover:bg-white/20 backdrop-blur-xs border border-white/20 transition-colors whitespace-nowrap"
              >
                Review Goals
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 lg:text-right">
            <div className="inline-block text-left lg:max-w-sm rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-5">
              <p className="text-[11px] font-medium tracking-wider text-[#F28CCB]">
                Daily Reflection Quote
              </p>
              <blockquote className="mt-2 font-editorial italic text-base sm:text-[17px] leading-relaxed text-[#FFF0F7]">
                &ldquo;{dailyQuote.text}&rdquo;
              </blockquote>
              <p className="mt-2 text-xs text-[#FCE3F1]/75">— {dailyQuote.author}</p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* ROW 1: THREE PROGRESS METRIC CARDS (Year Progress, Goal Progress, Habit Streak) */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5" aria-label="Yearly and Daily Progress Overview">
        {/* CARD 1: YEAR PROGRESS */}
        <article className="planner-card planner-card-interactive rounded-2xl p-6 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
              {yearProgress.targetYear} Progress
            </h3>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {yearProgress.status === 'upcoming'
                ? `${yearProgress.daysUntilStart} days until ${yearProgress.targetYear} begins`
                : yearProgress.status === 'completed'
                ? `${yearProgress.targetYear} complete`
                : 'Calculated from today'}
            </p>
            <dl className="mt-4 space-y-1.5 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[var(--text-muted)]">Days completed</dt>
                <dd className="font-semibold tabular-nums text-[var(--text-primary)]">
                  {yearProgress.daysCompleted}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[var(--text-muted)]">Days remaining</dt>
                <dd className="font-semibold tabular-nums text-[var(--accent-primary)]">
                  {yearProgress.daysRemaining}
                </dd>
              </div>
            </dl>
          </div>
          <CircularProgress
            percentage={yearProgress.percentage}
            label={`${yearProgress.percentage}%`}
            sublabel="of year"
            gradientId="yearRingGrad"
          />
        </article>

        {/* CARD 2: GOAL PROGRESS */}
        <article className="planner-card planner-card-interactive rounded-2xl p-6 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
                Goal Progress
              </h3>
            </div>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {goalSummary.total === 0
                ? 'Add your first 2027 dream'
                : `${goalSummary.completed} of ${goalSummary.total} goals achieved`}
            </p>
            <dl className="mt-4 space-y-1.5 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[var(--text-muted)]">In progress</dt>
                <dd className="font-semibold tabular-nums text-[var(--text-primary)]">
                  {goalSummary.inProgress}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4">
                <dt className="text-[var(--text-muted)]">Average progress</dt>
                <dd className="font-semibold tabular-nums text-[var(--accent-primary)]">
                  {goalSummary.avgProgress}%
                </dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => setActivePage('goals')}
              className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Manage goals <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <CircularProgress
            percentage={goalSummary.completionPercent}
            label={`${goalSummary.completed}/${goalSummary.total}`}
            sublabel="done"
            gradientId="goalRingGrad"
          />
        </article>

        {/* CARD 3: HABIT STREAK */}
        <article className="planner-card planner-card-interactive rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
                Habit Streak
              </h3>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Consistency builds effortless rituals
              </p>
            </div>
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[var(--accent-tint)] text-[var(--accent-primary)] shrink-0">
              <Flame className="w-5 h-5" />
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 pt-3 border-t border-[var(--border-subtle)]">
            <div>
              <p className="font-editorial text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
                {habitSummary.currentStreak}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">Current streak</p>
            </div>
            <div>
              <p className="font-editorial text-2xl font-semibold tabular-nums text-[var(--accent-primary)]">
                {habitSummary.bestStreak}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">Best streak</p>
            </div>
            <div>
              <p className="font-editorial text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
                {habitSummary.completedToday}/{habitSummary.totalHabits}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">Done today</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActivePage('habits')}
            className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline self-start"
          >
            Check in habits <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </article>
      </section>

      {/* ROW 2: TODAY'S PRIORITIES + DAILY MOOD */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* CARD 4: TODAY'S PRIORITIES */}
        <article className="lg:col-span-7 planner-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                  Today&rsquo;s Priorities
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Focus on your top three intentions first
                </p>
              </div>
              <span className="text-xs font-medium tabular-nums text-[var(--text-muted)]">
                {todayPlan.priorities.filter((p) => p.completed).length} /{' '}
                {todayPlan.priorities.length} done
              </span>
            </div>

            {todayPlan.priorities.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)] py-6 text-center rounded-xl bg-[var(--bg-surface-soft)] border border-dashed border-[var(--border-subtle)]">
                What are the 3 most important things you want to accomplish today?
              </p>
            ) : (
              <ul className="space-y-2.5">
                {todayPlan.priorities.map((item) => (
                  <li
                    key={item.id}
                    className="group flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]"
                  >
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => handleTogglePriority(item.id)}
                        aria-label={
                          item.completed
                            ? `Mark "${item.title}" incomplete`
                            : `Mark "${item.title}" complete`
                        }
                        className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all shrink-0 ${
                          item.completed
                            ? 'bg-[var(--accent-bright)] border-[var(--accent-bright)] text-white scale-105'
                            : 'border-[var(--border-strong)] bg-[var(--input-bg)] hover:border-[var(--accent-bright)]'
                        }`}
                      >
                        {item.completed && <Check className="w-3.5 h-3.5 stroke-[2.6]" />}
                      </button>

                      {editingPriorityId === item.id ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            handleSavePriorityEdit(item.id);
                          }}
                          className="flex-1 flex items-center gap-2"
                        >
                          <input
                            type="text"
                            value={editingPriorityText}
                            onChange={(e) => setEditingPriorityText(e.target.value)}
                            autoFocus
                            aria-label="Edit priority title"
                            className="planner-input flex-1 px-2.5 py-1 rounded-lg text-sm"
                          />
                          <button
                            type="submit"
                            className="text-xs font-medium text-[var(--accent-primary)] px-2 py-1"
                          >
                            Save
                          </button>
                        </form>
                      ) : (
                        <span
                          className={`text-sm truncate transition-all ${
                            item.completed
                              ? 'line-through text-[var(--text-muted)]'
                              : 'text-[var(--text-primary)] font-medium'
                          }`}
                        >
                          {item.title}
                        </span>
                      )}
                    </div>

                    {editingPriorityId !== item.id && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPriorityId(item.id);
                            setEditingPriorityText(item.title);
                          }}
                          aria-label={`Edit "${item.title}"`}
                          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-muted)] transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeletePriority(item.id)}
                          aria-label={`Delete "${item.title}"`}
                          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[#C1125B] hover:bg-[var(--bg-muted)] transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <form onSubmit={handleAddPriority} className="mt-4 flex items-center gap-2">
            <label htmlFor="home-new-priority" className="sr-only">
              Add today&rsquo;s priority
            </label>
            <input
              id="home-new-priority"
              type="text"
              value={newPriority}
              onChange={(e) => setNewPriority(e.target.value)}
              placeholder="Add a priority for today..."
              className="planner-input flex-1 px-3.5 py-2.5 rounded-xl text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-medium text-white whitespace-nowrap shrink-0 hover:opacity-95 transition-opacity"
              style={{
                background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)',
              }}
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </form>
        </article>

        {/* CARD 5: DAILY MOOD */}
        <article className="lg:col-span-5 planner-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                  Daily Mood
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {todayMood
                    ? `Checked in today as ${todayMood.mood}`
                    : 'How does your heart feel today?'}
                </p>
              </div>
              <Smile className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
            </div>

            <form onSubmit={handleSaveMood} className="space-y-4">
              <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Select your mood">
                {MOOD_OPTIONS.map(({ mood, icon: MoodIcon }) => {
                  const active = selectedMood === mood;
                  return (
                    <button
                      key={mood}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setSelectedMood(mood)}
                      className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-xl border text-xs font-medium transition-all ${
                        active
                          ? 'border-[var(--accent-bright)] bg-[var(--accent-tint)] text-[var(--accent-primary)] shadow-xs'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-surface-soft)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                      }`}
                    >
                      <MoodIcon className="w-4 h-4 mb-1" />
                      <span className="truncate max-w-full">{mood}</span>
                    </button>
                  );
                })}
              </div>

              <div>
                <label htmlFor="home-mood-note" className="sr-only">
                  Optional mood note
                </label>
                <input
                  id="home-mood-note"
                  type="text"
                  value={moodNote}
                  onChange={(e) => setMoodNote(e.target.value)}
                  placeholder="Optional short note about how you feel..."
                  className="planner-input w-full px-3.5 py-2 rounded-xl text-sm"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-[var(--accent-primary)] font-medium">
                  {moodSavedFeedback ? 'Mood saved to your wellness journal' : ''}
                </span>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-sm font-medium text-white whitespace-nowrap hover:opacity-95 transition-opacity"
                  style={{
                    background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)',
                  }}
                >
                  Save Mood
                </button>
              </div>
            </form>
          </div>
        </article>
      </section>

      {/* ROW 3: DAILY AFFIRMATION + QUICK NOTES + UPCOMING EVENTS */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* CARD 6: DAILY AFFIRMATION */}
        <article
          className="lg:col-span-4 rounded-2xl p-6 border border-[var(--border-subtle)] flex flex-col justify-between relative overflow-hidden"
          style={{
            background:
              'linear-gradient(155deg, var(--bg-surface) 0%, var(--bg-muted) 100%)',
            boxShadow: 'var(--card-shadow)',
          }}
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                Daily Affirmation
              </h3>
              <button
                type="button"
                onClick={() => setFavoritesOnly((f) => !f)}
                className={`text-xs font-medium transition-colors ${
                  favoritesOnly
                    ? 'text-[var(--accent-primary)] underline'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                Favourites ({favoriteCount})
              </button>
            </div>

            <blockquote className="mt-5 font-editorial italic text-xl leading-relaxed text-[var(--text-primary)]">
              &ldquo;{activeAffirmation?.text}&rdquo;
            </blockquote>
          </div>

          <div className="mt-6 space-y-3">
            {showCustomAff && (
              <form onSubmit={handleAddCustomAff} className="flex items-center gap-2">
                <input
                  type="text"
                  value={customAffText}
                  onChange={(e) => setCustomAffText(e.target.value)}
                  placeholder="Write your own affirmation..."
                  aria-label="Write your own affirmation"
                  className="planner-input flex-1 px-3 py-2 rounded-xl text-xs"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-primary)]"
                >
                  Save
                </button>
              </form>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={handleNextAffirmation}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                New
              </button>
              <button
                type="button"
                onClick={handleToggleFavoriteAff}
                aria-label={
                  activeAffirmation?.isFavorite
                    ? 'Remove affirmation from favourites'
                    : 'Save affirmation to favourites'
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                  activeAffirmation?.isFavorite
                    ? 'bg-[var(--accent-tint)] border-[var(--accent-bright)] text-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                {activeAffirmation?.isFavorite ? 'Saved' : 'Favourite'}
              </button>
              <button
                type="button"
                onClick={() => setShowCustomAff((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Write Mine
              </button>
            </div>
          </div>
        </article>

        {/* CARD 7: QUICK NOTES */}
        <article className="lg:col-span-4 planner-card rounded-2xl p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                Quick Notes
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Thoughts, ideas &amp; reminders — saved automatically
              </p>
            </div>
          </div>
          <label htmlFor="home-quick-notes" className="sr-only">
            Quick Notes
          </label>
          <textarea
            id="home-quick-notes"
            value={data.quickNotes}
            onChange={(e) =>
              updateData((prev) => ({ ...prev, quickNotes: e.target.value }))
            }
            placeholder="Jot down a spark of inspiration, a book recommendation, or a reminder..."
            rows={6}
            className="planner-input flex-1 w-full p-3.5 rounded-xl text-sm leading-relaxed resize-none"
          />
        </article>

        {/* CARD 8: UPCOMING EVENTS */}
        <article className="lg:col-span-4 planner-card rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                  Upcoming Events
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Deadlines, birthdays &amp; appointments
                </p>
              </div>
              <CalendarIcon className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
            </div>

            {upcomingEvents.length === 0 ? (
              <div className="py-8 text-center rounded-xl bg-[var(--bg-surface-soft)] border border-dashed border-[var(--border-subtle)] px-4">
                <p className="text-sm text-[var(--text-muted)]">
                  No upcoming events scheduled yet.
                </p>
                <button
                  type="button"
                  onClick={() => setActivePage('calendar')}
                  className="mt-3 text-xs font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  Schedule an event in Calendar
                </button>
              </div>
            ) : (
              <ul className="space-y-2.5">
                {upcomingEvents.map((ev) => (
                  <li
                    key={ev.id}
                    className="flex items-start justify-between gap-3 p-3 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {ev.title}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        {ev.category}
                        {ev.startTime ? ` · ${ev.startTime}` : ''}
                      </p>
                    </div>
                    <span className="text-xs font-medium tabular-nums text-[var(--accent-primary)] whitespace-nowrap shrink-0">
                      {formatDisplayDate(ev.date, data.profile.dateFormat)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="button"
            onClick={() => setActivePage('calendar')}
            className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline self-start"
          >
            Open full calendar <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </article>
      </section>
    </div>
  );
};
