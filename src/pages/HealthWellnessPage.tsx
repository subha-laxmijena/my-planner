import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Droplets,
  Dumbbell,
  Heart,
  Minus,
  Moon,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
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
import {
  addDaysISO,
  calculateSleepDuration,
  formatDisplayDate,
  getTodayISO,
} from '../utils/plannerMath';
import { generateId } from '../utils/storage';
import type { MoodOption, SelfCareRoutineItem } from '../types/planner';

const SELF_CARE_GROUPS: SelfCareRoutineItem['group'][] = [
  'Morning Routine',
  'Night Routine',
  'Skincare',
  'Haircare',
  'Personal Care',
];

const MOODS: MoodOption[] = [
  'Happy',
  'Excited',
  'Calm',
  'Productive',
  'Tired',
  'Anxious',
  'Sad',
  'Grateful',
];

export const HealthWellnessPage: React.FC = () => {
  const { data, updateData, getWellnessLog, updateWellnessLog } = usePlanner();
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const log = getWellnessLog(selectedDate);

  // Workout form
  const [activity, setActivity] = useState('');
  const [durationMin, setDurationMin] = useState('30');
  const [workoutSteps, setWorkoutSteps] = useState('3000');

  // Custom self-care item form
  const [careLabel, setCareLabel] = useState('');
  const [careGroup, setCareGroup] = useState<SelfCareRoutineItem['group']>('Skincare');

  // Mood quick form
  const existingMood = data.moodEntries.find((m) => m.date === selectedDate);
  const [moodChoice, setMoodChoice] = useState<MoodOption>(existingMood?.mood ?? 'Calm');
  const [moodNote, setMoodNote] = useState(existingMood?.note ?? '');

  const waterPct = Math.min(
    100,
    log.waterGoal > 0 ? Math.round((log.waterGlasses / log.waterGoal) * 100) : 0
  );
  const sleepHours = calculateSleepDuration(log.bedtime, log.wakeTime);
  const sleepPct = Math.min(
    100,
    log.sleepGoalHours > 0 ? Math.round((sleepHours / log.sleepGoalHours) * 100) : 0
  );

  const weeklyFitnessData = useMemo(() => {
    const out = [];
    for (let i = 6; i >= 0; i -= 1) {
      const iso = addDaysISO(selectedDate, -i);
      const mins = data.workouts
        .filter((w) => w.date === iso)
        .reduce((acc, w) => acc + w.durationMin, 0);
      const label = new Date(iso + 'T12:00:00').toLocaleDateString('en-US', {
        weekday: 'short',
      });
      out.push({ day: label, minutes: mins });
    }
    return out;
  }, [data.workouts, selectedDate]);

  const handleAddWorkout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activity.trim()) return;
    const mins = Math.max(1, Number(durationMin) || 0);
    const steps = Math.max(0, Number(workoutSteps) || 0);
    updateData((prev) => ({
      ...prev,
      workouts: [
        {
          id: generateId('wk'),
          date: selectedDate,
          activity: activity.trim(),
          durationMin: mins,
          steps,
        },
        ...prev.workouts,
      ],
    }));
    if (steps > 0) {
      updateWellnessLog(selectedDate, (curr) => ({ ...curr, steps: curr.steps + steps }));
    }
    setActivity('');
  };

  const handleToggleSelfCare = (id: string) => {
    updateData((prev) => ({
      ...prev,
      selfCareRoutines: prev.selfCareRoutines.map((item) => {
        if (item.id !== id) return item;
        const done = item.completedDates.includes(selectedDate);
        return {
          ...item,
          completedDates: done
            ? item.completedDates.filter((d) => d !== selectedDate)
            : [...item.completedDates, selectedDate],
        };
      }),
    }));
  };

  const handleAddSelfCare = (e: React.FormEvent) => {
    e.preventDefault();
    if (!careLabel.trim()) return;
    updateData((prev) => ({
      ...prev,
      selfCareRoutines: [
        ...prev.selfCareRoutines,
        {
          id: generateId('sc'),
          label: careLabel.trim(),
          group: careGroup,
          completedDates: [],
        },
      ],
    }));
    setCareLabel('');
  };

  const handleSaveMood = (e: React.FormEvent) => {
    e.preventDefault();
    updateData((prev) => {
      const idx = prev.moodEntries.findIndex((m) => m.date === selectedDate);
      const entry = {
        id: idx >= 0 ? prev.moodEntries[idx].id : generateId('mood'),
        date: selectedDate,
        mood: moodChoice,
        note: moodNote.trim(),
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        moodEntries:
          idx >= 0
            ? prev.moodEntries.map((m, i) => (i === idx ? entry : m))
            : [entry, ...prev.moodEntries],
      };
    });
  };

  const dayWorkouts = data.workouts.filter((w) => w.date === selectedDate);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-3xl font-semibold text-[var(--text-primary)]">
            Health &amp; Wellness
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Gentle daily rituals for hydration, rest, movement, self-care, and emotional balance
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="wellness-date" className="text-xs text-[var(--text-muted)]">
            Log date
          </label>
          <input
            id="wellness-date"
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            className="planner-input px-3 py-2 rounded-xl text-sm tabular-nums"
          />
        </div>
      </div>

      {/* TOP ROW: WATER TRACKER + SLEEP TRACKER */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* WATER TRACKER */}
        <section className="planner-card rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                Water Tracker
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Stay nourished and hydrated throughout the day
              </p>
            </div>
            <Droplets className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
          </div>

          <div className="my-5 flex flex-col sm:flex-row items-center gap-6">
            {/* Animated SVG Glass */}
            <div className="relative w-24 h-32 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 100 130" className="w-full h-full" aria-hidden="true">
                <defs>
                  <clipPath id="glassClip">
                    <path d="M16 14 L84 14 L76 116 C75 121 71 124 66 124 L34 124 C29 124 25 121 24 116 Z" />
                  </clipPath>
                  <linearGradient id="waterFill" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#F28CCB" />
                    <stop offset="100%" stopColor="#D52B88" />
                  </linearGradient>
                </defs>
                <g clipPath="url(#glassClip)">
                  <rect x="0" y="0" width="100" height="130" fill="var(--bg-muted)" opacity="0.55" />
                  <motion.rect
                    x="0"
                    width="100"
                    height="130"
                    fill="url(#waterFill)"
                    initial={false}
                    animate={{ y: 124 - (waterPct / 100) * 108 }}
                    transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  />
                </g>
                <path
                  d="M16 14 L84 14 L76 116 C75 121 71 124 66 124 L34 124 C29 124 25 121 24 116 Z"
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeWidth="2.5"
                />
              </svg>
            </div>

            <div className="flex-1 w-full space-y-3">
              <div className="flex items-baseline justify-between">
                <p className="font-editorial text-3xl font-semibold tabular-nums text-[var(--text-primary)]">
                  {log.waterGlasses}{' '}
                  <span className="text-base font-sans font-normal text-[var(--text-muted)]">
                    / {log.waterGoal} glasses
                  </span>
                </p>
                <span className="text-sm font-semibold tabular-nums text-[var(--accent-primary)]">
                  {waterPct}%
                </span>
              </div>

              <div className="h-2 rounded-full bg-[var(--bg-muted)] overflow-hidden">
                <motion.div
                  initial={false}
                  animate={{ width: `${waterPct}%` }}
                  className="h-full rounded-full"
                  style={{ background: 'linear-gradient(90deg, #F28CCB, #D52B88)' }}
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    updateWellnessLog(selectedDate, (curr) => ({
                      ...curr,
                      waterGlasses: curr.waterGlasses + 1,
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-medium text-white"
                  style={{ background: 'linear-gradient(135deg, #A51D65, #D52B88)' }}
                >
                  <Plus className="w-3.5 h-3.5" /> Add Glass
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateWellnessLog(selectedDate, (curr) => ({
                      ...curr,
                      waterGlasses: Math.max(0, curr.waterGlasses - 1),
                    }))
                  }
                  aria-label="Remove one glass of water"
                  className="p-2 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)]"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <div className="ml-auto flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                  <label htmlFor="water-goal">Goal:</label>
                  <input
                    id="water-goal"
                    type="number"
                    min={1}
                    max={20}
                    value={log.waterGoal}
                    onChange={(e) =>
                      updateWellnessLog(selectedDate, (curr) => ({
                        ...curr,
                        waterGoal: Math.max(1, Number(e.target.value) || 8),
                      }))
                    }
                    className="planner-input w-14 px-2 py-1 rounded-lg text-xs text-center tabular-nums"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SLEEP TRACKER */}
        <section className="planner-card rounded-2xl p-6 flex flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                Sleep Tracker
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Track bedtime, wake-up time, and restorative sleep hours
              </p>
            </div>
            <Moon className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
          </div>

          <div className="my-5 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="sleep-bed" className="block text-xs text-[var(--text-muted)] mb-1">
                  Bedtime
                </label>
                <input
                  id="sleep-bed"
                  type="time"
                  value={log.bedtime}
                  onChange={(e) =>
                    updateWellnessLog(selectedDate, (curr) => ({ ...curr, bedtime: e.target.value }))
                  }
                  className="planner-input w-full px-3 py-2 rounded-xl text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="sleep-wake" className="block text-xs text-[var(--text-muted)] mb-1">
                  Wake-up
                </label>
                <input
                  id="sleep-wake"
                  type="time"
                  value={log.wakeTime}
                  onChange={(e) =>
                    updateWellnessLog(selectedDate, (curr) => ({ ...curr, wakeTime: e.target.value }))
                  }
                  className="planner-input w-full px-3 py-2 rounded-xl text-sm tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="sleep-goal" className="block text-xs text-[var(--text-muted)] mb-1">
                  Goal (hrs)
                </label>
                <input
                  id="sleep-goal"
                  type="number"
                  step={0.5}
                  min={4}
                  max={12}
                  value={log.sleepGoalHours}
                  onChange={(e) =>
                    updateWellnessLog(selectedDate, (curr) => ({
                      ...curr,
                      sleepGoalHours: Math.max(4, Number(e.target.value) || 8),
                    }))
                  }
                  className="planner-input w-full px-3 py-2 rounded-xl text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]">
              <div className="flex items-baseline justify-between mb-2">
                <span className="text-xs text-[var(--text-muted)]">Total sleep duration</span>
                <span className="font-editorial text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
                  {sleepHours} hrs
                </span>
              </div>
              <div className="h-2 rounded-full bg-[var(--bg-muted)] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${sleepPct}%`,
                    background: 'linear-gradient(90deg, #67143F, #C8A4D9, #EA4DAB)',
                  }}
                />
              </div>
              <p className="mt-2 text-xs text-[var(--text-muted)] tabular-nums">
                {sleepPct}% of your {log.sleepGoalHours}-hour rest goal
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* MIDDLE ROW: FITNESS TRACKER + SELF-CARE TRACKER */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* FITNESS TRACKER */}
        <section className="lg:col-span-6 planner-card rounded-2xl p-6 space-y-5">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                Fitness &amp; Movement
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Log workouts, duration, and daily steps
              </p>
            </div>
            <Dumbbell className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
          </div>

          <div className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]">
            <label htmlFor="daily-steps" className="text-xs font-medium text-[var(--text-secondary)]">
              Daily Steps ({formatDisplayDate(selectedDate, data.profile.dateFormat)})
            </label>
            <input
              id="daily-steps"
              type="number"
              min={0}
              step={250}
              value={log.steps}
              onChange={(e) =>
                updateWellnessLog(selectedDate, (curr) => ({
                  ...curr,
                  steps: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="planner-input w-28 px-3 py-1.5 rounded-lg text-sm text-right font-semibold tabular-nums"
            />
          </div>

          <form onSubmit={handleAddWorkout} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={activity}
              onChange={(e) => setActivity(e.target.value)}
              placeholder="Workout e.g., Pilates, Yoga, Brisk Walk"
              aria-label="Workout activity name"
              className="planner-input sm:col-span-6 px-3 py-2 rounded-xl text-xs"
            />
            <input
              type="number"
              min={1}
              value={durationMin}
              onChange={(e) => setDurationMin(e.target.value)}
              placeholder="Min"
              aria-label="Exercise duration in minutes"
              className="planner-input sm:col-span-2 px-2.5 py-2 rounded-xl text-xs tabular-nums"
            />
            <input
              type="number"
              min={0}
              value={workoutSteps}
              onChange={(e) => setWorkoutSteps(e.target.value)}
              placeholder="Steps"
              aria-label="Steps in workout"
              className="planner-input sm:col-span-2 px-2.5 py-2 rounded-xl text-xs tabular-nums"
            />
            <button
              type="submit"
              className="sm:col-span-2 px-3 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-primary)]"
            >
              Log
            </button>
          </form>

          {dayWorkouts.length > 0 && (
            <ul className="space-y-2">
              {dayWorkouts.map((w) => (
                <li
                  key={w.id}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--bg-surface-soft)] text-xs"
                >
                  <span className="font-medium text-[var(--text-primary)]">{w.activity}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-[var(--text-muted)] tabular-nums">
                      {w.durationMin} min · {w.steps.toLocaleString()} steps
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateData((prev) => ({
                          ...prev,
                          workouts: prev.workouts.filter((x) => x.id !== w.id),
                        }))
                      }
                      aria-label={`Delete workout ${w.activity}`}
                      className="text-[var(--text-muted)] hover:text-[#C1125B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="h-44 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyFitnessData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(165,29,101,0.12)" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                <Tooltip
                  formatter={(v) => [`${Number(v ?? 0)} min`, 'Movement']}
                  contentStyle={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="minutes" fill="#D52B88" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* SELF-CARE TRACKER */}
        <section className="lg:col-span-6 planner-card rounded-2xl p-6 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                Self-Care Rituals
              </h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Morning, night, skincare, haircare &amp; personal care
              </p>
            </div>
            <Sparkles className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
          </div>

          <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
            {SELF_CARE_GROUPS.map((group) => {
              const items = data.selfCareRoutines.filter((r) => r.group === group);
              if (items.length === 0) return null;
              return (
                <div key={group}>
                  <h4 className="text-xs font-semibold text-[var(--accent-primary)] mb-1.5">
                    {group}
                  </h4>
                  <ul className="space-y-1.5">
                    {items.map((item) => {
                      const done = item.completedDates.includes(selectedDate);
                      return (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--bg-surface-soft)]"
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleSelfCare(item.id)}
                            className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                          >
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                done
                                  ? 'bg-[var(--accent-bright)] border-[var(--accent-bright)] text-white'
                                  : 'border-[var(--border-strong)]'
                              }`}
                            >
                              {done && <Check className="w-3 h-3" />}
                            </span>
                            <span
                              className={`text-sm truncate ${
                                done ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                              }`}
                            >
                              {item.label}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateData((prev) => ({
                                ...prev,
                                selfCareRoutines: prev.selfCareRoutines.filter(
                                  (r) => r.id !== item.id
                                ),
                              }))
                            }
                            aria-label={`Delete self-care item ${item.label}`}
                            className="text-[var(--text-muted)] hover:text-[#C1125B]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>

          <form onSubmit={handleAddSelfCare} className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap gap-2">
            <input
              type="text"
              value={careLabel}
              onChange={(e) => setCareLabel(e.target.value)}
              placeholder="Add a ritual..."
              aria-label="Add self-care ritual"
              className="planner-input flex-1 min-w-[140px] px-3 py-2 rounded-xl text-xs"
            />
            <select
              aria-label="Self-care category"
              value={careGroup}
              onChange={(e) => setCareGroup(e.target.value as SelfCareRoutineItem['group'])}
              className="planner-input px-2.5 py-2 rounded-xl text-xs"
            >
              {SELF_CARE_GROUPS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-primary)]"
            >
              Add
            </button>
          </form>
        </section>
      </div>

      {/* BOTTOM ROW: MOOD TRACKER & HISTORY */}
      <section className="planner-card rounded-2xl p-6 space-y-4">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
              Mood Reflections &amp; History
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Synced with your Home Dashboard daily mood check-in
            </p>
          </div>
          <Heart className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
        </div>

        <form onSubmit={handleSaveMood} className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Mood selection"
            value={moodChoice}
            onChange={(e) => setMoodChoice(e.target.value as MoodOption)}
            className="planner-input px-3 py-2 rounded-xl text-sm"
          >
            {MOODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={moodNote}
            onChange={(e) => setMoodNote(e.target.value)}
            placeholder="Write a brief emotional check-in note..."
            aria-label="Mood note"
            className="planner-input flex-1 min-w-[200px] px-3.5 py-2 rounded-xl text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl text-sm font-medium text-white"
            style={{ background: 'linear-gradient(135deg, #A51D65, #D52B88)' }}
          >
            Save Entry
          </button>
        </form>

        {data.moodEntries.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-4">
            No mood entries logged yet. Check in above to build your emotional history.
          </p>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {data.moodEntries
              .slice()
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 8)
              .map((entry) => (
                <li
                  key={entry.id}
                  className="p-3.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--accent-primary)]">
                      {entry.mood}
                    </span>
                    <span className="text-[var(--text-muted)] tabular-nums">
                      {formatDisplayDate(entry.date, data.profile.dateFormat)}
                    </span>
                  </div>
                  {entry.note && (
                    <p className="mt-1.5 text-xs text-[var(--text-secondary)] line-clamp-2">
                      {entry.note}
                    </p>
                  )}
                </li>
              ))}
          </ul>
        )}
      </section>
    </div>
  );
};
