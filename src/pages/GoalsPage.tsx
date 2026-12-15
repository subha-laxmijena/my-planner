import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Check,
  Edit3,
  Plus,
  Target,
  Trash2,
  Upload,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';
import { SafeImage } from '../components/ui/SafeImage';
import {
  calculateGoalSummary,
  deriveGoalStatus,
  formatDisplayDate,
  getTodayISO,
} from '../utils/plannerMath';
import { generateId, readAndCompressImage } from '../utils/storage';
import type { GoalCategory, GoalItem, PriorityLevel } from '../types/planner';

export const GOAL_CATEGORIES: GoalCategory[] = [
  'Academic Goals',
  'Career Goals',
  'Financial Goals',
  'Health Goals',
  'Fitness Goals',
  'Personal Development',
  'Lifestyle Goals',
  'Travel Goals',
  'Relationships and Experiences',
];

type GoalViewTab = 'All' | 'In Progress' | 'Completed' | 'Not Started' | 'Yearly Overview';

export const GoalsPage: React.FC = () => {
  const { data, updateData, celebrate } = usePlanner();

  const [viewTab, setViewTab] = useState<GoalViewTab>('All');
  const [categoryFilter, setCategoryFilter] = useState<GoalCategory | 'All'>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalItem | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Career Goals');
  const [targetDate, setTargetDate] = useState('2027-12-31');
  const [priority, setPriority] = useState<PriorityLevel>('High');
  const [progress, setProgress] = useState(0);
  const [notes, setNotes] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [milestoneDraft, setMilestoneDraft] = useState('');
  const [milestones, setMilestones] = useState<{ id: string; title: string; completed: boolean }[]>([]);
  const [formError, setFormError] = useState('');

  const summary = useMemo(() => calculateGoalSummary(data.goals), [data.goals]);

  const filteredGoals = useMemo(() => {
    return data.goals.filter((g) => {
      if (categoryFilter !== 'All' && g.category !== categoryFilter) return false;
      if (viewTab === 'In Progress') return g.status === 'In Progress';
      if (viewTab === 'Completed') return g.status === 'Completed';
      if (viewTab === 'Not Started') return g.status === 'Not Started';
      return true;
    });
  }, [data.goals, viewTab, categoryFilter]);

  const openCreateModal = () => {
    setEditingGoal(null);
    setTitle('');
    setDescription('');
    setCategory(categoryFilter === 'All' ? 'Career Goals' : categoryFilter);
    setTargetDate('2027-12-31');
    setPriority('High');
    setProgress(0);
    setNotes('');
    setImageUrl('');
    setMilestones([]);
    setMilestoneDraft('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (goal: GoalItem) => {
    setEditingGoal(goal);
    setTitle(goal.title);
    setDescription(goal.description);
    setCategory(goal.category);
    setTargetDate(goal.targetDate);
    setPriority(goal.priority);
    setProgress(goal.progress);
    setNotes(goal.notes);
    setImageUrl(goal.imageUrl ?? '');
    setMilestones(goal.milestones ?? []);
    setMilestoneDraft('');
    setFormError('');
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await readAndCompressImage(file, 720, 0.8);
      setImageUrl(compressed);
    } catch {
      // ignore
    }
  };

  const handleAddMilestone = () => {
    const trimmed = milestoneDraft.trim();
    if (!trimmed) return;
    setMilestones((prev) => [
      ...prev,
      { id: generateId('ms'), title: trimmed, completed: false },
    ]);
    setMilestoneDraft('');
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Please enter a goal title.');
      return;
    }

    const clampedProgress = Math.min(100, Math.max(0, Number(progress) || 0));
    const derivedStatus = deriveGoalStatus(clampedProgress);
    const wasCompleted = editingGoal?.status === 'Completed';

    const payload: GoalItem = {
      id: editingGoal?.id ?? generateId('goal'),
      title: title.trim(),
      description: description.trim(),
      category,
      targetDate: targetDate || '2027-12-31',
      priority,
      progress: clampedProgress,
      status: derivedStatus,
      notes: notes.trim(),
      imageUrl: imageUrl || undefined,
      milestones,
      createdAt: editingGoal?.createdAt ?? getTodayISO(),
    };

    updateData((prev) => ({
      ...prev,
      goals: editingGoal
        ? prev.goals.map((g) => (g.id === editingGoal.id ? payload : g))
        : [payload, ...prev.goals],
    }));

    if (!wasCompleted && derivedStatus === 'Completed') {
      celebrate(`Goal achieved: "${payload.title}"!`);
    }
    setModalOpen(false);
  };

  const handleProgressChange = (goalId: string, nextProgress: number) => {
    const clamped = Math.min(100, Math.max(0, nextProgress));
    let achievedTitle: string | null = null;
    updateData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const nextStatus = deriveGoalStatus(clamped);
        if (g.status !== 'Completed' && nextStatus === 'Completed') {
          achievedTitle = g.title;
        }
        return { ...g, progress: clamped, status: nextStatus };
      }),
    }));
    if (achievedTitle) {
      celebrate(`Goal achieved: "${achievedTitle}"!`);
    }
  };

  const handleToggleMilestone = (goalId: string, milestoneId: string) => {
    let achievedTitle: string | null = null;
    updateData((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => {
        if (g.id !== goalId) return g;
        const nextMilestones = g.milestones.map((m) =>
          m.id === milestoneId ? { ...m, completed: !m.completed } : m
        );
        const doneCount = nextMilestones.filter((m) => m.completed).length;
        const nextProgress =
          nextMilestones.length > 0
            ? Math.round((doneCount / nextMilestones.length) * 100)
            : g.progress;
        const nextStatus = deriveGoalStatus(nextProgress);
        if (g.status !== 'Completed' && nextStatus === 'Completed') {
          achievedTitle = g.title;
        }
        return {
          ...g,
          milestones: nextMilestones,
          progress: nextProgress,
          status: nextStatus,
        };
      }),
    }));
    if (achievedTitle) {
      celebrate(`All milestones done for "${achievedTitle}"!`);
    }
  };

  const handleDeleteGoal = (goalId: string) => {
    updateData((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== goalId),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-3xl font-semibold text-[var(--text-primary)]">
            My {data.profile.plannerYear} Goals
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {summary.total} total · {summary.inProgress} in progress · {summary.completed} completed · {summary.avgProgress}% average progress
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white shadow-sm hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
          style={{
            background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)',
          }}
        >
          <Plus className="w-4 h-4" />
          New Goal
        </button>
      </div>

      {/* View tabs + Category filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div
          className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
          role="tablist"
          aria-label="Goal status views"
        >
          {(['All', 'In Progress', 'Completed', 'Not Started', 'Yearly Overview'] as GoalViewTab[]).map(
            (tab) => {
              const active = viewTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setViewTab(tab)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                    active
                      ? 'text-white shadow-xs'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                  style={
                    active
                      ? { background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)' }
                      : undefined
                  }
                >
                  {tab}
                </button>
              );
            }
          )}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="goal-category-filter" className="text-xs text-[var(--text-muted)] whitespace-nowrap">
            Category
          </label>
          <select
            id="goal-category-filter"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as GoalCategory | 'All')}
            className="planner-input px-3 py-2 rounded-xl text-xs font-medium"
          >
            <option value="All">All Categories</option>
            {GOAL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* YEARLY OVERVIEW VIEW */}
      {viewTab === 'Yearly Overview' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {GOAL_CATEGORIES.map((cat) => {
            const catGoals = data.goals.filter((g) => g.category === cat);
            const avg =
              catGoals.length === 0
                ? 0
                : Math.round(
                    catGoals.reduce((sum, g) => sum + g.progress, 0) / catGoals.length
                  );
            return (
              <section key={cat} className="planner-card rounded-2xl p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                    <h3 className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
                      {cat}
                    </h3>
                    <span className="text-xs font-semibold tabular-nums text-[var(--accent-primary)]">
                      {avg}%
                    </span>
                  </div>
                  {catGoals.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] py-5">
                      No goals set in this area yet.
                    </p>
                  ) : (
                    <ul className="mt-3 space-y-2.5">
                      {catGoals.map((g) => (
                        <li key={g.id} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-[var(--text-primary)] truncate">
                              {g.title}
                            </span>
                            <span className="tabular-nums text-[var(--text-muted)] shrink-0">
                              {g.progress}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-[var(--bg-muted)] overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{
                                width: `${g.progress}%`,
                                background: 'linear-gradient(90deg, #A51D65, #EA4DAB)',
                              }}
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter(cat);
                    openCreateModal();
                  }}
                  className="mt-4 text-xs font-medium text-[var(--accent-primary)] hover:underline self-start"
                >
                  + Add to {cat}
                </button>
              </section>
            );
          })}
        </div>
      ) : filteredGoals.length === 0 ? (
        <EmptyState
          icon={Target}
          title={data.goals.length === 0 ? 'Define your 2027 dreams' : 'No goals match this filter'}
          description="Break big ambitions into categories, target dates, and milestones so you can watch your year unfold."
          actionLabel="Create Your First Goal"
          onAction={openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredGoals.map((goal) => (
            <motion.article
              key={goal.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="planner-card planner-card-interactive rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                {goal.imageUrl && (
                  <div className="h-36 w-full overflow-hidden">
                    <SafeImage
                      src={goal.imageUrl}
                      alt={goal.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}

                <div className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs text-[var(--text-muted)]">
                        {goal.category} · {goal.priority} priority
                      </p>
                      <h3 className="mt-1 font-editorial text-xl font-semibold text-[var(--text-primary)] leading-snug">
                        {goal.title}
                      </h3>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(goal)}
                        aria-label={`Edit goal ${goal.title}`}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-muted)]"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteGoal(goal.id)}
                        aria-label={`Delete goal ${goal.title}`}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[#C1125B] hover:bg-[var(--bg-muted)]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {goal.description && (
                    <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
                      {goal.description}
                    </p>
                  )}

                  {/* Linked Milestones */}
                  {goal.milestones.length > 0 && (
                    <ul className="mt-4 space-y-1.5 pt-3 border-t border-[var(--border-subtle)]">
                      {goal.milestones.map((m) => (
                        <li key={m.id}>
                          <button
                            type="button"
                            onClick={() => handleToggleMilestone(goal.id, m.id)}
                            className="w-full flex items-center gap-2.5 text-left text-xs py-1 rounded-lg hover:bg-[var(--bg-surface-soft)] transition-colors"
                          >
                            <span
                              className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                m.completed
                                  ? 'bg-[var(--accent-bright)] border-[var(--accent-bright)] text-white'
                                  : 'border-[var(--border-strong)]'
                              }`}
                            >
                              {m.completed && <Check className="w-3 h-3" />}
                            </span>
                            <span
                              className={
                                m.completed
                                  ? 'line-through text-[var(--text-muted)]'
                                  : 'text-[var(--text-primary)]'
                              }
                            >
                              {m.title}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {goal.notes && (
                    <p className="mt-3 text-xs italic text-[var(--text-muted)]">
                      Note: {goal.notes}
                    </p>
                  )}
                </div>
              </div>

              {/* Progress Footer */}
              <div className="px-5 pb-5 pt-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-soft)]">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-medium text-[var(--text-secondary)]">
                    {goal.status} · Target {formatDisplayDate(goal.targetDate, data.profile.dateFormat)}
                  </span>
                  <span className="font-semibold tabular-nums text-[var(--accent-primary)]">
                    {goal.progress}%
                  </span>
                </div>

                <div className="h-2 w-full rounded-full bg-[var(--bg-muted)] overflow-hidden mb-2.5">
                  <motion.div
                    initial={false}
                    animate={{ width: `${goal.progress}%` }}
                    transition={{ duration: 0.3 }}
                    className="h-full rounded-full"
                    style={{
                      background: 'linear-gradient(90deg, #A51D65 0%, #EA4DAB 100%)',
                    }}
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <label htmlFor={`slider-${goal.id}`} className="sr-only">
                    Update progress for {goal.title}
                  </label>
                  <input
                    id={`slider-${goal.id}`}
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={goal.progress}
                    onChange={(e) => handleProgressChange(goal.id, Number(e.target.value))}
                    className="flex-1 accent-[#D52B88] cursor-pointer"
                  />
                  {goal.progress < 100 && (
                    <button
                      type="button"
                      onClick={() => handleProgressChange(goal.id, 100)}
                      className="text-xs font-medium text-[var(--accent-primary)] hover:underline whitespace-nowrap"
                    >
                      Mark Complete
                    </button>
                  )}
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}

      {/* Create / Edit Goal Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingGoal ? 'Edit Goal' : 'Create 2027 Goal'}
        subtitle="Define your intention, target date, and milestones."
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <label htmlFor="goal-title" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Goal title
            </label>
            <input
              id="goal-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="e.g., Graduate with distinction"
              className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
            {formError && (
              <p className="mt-1 text-xs text-[#C1125B]" role="alert">
                {formError}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="goal-cat" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Category
              </label>
              <select
                id="goal-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as GoalCategory)}
                className="planner-input w-full px-3 py-2.5 rounded-xl text-sm"
              >
                {GOAL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="goal-date" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Target completion date
              </label>
              <input
                id="goal-date"
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="planner-input w-full px-3 py-2.5 rounded-xl text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="goal-priority" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Priority level
              </label>
              <select
                id="goal-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                className="planner-input w-full px-3 py-2.5 rounded-xl text-sm"
              >
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
            <div>
              <label htmlFor="goal-progress" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Current progress ({progress}%)
              </label>
              <input
                id="goal-progress"
                type="range"
                min={0}
                max={100}
                step={5}
                value={progress}
                onChange={(e) => setProgress(Number(e.target.value))}
                className="w-full mt-2 accent-[#D52B88]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="goal-desc" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Description
            </label>
            <textarea
              id="goal-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              placeholder="Why does this goal matter to you?"
              className="planner-input w-full px-3.5 py-2 rounded-xl text-sm"
            />
          </div>

          {/* Linked milestones */}
          <div>
            <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Linked steps / milestones (checking these updates progress automatically)
            </span>
            <div className="flex gap-2">
              <input
                type="text"
                value={milestoneDraft}
                onChange={(e) => setMilestoneDraft(e.target.value)}
                placeholder="Add a milestone..."
                aria-label="Add a milestone"
                className="planner-input flex-1 px-3 py-2 rounded-xl text-sm"
              />
              <button
                type="button"
                onClick={handleAddMilestone}
                className="px-3.5 py-2 rounded-xl text-xs font-medium bg-[var(--bg-muted)] text-[var(--accent-primary)] hover:opacity-90"
              >
                Add Step
              </button>
            </div>
            {milestones.length > 0 && (
              <ul className="mt-2 space-y-1.5">
                {milestones.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-[var(--bg-surface-soft)]"
                  >
                    <span>{m.title}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setMilestones((prev) => prev.filter((item) => item.id !== m.id))
                      }
                      aria-label={`Remove milestone ${m.title}`}
                      className="text-[var(--text-muted)] hover:text-[#C1125B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <label htmlFor="goal-notes" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Notes
            </label>
            <input
              id="goal-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Resources, mentors, or reminders..."
              className="planner-input w-full px-3.5 py-2 rounded-xl text-sm"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Optional visual inspiration image
            </span>
            <div className="flex items-center gap-3">
              <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border border-[var(--border-strong)] hover:bg-[var(--bg-muted)]">
                <Upload className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                Upload image
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
              {imageUrl && (
                <button
                  type="button"
                  onClick={() => setImageUrl('')}
                  className="text-xs text-[var(--text-muted)] hover:text-[#C1125B]"
                >
                  Remove image
                </button>
              )}
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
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
              {editingGoal ? 'Save Changes' : 'Create Goal'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
