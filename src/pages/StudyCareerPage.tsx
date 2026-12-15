import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Check,
  GraduationCap,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { CircularProgress } from '../components/ui/CircularProgress';
import { formatDisplayDate, getTodayISO } from '../utils/plannerMath';
import { generateId } from '../utils/storage';
import type { CareerApplication, CareerSkill, StudyTask } from '../types/planner';

type TimerMode = 'focus' | 'short' | 'long' | 'custom';

export const StudyCareerPage: React.FC = () => {
  const { data, updateData, celebrate } = usePlanner();
  const sc = data.studyCareer;

  // Pomodoro state
  const [mode, setMode] = useState<TimerMode>('focus');
  const [customMin, setCustomMin] = useState(40);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  const totalModeSeconds =
    mode === 'focus'
      ? 25 * 60
      : mode === 'short'
      ? 5 * 60
      : mode === 'long'
      ? 15 * 60
      : Math.max(1, customMin) * 60;

  useEffect(() => {
    if (!running) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (mode === 'focus' || mode === 'custom') {
            updateData((d) => ({
              ...d,
              studyCareer: {
                ...d.studyCareer,
                pomodoroCompletedCount: d.studyCareer.pomodoroCompletedCount + 1,
              },
            }));
            celebrate('Focus session complete! Take a mindful breath.');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [running, mode, updateData, celebrate]);

  const switchTimerMode = (nextMode: TimerMode, nextCustom?: number) => {
    setRunning(false);
    setMode(nextMode);
    const mins =
      nextMode === 'focus'
        ? 25
        : nextMode === 'short'
        ? 5
        : nextMode === 'long'
        ? 15
        : Math.max(1, nextCustom ?? customMin);
    setSecondsLeft(mins * 60);
  };

  const formattedClock = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(
    secondsLeft % 60
  ).padStart(2, '0')}`;
  const timerPct =
    totalModeSeconds > 0
      ? Math.round(((totalModeSeconds - secondsLeft) / totalModeSeconds) * 100)
      : 0;

  // Subject form
  const [subName, setSubName] = useState('');
  const [subChapters, setSubChapters] = useState('10');
  const [subExam, setSubExam] = useState('');

  // Study task form
  const [taskTitle, setTaskTitle] = useState('');
  const [taskSub, setTaskSub] = useState('');
  const [taskType, setTaskType] = useState<StudyTask['type']>('Assignment');
  const [taskDue, setTaskDue] = useState(getTodayISO());

  // Skill form
  const [skillName, setSkillName] = useState('');
  const [skillCat, setSkillCat] = useState<CareerSkill['category']>('Skill');

  // Career application form
  const [appRole, setAppRole] = useState('');
  const [appOrg, setAppOrg] = useState('');
  const [appType, setAppType] = useState<CareerApplication['type']>('Internship');

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim()) return;
    updateData((prev) => ({
      ...prev,
      studyCareer: {
        ...prev.studyCareer,
        subjects: [
          ...prev.studyCareer.subjects,
          {
            id: generateId('sub'),
            name: subName.trim(),
            totalChapters: Math.max(1, Number(subChapters) || 10),
            completedChapters: 0,
            nextExamDate: subExam || undefined,
            notes: '',
          },
        ],
      },
    }));
    setSubName('');
    setSubExam('');
  };

  const handleAddStudyTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    updateData((prev) => ({
      ...prev,
      studyCareer: {
        ...prev.studyCareer,
        tasks: [
          ...prev.studyCareer.tasks,
          {
            id: generateId('st'),
            title: taskTitle.trim(),
            subject: taskSub.trim() || 'General',
            type: taskType,
            dueDate: taskDue || getTodayISO(),
            completed: false,
          },
        ],
      },
    }));
    setTaskTitle('');
  };

  const handleAddSkill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!skillName.trim()) return;
    updateData((prev) => ({
      ...prev,
      studyCareer: {
        ...prev.studyCareer,
        skills: [
          ...prev.studyCareer.skills,
          {
            id: generateId('sk'),
            name: skillName.trim(),
            category: skillCat,
            progress: 0,
            notes: '',
          },
        ],
      },
    }));
    setSkillName('');
  };

  const handleAddApplication = (e: React.FormEvent) => {
    e.preventDefault();
    if (!appRole.trim()) return;
    updateData((prev) => ({
      ...prev,
      studyCareer: {
        ...prev.studyCareer,
        applications: [
          {
            id: generateId('app'),
            role: appRole.trim(),
            organization: appOrg.trim() || 'Target Company',
            type: appType,
            status: 'Preparing',
            targetDate: getTodayISO(),
            notes: '',
          },
          ...prev.studyCareer.applications,
        ],
      },
    }));
    setAppRole('');
    setAppOrg('');
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-editorial text-3xl font-semibold text-[var(--text-primary)]">
          Study &amp; Career
        </h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Syllabus progress, Pomodoro focus studio, skills, career preparation, and your future self
        </p>
      </div>

      {/* TOP GRID: POMODORO STUDIO + ACADEMIC SYLLABUS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* POMODORO STUDY TIMER */}
        <section className="lg:col-span-5 planner-card rounded-2xl p-6 flex flex-col items-center text-center justify-between">
          <div className="w-full">
            <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
              Study Pomodoro Timer
            </h3>
            <p className="text-xs text-[var(--text-muted)] mt-0.5 tabular-nums">
              {sc.pomodoroCompletedCount} focus sessions completed
            </p>

            <div className="mt-4 inline-flex flex-wrap justify-center gap-1 p-1 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]">
              {(
                [
                  ['focus', '25m Focus'],
                  ['short', '5m Short'],
                  ['long', '15m Long'],
                  ['custom', 'Custom'],
                ] as [TimerMode, string][]
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => switchTimerMode(m)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                    mode === m
                      ? 'bg-[var(--accent-primary)] text-white'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {mode === 'custom' && (
              <div className="mt-3 flex items-center justify-center gap-2 text-xs">
                <label htmlFor="custom-pomo" className="text-[var(--text-muted)]">
                  Minutes:
                </label>
                <input
                  id="custom-pomo"
                  type="number"
                  min={1}
                  max={120}
                  value={customMin}
                  onChange={(e) => {
                    const v = Math.max(1, Number(e.target.value) || 25);
                    setCustomMin(v);
                    switchTimerMode('custom', v);
                  }}
                  className="planner-input w-16 px-2 py-1 rounded-lg text-center tabular-nums"
                />
              </div>
            )}
          </div>

          <div className="my-6">
            <CircularProgress
              percentage={timerPct}
              size={158}
              strokeWidth={10}
              label={formattedClock}
              sublabel={running ? 'in flow' : 'ready'}
              gradientId="pomoRing"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-medium text-white"
              style={{ background: 'linear-gradient(135deg, #A51D65, #D52B88)' }}
            >
              {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              {running ? 'Pause' : 'Start Focus'}
            </button>
            <button
              type="button"
              onClick={() => switchTimerMode(mode)}
              aria-label="Reset Pomodoro timer"
              className="p-2.5 rounded-xl border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)]"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </section>

        {/* ACADEMIC PLANNER */}
        <section className="lg:col-span-7 planner-card rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                Academic Syllabus &amp; Deadlines
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Track chapters completed, pending chapters, assignments &amp; exam dates
              </p>
            </div>
            <GraduationCap className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
          </div>

          {/* Add Subject */}
          <form onSubmit={handleAddSubject} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={subName}
              onChange={(e) => setSubName(e.target.value)}
              placeholder="Add subject e.g., Data Structures"
              aria-label="Subject name"
              className="planner-input sm:col-span-5 px-3 py-2 rounded-xl text-xs"
            />
            <input
              type="number"
              min={1}
              value={subChapters}
              onChange={(e) => setSubChapters(e.target.value)}
              placeholder="Chapters"
              aria-label="Total syllabus chapters"
              className="planner-input sm:col-span-2 px-2.5 py-2 rounded-xl text-xs tabular-nums"
            />
            <input
              type="date"
              value={subExam}
              onChange={(e) => setSubExam(e.target.value)}
              aria-label="Exam date"
              className="planner-input sm:col-span-3 px-2.5 py-2 rounded-xl text-xs"
            />
            <button
              type="submit"
              className="sm:col-span-2 px-3 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-primary)]"
            >
              Add
            </button>
          </form>

          {sc.subjects.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-3">
              Add your subjects above to track chapter-by-chapter syllabus mastery.
            </p>
          ) : (
            <div className="space-y-3">
              {sc.subjects.map((sub) => {
                const pending = Math.max(0, sub.totalChapters - sub.completedChapters);
                const pct = Math.round((sub.completedChapters / sub.totalChapters) * 100);
                return (
                  <div
                    key={sub.id}
                    className="p-3.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[var(--text-primary)]">
                          {sub.name}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] tabular-nums">
                          {sub.completedChapters}/{sub.totalChapters} chapters done · {pending} pending
                          {sub.nextExamDate
                            ? ` · Exam ${formatDisplayDate(sub.nextExamDate, data.profile.dateFormat)}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateData((prev) => ({
                              ...prev,
                              studyCareer: {
                                ...prev.studyCareer,
                                subjects: prev.studyCareer.subjects.map((s) =>
                                  s.id === sub.id
                                    ? {
                                        ...s,
                                        completedChapters: Math.max(0, s.completedChapters - 1),
                                      }
                                    : s
                                ),
                              },
                            }))
                          }
                          aria-label={`Decrease completed chapters for ${sub.name}`}
                          className="w-7 h-7 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold hover:bg-[var(--bg-muted)]"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateData((prev) => ({
                              ...prev,
                              studyCareer: {
                                ...prev.studyCareer,
                                subjects: prev.studyCareer.subjects.map((s) =>
                                  s.id === sub.id
                                    ? {
                                        ...s,
                                        completedChapters: Math.min(
                                          s.totalChapters,
                                          s.completedChapters + 1
                                        ),
                                      }
                                    : s
                                ),
                              },
                            }))
                          }
                          aria-label={`Increase completed chapters for ${sub.name}`}
                          className="w-7 h-7 rounded-lg bg-[var(--accent-tint)] text-[var(--accent-primary)] text-xs font-semibold"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateData((prev) => ({
                              ...prev,
                              studyCareer: {
                                ...prev.studyCareer,
                                subjects: prev.studyCareer.subjects.filter((s) => s.id !== sub.id),
                              },
                            }))
                          }
                          aria-label={`Delete subject ${sub.name}`}
                          className="p-1.5 text-[var(--text-muted)] hover:text-[#C1125B]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="h-1.5 rounded-full bg-[var(--bg-muted)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          background: 'linear-gradient(90deg, #A51D65, #EA4DAB)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Assignments / Exams / Study Schedule */}
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
            <h4 className="font-semibold text-sm text-[var(--text-primary)]">
              Assignments, Exams &amp; Study Schedule
            </h4>
            <form onSubmit={handleAddStudyTask} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder="Assignment, exam, or study block..."
                aria-label="Study task title"
                className="planner-input sm:col-span-5 px-3 py-2 rounded-xl text-xs"
              />
              <select
                aria-label="Study task type"
                value={taskType}
                onChange={(e) => setTaskType(e.target.value as StudyTask['type'])}
                className="planner-input sm:col-span-2 px-2 py-2 rounded-xl text-xs"
              >
                <option value="Assignment">Assignment</option>
                <option value="Exam">Exam</option>
                <option value="Study Session">Study Session</option>
              </select>
              <input
                type="date"
                value={taskDue}
                onChange={(e) => setTaskDue(e.target.value)}
                aria-label="Due date"
                className="planner-input sm:col-span-3 px-2.5 py-2 rounded-xl text-xs"
              />
              <button
                type="submit"
                className="sm:col-span-2 px-3 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-primary)]"
              >
                Add
              </button>
            </form>

            {sc.tasks.length > 0 && (
              <ul className="space-y-1.5">
                {sc.tasks.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[var(--bg-surface-soft)] text-xs"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        updateData((prev) => ({
                          ...prev,
                          studyCareer: {
                            ...prev.studyCareer,
                            tasks: prev.studyCareer.tasks.map((x) =>
                              x.id === t.id ? { ...x, completed: !x.completed } : x
                            ),
                          },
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
                      <span
                        className={
                          t.completed
                            ? 'line-through text-[var(--text-muted)]'
                            : 'text-[var(--text-primary)] font-medium'
                        }
                      >
                        {t.title}
                      </span>
                    </button>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[var(--text-muted)] tabular-nums">
                        {t.type} · {formatDisplayDate(t.dueDate, data.profile.dateFormat)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateData((prev) => ({
                            ...prev,
                            studyCareer: {
                              ...prev.studyCareer,
                              tasks: prev.studyCareer.tasks.filter((x) => x.id !== t.id),
                            },
                          }))
                        }
                        aria-label={`Delete task ${t.title}`}
                        className="text-[var(--text-muted)] hover:text-[#C1125B]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* CAREER TRACKER: SKILLS, COURSES, CERTIFICATIONS, PROJECTS + APPLICATIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-6 planner-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
                Skills, Courses &amp; Projects
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Track learning progress across skills, courses, certifications, and builds
              </p>
            </div>
            <Briefcase className="w-5 h-5 text-[var(--accent-primary)] shrink-0" />
          </div>

          <form onSubmit={handleAddSkill} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              placeholder="Add skill, course, certification, or project..."
              aria-label="Skill or course name"
              className="planner-input flex-1 min-w-[160px] px-3 py-2 rounded-xl text-xs"
            />
            <select
              aria-label="Learning item type"
              value={skillCat}
              onChange={(e) => setSkillCat(e.target.value as CareerSkill['category'])}
              className="planner-input px-2.5 py-2 rounded-xl text-xs"
            >
              <option value="Skill">Skill</option>
              <option value="Course">Course</option>
              <option value="Certification">Certification</option>
              <option value="Project">Project</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-primary)]"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </form>

          {sc.skills.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-4">
              Add a skill or project you want to master in 2027.
            </p>
          ) : (
            <div className="space-y-3">
              {sc.skills.map((skill) => (
                <div
                  key={skill.id}
                  className="p-3.5 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-primary)]">
                        {skill.name}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">{skill.category}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold tabular-nums text-[var(--accent-primary)]">
                        {skill.progress}%
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateData((prev) => ({
                            ...prev,
                            studyCareer: {
                              ...prev.studyCareer,
                              skills: prev.studyCareer.skills.filter((s) => s.id !== skill.id),
                            },
                          }))
                        }
                        aria-label={`Delete skill ${skill.name}`}
                        className="text-[var(--text-muted)] hover:text-[#C1125B]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={skill.progress}
                    aria-label={`Progress for ${skill.name}`}
                    onChange={(e) =>
                      updateData((prev) => ({
                        ...prev,
                        studyCareer: {
                          ...prev.studyCareer,
                          skills: prev.studyCareer.skills.map((s) =>
                            s.id === skill.id ? { ...s, progress: Number(e.target.value) } : s
                          ),
                        },
                      }))
                    }
                    className="w-full accent-[#D52B88] cursor-pointer"
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* INTERNSHIP, JOB & INTERVIEW PREP TRACKER */}
        <section className="lg:col-span-6 planner-card rounded-2xl p-6 space-y-4">
          <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            Internships, Jobs &amp; Interview Prep
          </h3>
          <form onSubmit={handleAddApplication} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={appRole}
              onChange={(e) => setAppRole(e.target.value)}
              placeholder="Role or prep topic..."
              aria-label="Role or interview topic"
              className="planner-input sm:col-span-5 px-3 py-2 rounded-xl text-xs"
            />
            <input
              type="text"
              value={appOrg}
              onChange={(e) => setAppOrg(e.target.value)}
              placeholder="Company / Focus"
              aria-label="Organization or focus area"
              className="planner-input sm:col-span-3 px-3 py-2 rounded-xl text-xs"
            />
            <select
              aria-label="Application type"
              value={appType}
              onChange={(e) => setAppType(e.target.value as CareerApplication['type'])}
              className="planner-input sm:col-span-2 px-2 py-2 rounded-xl text-xs"
            >
              <option value="Internship">Internship</option>
              <option value="Job">Job</option>
              <option value="Interview Prep">Interview Prep</option>
            </select>
            <button
              type="submit"
              className="sm:col-span-2 px-3 py-2 rounded-xl text-xs font-medium text-white bg-[var(--accent-primary)]"
            >
              Add
            </button>
          </form>

          {sc.applications.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-4">
              Track internship applications, job interviews, and preparation milestones here.
            </p>
          ) : (
            <ul className="space-y-2">
              {sc.applications.map((app) => (
                <li
                  key={app.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-[var(--text-primary)]">{app.role}</p>
                    <p className="text-[var(--text-muted)]">
                      {app.organization} · {app.type}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Status for ${app.role}`}
                      value={app.status}
                      onChange={(e) =>
                        updateData((prev) => ({
                          ...prev,
                          studyCareer: {
                            ...prev.studyCareer,
                            applications: prev.studyCareer.applications.map((a) =>
                              a.id === app.id
                                ? { ...a, status: e.target.value as CareerApplication['status'] }
                                : a
                            ),
                          },
                        }))
                      }
                      className="planner-input px-2 py-1 rounded-lg text-xs"
                    >
                      <option value="Preparing">Preparing</option>
                      <option value="Applied">Applied</option>
                      <option value="Interviewing">Interviewing</option>
                      <option value="Offer">Offer</option>
                      <option value="Completed">Completed</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        updateData((prev) => ({
                          ...prev,
                          studyCareer: {
                            ...prev.studyCareer,
                            applications: prev.studyCareer.applications.filter(
                              (a) => a.id !== app.id
                            ),
                          },
                        }))
                      }
                      aria-label={`Delete application ${app.role}`}
                      className="text-[var(--text-muted)] hover:text-[#C1125B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* MY FUTURE SELF */}
      <section
        className="rounded-3xl p-6 sm:p-8 border border-[var(--border-subtle)]"
        style={{
          background:
            'linear-gradient(135deg, var(--bg-surface) 0%, var(--bg-muted) 100%)',
          boxShadow: 'var(--card-shadow)',
        }}
      >
        <div className="flex items-center gap-2.5 mb-2">
          <Sparkles className="w-5 h-5 text-[var(--accent-primary)]" />
          <h3 className="font-editorial text-2xl font-semibold text-[var(--text-primary)]">
            My Future Self
          </h3>
        </div>
        <p className="text-sm text-[var(--text-muted)] mb-4">
          Write a letter to the woman you are becoming—your dream career, creative impact, and daily life three years from now.
        </p>
        <label htmlFor="future-self-vision" className="sr-only">
          My Future Self career aspirations
        </label>
        <textarea
          id="future-self-vision"
          rows={5}
          value={sc.futureSelfVision}
          onChange={(e) =>
            updateData((prev) => ({
              ...prev,
              studyCareer: { ...prev.studyCareer, futureSelfVision: e.target.value },
            }))
          }
          placeholder="Dear Future Me, by the end of 2027 I see myself..."
          className="planner-input w-full p-4 rounded-2xl text-sm leading-relaxed"
        />
      </section>
    </div>
  );
};
