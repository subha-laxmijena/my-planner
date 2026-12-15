import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import type { GoalCategory, ThemeId } from '../../types/planner';
import { CURATED_ASSETS, generateId, readAndCompressImage } from '../../utils/storage';
import { getTodayISO } from '../../utils/plannerMath';
import { SafeImage } from '../ui/SafeImage';

const THEME_OPTIONS: {
  id: ThemeId;
  name: string;
  desc: string;
  previewBg: string;
  previewSidebar: string;
  previewAccent: string;
}[] = [
  {
    id: 'default-pink',
    name: 'Default Pink',
    desc: 'Deep burgundy sidebar, luminous rose-blush canvas, rich magenta accents.',
    previewBg: '#FFF0F7',
    previewSidebar: '#4B1038',
    previewAccent: '#D52B88',
  },
  {
    id: 'dark-burgundy',
    name: 'Dark Burgundy',
    desc: 'Velvet wine evening surfaces with warm blush typography and vibrant pink.',
    previewBg: '#27081D',
    previewSidebar: '#4B1038',
    previewAccent: '#EA4DAB',
  },
  {
    id: 'soft-blush',
    name: 'Soft Blush',
    desc: 'Airy rose-tinted ivory pages with petal-pink sidebar and quiet raspberry ink.',
    previewBg: '#FFF9FC',
    previewSidebar: '#FCE3F1',
    previewAccent: '#A51D65',
  },
];

const QUICK_CATEGORIES: GoalCategory[] = [
  'Career Goals',
  'Academic Goals',
  'Financial Goals',
  'Health Goals',
  'Personal Development',
  'Travel Goals',
];

