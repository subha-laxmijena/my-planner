import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Trash2,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { addDaysISO, formatDisplayDate, getTodayISO } from '../utils/plannerMath';
import { generateId } from '../utils/storage';
import type { PriorityLevel, ScheduleBlock } from '../types/planner';

const SCHEDULE_CATEGORIES: ScheduleBlock['category'][] = [
  'Study',
  'Work',
  'Personal',
  'Health',
  'Self-Care',
  'Creative',
];

const HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 06:00 to 23:00

export const DailyPlannerPage: React.FC = () => {
  const { data, getDailyPlan, updateDailyPlan, celebrate } = usePlanner();
  const [selectedDate, setSelectedDate] = useState(getTodayISO());

  const plan = getDailyPlan(selectedDate);

  // Schedule block form
  const [blockTitle, setBlockTitle] = useState('');
  const [blockStart, setBlockStart] = useState('09:00');
  const [blockEnd, setBlockEnd] = useState('10:00');
  const [blockCategory, setBlockCategory] = useState<ScheduleBlock['category']>('Study');
  const [blockPriority, setBlockPriority] = useState<PriorityLevel>('High');
  const [blockError, setBlockError] = useState('');

  // Quick inputs
  const [priorityDraft, setPriorityDraft] = useState('');
  const [todoDraft, setTodoDraft] = useState('');
  const [todoPriority, setTodoPriority] = useState<PriorityLevel>('Medium');
  const [reminderDraft, setReminderDraft] = useState('');

  const sortedSchedule = useMemo(
    () => [...plan.schedule].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [plan.schedule]
  );

  const handleAddBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockTitle.trim()) {
      setBlockError('Please name your time block.');
      return;
    }
    if (blockEnd <= blockStart) {
      setBlockError('End time must be after start time.');
      return;
    }
    setBlockError('');
    const block: ScheduleBlock = {
      id: generateId('blk'),
      title: blockTitle.trim(),
      startTime: blockStart,
      endTime: blockEnd,
      category: blockCategory,
      priority: blockPriority,
      completed: false,
    };
    updateDailyPlan(selectedDate, (curr) => ({
      ...curr,
      schedule: [...curr.schedule, block],
    }));
    setBlockTitle('');
  };

  const handleToggleBlock = (id: string) => {
    let completedNow = false;
    updateDailyPlan(selectedDate, (curr) => ({
      ...curr,
      schedule: curr.schedule.map((b) => {
        if (b.id !== id) return b;
        completedNow = !b.completed;
        return { ...b, completed: !b.completed };
      }),
    }));
    if (completedNow) celebrate('Scheduled session completed!');
  };

  const handleDeleteBlock = (id: string) => {
    updateDailyPlan(selectedDate, (curr) => ({
      ...curr,
      schedule: curr.schedule.filter((b) => b.id !== id),
    }));
  };

  const handleAddPriority = (e: React.FormEvent) => {
    e.preventDefault();
    if (!priorityDraft.trim()) return;
    updateDailyPlan(selectedDate, (curr) => ({
      ...curr,
      priorities: [
        ...curr.priorities,
        { id: generateId('prio'), title: priorityDraft.trim(), completed: false, date: selectedDate },
      ],
    }));
    setPriorityDraft('');
  };

  const handleAddTodo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!todoDraft.trim()) return;
    updateDailyPlan(selectedDate, (curr) => ({
      ...curr,
      todos: [
        ...curr.todos,
        { id: generateId('todo'), text: todoDraft.trim(), completed: false, priority: todoPriority },
      ],
    }));
    setTodoDraft('');
  };

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reminderDraft.trim()) return;
    updateDailyPlan(selectedDate, (curr) => ({
      ...curr,
      reminders: [...curr.reminders, reminderDraft.trim()],
    }));
    setReminderDraft('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Date Navigator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-editorial text-3xl font-semibold text-[var(--text-primary)]">
            Daily Planner
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-0.5">
            {formatDisplayDate(selectedDate, data.profile.dateFormat)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedDate((d) => addDaysISO(d, -1))}
            aria-label="Previous day"
            className="p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            aria-label="Select date"
            className="planner-input px-3 py-2 rounded-xl text-sm tabular-nums"
          />
          <button
            type="button"
            onClick={() => setSelectedDate((d) => addDaysISO(d, 1))}
            aria-label="Next day"
            className="p-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)] transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSelectedDate(getTodayISO())}
            className="px-3.5 py-2 rounded-xl text-xs font-medium bg-[var(--accent-tint)] text-[var(--accent-primary)] hover:opacity-90"
          >
            Today
          </button>
        </div>
      </div>

      {/* Daily Intention Banner */}
      <section className="planner-card rounded-2xl p-5">
        <label
          htmlFor="daily-intention"
          className="block font-editorial text-lg font-semibold text-[var(--text-primary)] mb-2"
        >
          Today&rsquo;s Intention
        </label>
        <input
          id="daily-intention"
          type="text"
          value={plan.intention}
          onChange={(e) =>
            updateDailyPlan(selectedDate, (curr) => ({ ...curr, intention: e.target.value }))
          }
          placeholder="How do I want to show up today? e.g., Calm focus, steady progress, gentle evenings..."
          className="planner-input w-full px-4 py-2.5 rounded-xl text-sm"
        />
      </section>

      {/* Main 2-column split: Vertical Hour-by-Hour Timeline (Left) + Priorities/To-Do/Reminders/Notes/Reflection (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Hour-by-hour vertical schedule */}
        <section className="lg:col-span-7 planner-card rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                Hour-by-Hour Schedule
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Time-block your study, work, rest, and self-care
              </p>
            </div>
            <Clock className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
          </div>

          {/* Add time block form */}
          <form
            onSubmit={handleAddBlock}
            className="p-4 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-6">
                <label htmlFor="sched-title" className="sr-only">
                  Task name
                </label>
                <input
                  id="sched-title"
                  type="text"
                  value={blockTitle}
                  onChange={(e) => setBlockTitle(e.target.value)}
                  placeholder="Schedule a task or session..."
                  className="planner-input w-full px-3 py-2 rounded-xl text-sm"
                />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="sched-start" className="sr-only">
                  Start time
                </label>
                <input
                  id="sched-start"
                  type="time"
                  value={blockStart}
                  onChange={(e) => setBlockStart(e.target.value)}
                  className="planner-input w-full px-2.5 py-2 rounded-xl text-sm tabular-nums"
                />
              </div>
              <div className="sm:col-span-3">
                <label htmlFor="sched-end" className="sr-only">
                  End time
                </label>
                <input
                  id="sched-end"
                  type="time"
                  value={blockEnd}
                  onChange={(e) => setBlockEnd(e.target.value)}
                  className="planner-input w-full px-2.5 py-2 rounded-xl text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Task category"
                  value={blockCategory}
                  onChange={(e) => setBlockCategory(e.target.value as ScheduleBlock['category'])}
                  className="planner-input px-3 py-1.5 rounded-xl text-xs"
                >
                  {SCHEDULE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Task priority"
                  value={blockPriority}
                  onChange={(e) => setBlockPriority(e.target.value as PriorityLevel)}
                  className="planner-input px-3 py-1.5 rounded-xl text-xs"
                >
                  <option value="High">High Priority</option>
                  <option value="Medium">Medium Priority</option>
                  <option value="Low">Low Priority</option>
                </select>
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-medium text-white"
                style={{
                  background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)',
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                Add Block
              </button>
            </div>
            {blockError && (
              <p className="text-xs text-[#C1125B]" role="alert">
                {blockError}
              </p>
            )}
          </form>

          {/* Vertical Timeline */}
          <div className="divide-y divide-[var(--border-subtle)]">
            {HOURS.map((hour) => {
              const label = `${String(hour).padStart(2, '0')}:00`;
              const matching = sortedSchedule.filter(
                (b) => Number(b.startTime.split(':')[0]) === hour
              );
              return (
                <div key={hour} className="py-2.5 flex items-start gap-3">
                  <span className="w-12 text-xs font-medium tabular-nums text-[var(--text-muted)] pt-1 shrink-0">
                    {label}
                  </span>
                  <div className="flex-1 min-h-[28px] space-y-2">
                    {matching.length === 0 ? (
                      <div className="h-6 border-b border-dashed border-[var(--border-subtle)]/60" />
                    ) : (
                      matching.map((blk) => (
                        <motion.div
                          key={blk.id}
                          layout
                          initial={{ opacity: 0, x: -6 }}
                          animate={{ opacity: 1, x: 0 }}
                          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border transition-all ${
                            blk.completed
                              ? 'bg-[var(--bg-surface-soft)] border-[var(--border-subtle)] opacity-75'
                              : 'bg-[var(--accent-tint)]/60 border-[var(--border-strong)]'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <button
                              type="button"
                              onClick={() => handleToggleBlock(blk.id)}
                              aria-label={
                                blk.completed
                                  ? `Mark ${blk.title} incomplete`
                                  : `Mark ${blk.title} complete`
                              }
                              className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 transition-all ${
                                blk.completed
                                  ? 'bg-[var(--accent-bright)] border-[var(--accent-bright)] text-white'
                                  : 'border-[var(--accent-primary)] bg-[var(--bg-surface)]'
                              }`}
                            >
                              {blk.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                            </button>
                            <div className="min-w-0">
                              <p
                                className={`text-sm font-medium truncate ${
                                  blk.completed
                                    ? 'line-through text-[var(--text-muted)]'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {blk.title}
                              </p>
                              <p className="text-xs text-[var(--text-muted)] tabular-nums">
                                {blk.startTime} – {blk.endTime} · {blk.category} · {blk.priority}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteBlock(blk.id)}
                            aria-label={`Delete schedule block ${blk.title}`}
                            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[#C1125B]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </motion.div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* RIGHT: Priorities, To-Do, Reminders, Notes, End-of-Day Reflection */}
        <div className="lg:col-span-5 space-y-5">
          {/* Priorities */}
          <section className="planner-card rounded-2xl p-5">
            <h3 className="font-editorial text-lg font-semibold text-[var(--text-primary)] mb-3">
              Top Priorities
            </h3>
            <ul className="space-y-2 mb-3">
              {plan.priorities.length === 0 ? (
                <li className="text-xs text-[var(--text-muted)]">No priorities added for this day.</li>
              ) : (
                plan.priorities.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--bg-surface-soft)]"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        updateDailyPlan(selectedDate, (curr) => ({
                          ...curr,
                          priorities: curr.priorities.map((x) =>
                            x.id === p.id ? { ...x, completed: !x.completed } : x
                          ),
                        }))
                      }
                      className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                          p.completed
                            ? 'bg-[var(--accent-bright)] border-[var(--accent-bright)] text-white'
                            : 'border-[var(--border-strong)]'
                        }`}
                      >
                        {p.completed && <Check className="w-3 h-3" />}
                      </span>
                      <span
                        className={`text-sm truncate ${
                          p.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {p.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateDailyPlan(selectedDate, (curr) => ({
                          ...curr,
                          priorities: curr.priorities.filter((x) => x.id !== p.id),
                        }))
                      }
                      aria-label={`Delete priority ${p.title}`}
                      className="text-[var(--text-muted)] hover:text-[#C1125B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))
              )}
            </ul>
            <form onSubmit={handleAddPriority} className="flex gap-2">
              <input
                type="text"
                value={priorityDraft}
                onChange={(e) => setPriorityDraft(e.target.value)}
                placeholder="Add a key priority..."
                aria-label="Add a key priority"
                className="planner-input flex-1 px-3 py-2 rounded-xl text-xs"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-primary)]"
              >
                Add
              </button>
            </form>
          </section>

          {/* To-Do List */}
          <section className="planner-card rounded-2xl p-5">
            <h3 className="font-editorial text-lg font-semibold text-[var(--text-primary)] mb-3">
              To-Do List
            </h3>
            <ul className="space-y-2 mb-3">
              {plan.todos.length === 0 ? (
                <li className="text-xs text-[var(--text-muted)]">No tasks yet for this day.</li>
              ) : (
                plan.todos.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--bg-surface-soft)]"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        updateDailyPlan(selectedDate, (curr) => ({
                          ...curr,
                          todos: curr.todos.map((x) =>
                            x.id === t.id ? { ...x, completed: !x.completed } : x
                          ),
                        }))
                      }
                      className="flex items-center gap-2.5 text-left flex-1 min-w-0"
                    >
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                          t.completed
                            ? 'bg-[var(--accent-bright)] border-[var(--accent-bright)] text-white'
                            : 'border-[var(--border-strong)]'
                        }`}
                      >
                        {t.completed && <Check className="w-3 h-3" />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={`text-sm truncate ${
                            t.completed ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {t.text}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">{t.priority} priority</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateDailyPlan(selectedDate, (curr) => ({
                          ...curr,
                          todos: curr.todos.filter((x) => x.id !== t.id),
                        }))
                      }
                      aria-label={`Delete task ${t.text}`}
                      className="text-[var(--text-muted)] hover:text-[#C1125B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))
              )}
            </ul>
            <form onSubmit={handleAddTodo} className="flex flex-wrap gap-2">
              <input
                type="text"
                value={todoDraft}
                onChange={(e) => setTodoDraft(e.target.value)}
                placeholder="Add a to-do item..."
                aria-label="Add a to-do item"
                className="planner-input flex-1 min-w-[140px] px-3 py-2 rounded-xl text-xs"
              />
              <select
                aria-label="To-do priority"
                value={todoPriority}
                onChange={(e) => setTodoPriority(e.target.value as PriorityLevel)}
                className="planner-input px-2.5 py-2 rounded-xl text-xs"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-primary)]"
              >
                Add
              </button>
            </form>
          </section>

          {/* Important Reminders */}
          <section className="planner-card rounded-2xl p-5">
            <h3 className="font-editorial text-lg font-semibold text-[var(--text-primary)] mb-3">
              Important Reminders
            </h3>
            <ul className="space-y-1.5 mb-3">
              {plan.reminders.length === 0 ? (
                <li className="text-xs text-[var(--text-muted)]">No reminders noted.</li>
              ) : (
                plan.reminders.map((rem, idx) => (
                  <li
                    key={`${rem}-${idx}`}
                    className="flex items-center justify-between gap-2 text-sm text-[var(--text-primary)] px-3 py-1.5 rounded-lg bg-[var(--bg-surface-soft)]"
                  >
                    <span>{rem}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateDailyPlan(selectedDate, (curr) => ({
                          ...curr,
                          reminders: curr.reminders.filter((_, i) => i !== idx),
                        }))
                      }
                      aria-label={`Delete reminder ${rem}`}
                      className="text-[var(--text-muted)] hover:text-[#C1125B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))
              )}
            </ul>
            <form onSubmit={handleAddReminder} className="flex gap-2">
              <input
                type="text"
                value={reminderDraft}
                onChange={(e) => setReminderDraft(e.target.value)}
                placeholder="Add a reminder..."
                aria-label="Add a reminder"
                className="planner-input flex-1 px-3 py-2 rounded-xl text-xs"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-primary)]"
              >
                Add
              </button>
            </form>
          </section>

          {/* Daily Notes & End-of-day reflection */}
          <section className="planner-card rounded-2xl p-5 space-y-4">
            <div>
              <label
                htmlFor="daily-notes"
                className="block font-editorial text-lg font-semibold text-[var(--text-primary)] mb-1.5"
              >
                Notes
              </label>
              <textarea
                id="daily-notes"
                rows={3}
                value={plan.notes}
                onChange={(e) =>
                  updateDailyPlan(selectedDate, (curr) => ({ ...curr, notes: e.target.value }))
                }
                placeholder="Meeting takeaways, ideas, study notes..."
                className="planner-input w-full p-3 rounded-xl text-sm resize-none"
              />
            </div>

            <div>
              <label
                htmlFor="daily-reflection"
                className="block font-editorial text-lg font-semibold text-[var(--text-primary)] mb-1.5"
              >
                End-of-Day Reflection
              </label>
              <textarea
                id="daily-reflection"
                rows={3}
                value={plan.reflection}
                onChange={(e) =>
                  updateDailyPlan(selectedDate, (curr) => ({ ...curr, reflection: e.target.value }))
                }
                placeholder="What made you smile today? What are you proud of?"
                className="planner-input w-full p-3 rounded-xl text-sm resize-none"
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