export const Onboarding: React.FC = () => {
  const { data, updateData, setTheme } = usePlanner();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [name, setName] = useState(data.profile.name || '');
  const [nameError, setNameError] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(data.profile.avatarUrl || '');
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(data.profile.theme);

  const [goalDraft, setGoalDraft] = useState('');
  const [goalCat, setGoalCat] = useState<GoalCategory>('Career Goals');
  const [starterGoals, setStarterGoals] = useState<{ title: string; category: GoalCategory }[]>([]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await readAndCompressImage(file, 360, 0.85);
      setAvatarUrl(compressed);
    } catch {
      // ignore invalid file
    }
  };

  const handleAddGoalDraft = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = goalDraft.trim();
    if (!trimmed) return;
    setStarterGoals((prev) => [...prev, { title: trimmed, category: goalCat }]);
    setGoalDraft('');
  };

  const handleNextFromStep1 = () => {
    if (!name.trim()) {
      setNameError('Please enter your preferred display name.');
      return;
    }
    setNameError('');
    setStep(2);
  };

  const handleFinish = () => {
    const finalName = name.trim() || 'Subha';
    const today = getTodayISO();
    const pendingTitle = goalDraft.trim();
    const allGoals = pendingTitle
      ? [...starterGoals, { title: pendingTitle, category: goalCat }]
      : starterGoals;

    updateData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        name: finalName,
        avatarUrl,
        theme: selectedTheme,
        onboardingCompleted: true,
      },
      goals: [
        ...prev.goals,
        ...allGoals.map((g) => ({
          id: generateId('goal'),
          title: g.title,
          description: '',
          category: g.category,
          targetDate: '2027-12-31',
          priority: 'High' as const,
          progress: 0,
          status: 'Not Started' as const,
          notes: '',
          milestones: [],
          createdAt: today,
        })),
      ],
    }));
  };

  return (
    <div className="min-h-screen planner-canvas flex items-center justify-center p-4 sm:p-8">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl"
      >
        {/* Left editorial botanical cover */}
        <div className="lg:col-span-5 relative min-h-[220px] lg:min-h-[540px] flex flex-col justify-between p-7 text-white overflow-hidden">
          <img
            src={CURATED_ASSETS.heroVelvet}
            alt="Deep burgundy silk and blush peonies"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(165deg, rgba(75,16,56,0.72) 0%, rgba(103,20,63,0.68) 45%, rgba(75,16,56,0.92) 100%)',
            }}
          />

          <div className="relative z-10 flex items-center gap-2.5">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #D52B88 0%, #EA4DAB 100%)' }}
            >
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="font-editorial text-sm font-semibold tracking-wider">
                MY DREAM PLANNER
              </p>
              <p className="text-[11px] tracking-widest text-[#FCE3F1]/80 tabular-nums">
                2027 EDITION
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-8">
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold leading-tight text-white">
              Your 2027, your story.
            </h1>
            <p className="mt-3 text-sm text-[#FCE3F1]/90 leading-relaxed">
              A private sanctuary for your goals, daily rituals, finances, study plans, vision boards, and reflections.
            </p>
            <p className="mt-6 font-editorial italic text-sm text-[#F28CCB]">
              &ldquo;A little progress every day creates a beautiful life.&rdquo;
            </p>
          </div>
        </div>

        {/* Right setup steps */}
        <div className="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-between">
          <div>
            {/* Progress indicator */}
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-6">
              <span className="font-medium text-[var(--accent-primary)]">
                Step {step} of 3
              </span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3].map((n) => (
                  <span
                    key={n}
                    className="h-1.5 rounded-full transition-all duration-200"
                    style={{
                      width: step === n ? 28 : 10,
                      backgroundColor:
                        step >= n ? 'var(--accent-bright)' : 'var(--bg-muted)',
                    }}
                  />
                ))}
              </div>
            </div>

            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-5"
              >
                <div>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
                    Welcome to your space
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                    Personalise your planner so every morning greeting feels unmistakably yours.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="onboarding-name"
                    className="block text-sm font-medium text-[var(--text-primary)] mb-1.5"
                  >
                    Preferred display name
                  </label>
                  <input
                    id="onboarding-name"
                    type="text"
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (nameError) setNameError('');
                    }}
                    placeholder="e.g., Subha"
                    className="planner-input w-full px-4 py-3 rounded-xl text-sm"
                  />
                  {nameError && (
                    <p className="mt-1.5 text-xs text-[#C1125B]" role="alert">
                      {nameError}
                    </p>
                  )}
                </div>

                <div>
                  <span className="block text-sm font-medium text-[var(--text-primary)] mb-2">
                    Profile photograph (optional)
                  </span>
                  <div className="flex items-center gap-4">
                    {avatarUrl ? (
                      <SafeImage
                        src={avatarUrl}
                        alt="Profile preview"
                        className="w-16 h-16 rounded-full object-cover border-2 border-[var(--accent-soft)]"
                      />
                    ) : (
                      <div
                        className="w-16 h-16 rounded-full flex items-center justify-center font-editorial text-xl font-semibold text-white"
                        style={{
                          background: 'linear-gradient(135deg, #67143F 0%, #D52B88 100%)',
                        }}
                      >
                        {(name.trim()[0] || 'S').toUpperCase()}
                      </div>
                    )}
                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition-colors">
                      <Upload className="w-4 h-4 text-[var(--accent-primary)]" />
                      Upload photo
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                    {avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setAvatarUrl('')}
                        className="text-xs text-[var(--text-muted)] hover:text-[var(--accent-primary)]"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-5"
              >
                <div>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
                    Your main 2027 intentions
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                    Add one or more dreams you want to focus on this year. You can always add or refine them later.
                  </p>
                </div>

                <form onSubmit={handleAddGoalDraft} className="space-y-3">
                  <div>
                    <label
                      htmlFor="onboarding-goal"
                      className="block text-sm font-medium text-[var(--text-primary)] mb-1.5"
                    >
                      Add a 2027 goal
                    </label>
                    <input
                      id="onboarding-goal"
                      type="text"
                      value={goalDraft}
                      onChange={(e) => setGoalDraft(e.target.value)}
                      placeholder="e.g., Land a dream internship or save ₹1,00,000"
                      className="planner-input w-full px-4 py-2.5 rounded-xl text-sm"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="onboarding-goal-cat" className="sr-only">
                      Goal category
                    </label>
                    <select
                      id="onboarding-goal-cat"
                      value={goalCat}
                      onChange={(e) => setGoalCat(e.target.value as GoalCategory)}
                      className="planner-input px-3 py-2 rounded-xl text-sm"
                    >
                      {QUICK_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-medium text-white transition-opacity hover:opacity-95"
                      style={{
                        background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)',
                      }}
                    >
                      <Plus className="w-4 h-4" />
                      Add Goal
                    </button>
                  </div>
                </form>

                {starterGoals.length > 0 ? (
                  <ul className="space-y-2 max-h-44 overflow-y-auto pt-1">
                    {starterGoals.map((g, idx) => (
                      <li
                        key={`${g.title}-${idx}`}
                        className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                            {g.title}
                          </p>
                          <p className="text-xs text-[var(--text-muted)]">{g.category}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setStarterGoals((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Remove goal ${g.title}`}
                          className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[#C1125B] hover:bg-[var(--bg-muted)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-[var(--text-muted)] py-3">
                    Prefer a blank canvas? You can skip this step and add goals inside your dashboard anytime.
                  </p>
                )}
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                className="space-y-5"
              >
                <div>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">
                    Choose your palette
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                    Select the mood you love waking up to. You can switch themes anytime in one click.
                  </p>
                </div>

                <div className="space-y-3">
                  {THEME_OPTIONS.map((t) => {
                    const active = selectedTheme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setSelectedTheme(t.id);
                          setTheme(t.id);
                        }}
                        className={`w-full text-left flex items-center gap-4 p-4 rounded-2xl border transition-all ${
                          active
                            ? 'border-[var(--accent-bright)] bg-[var(--bg-surface-soft)] shadow-sm'
                            : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <div
                          className="w-14 h-12 rounded-xl overflow-hidden flex shrink-0 border border-black/10"
                          style={{ backgroundColor: t.previewBg }}
                        >
                          <div
                            className="w-4 h-full"
                            style={{ backgroundColor: t.previewSidebar }}
                          />
                          <div className="flex-1 p-1.5 flex flex-col justify-between">
                            <span
                              className="w-6 h-1.5 rounded-full"
                              style={{ backgroundColor: t.previewAccent }}
                            />
                            <span
                              className="w-4 h-1.5 rounded-full opacity-40"
                              style={{ backgroundColor: t.previewAccent }}
                            />
                          </div>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-sm text-[var(--text-primary)]">
                              {t.name}
                            </span>
                            {active && (
                              <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)]">
                                <Check className="w-3.5 h-3.5" /> Selected
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
                            {t.desc}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </div>

          {/* Step navigation footer */}
          <div className="mt-8 pt-5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="px-4 py-2.5 rounded-xl text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] transition-colors"
              >
                Back
              </button>
            ) : (
              <div />
            )}

            {step === 1 && (
              <button
                type="button"
                onClick={handleNextFromStep1}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-medium text-white transition-all hover:opacity-95 whitespace-nowrap"
                style={{
                  background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)',
                }}
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {step === 2 && (
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-medium text-white transition-all hover:opacity-95 whitespace-nowrap"
                style={{
                  background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)',
                }}
              >
                Choose Theme
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-medium text-white transition-all hover:opacity-95 whitespace-nowrap"
                style={{
                  background: 'linear-gradient(135deg, #67143F 0%, #D52B88 60%, #EA4DAB 100%)',
                }}
              >
                Enter My 2027 Planner
                <Sparkles className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
};
