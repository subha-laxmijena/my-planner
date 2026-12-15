import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Feather,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { SafeImage } from '../components/ui/SafeImage';
import {
  formatDateISO,
  formatDisplayDate,
  getTodayISO,
} from '../utils/plannerMath';
import { generateId, readAndCompressImage } from '../utils/storage';
import type { JournalEntry, JournalSection, MoodOption } from '../types/planner';

const SECTIONS: JournalSection[] = [
  'Daily Journal',
  'Gratitude Journal',
  'Weekly Reflection',
  'Monthly Reflection',
  'Lessons Learned',
  'Memorable Moments',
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

export const JournalPage: React.FC = () => {
  const { data, updateData } = usePlanner();
  const todayISO = getTodayISO();

  const [sectionFilter, setSectionFilter] = useState<JournalSection | 'All'>('All');
  const [dateFilter, setDateFilter] = useState<string | null>(null);
  const [calMonth, setCalMonth] = useState<Date>(() => new Date());

  // Editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayISO);
  const [section, setSection] = useState<JournalSection>('Daily Journal');
  const [mood, setMood] = useState<MoodOption>('Grateful');
  const [content, setContent] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [error, setError] = useState('');
  const [savedToast, setSavedToast] = useState(false);

  const entryDates = useMemo(
    () => new Set(data.journalEntries.map((e) => e.date)),
    [data.journalEntries]
  );

  const filteredEntries = useMemo(() => {
    return data.journalEntries
      .filter((e) => (sectionFilter === 'All' ? true : e.section === sectionFilter))
      .filter((e) => (dateFilter ? e.date === dateFilter : true))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data.journalEntries, sectionFilter, dateFilter]);

  const startNewEntry = () => {
    setEditingId(null);
    setTitle('');
    setDate(dateFilter ?? todayISO);
    setSection(sectionFilter === 'All' ? 'Daily Journal' : sectionFilter);
    setMood('Grateful');
    setContent('');
    setPhotoUrl('');
    setError('');
  };

  const openEntry = (entry: JournalEntry) => {
    setEditingId(entry.id);
    setTitle(entry.title);
    setDate(entry.date);
    setSection(entry.section);
    setMood(entry.mood);
    setContent(entry.content);
    setPhotoUrl(entry.photoUrl ?? '');
    setError('');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await readAndCompressImage(file, 840, 0.82);
      setPhotoUrl(compressed);
    } catch {
      // ignore
    }
  };

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) {
      setError('Write a title or journal reflection before saving.');
      return;
    }
    const payload: JournalEntry = {
      id: editingId ?? generateId('jr'),
      title: title.trim() || `${section} — ${formatDisplayDate(date, data.profile.dateFormat)}`,
      date: date || todayISO,
      section,
      mood,
      content: content.trim(),
      photoUrl: photoUrl || undefined,
      updatedAt: new Date().toISOString(),
    };
    updateData((prev) => ({
      ...prev,
      journalEntries: editingId
        ? prev.journalEntries.map((x) => (x.id === editingId ? payload : x))
        : [payload, ...prev.journalEntries],
    }));
    setEditingId(payload.id);
    setError('');
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2000);
  };

  // Mini calendar days
  const calYear = calMonth.getFullYear();
  const calMonIdx = calMonth.getMonth();
  const daysInCalMonth = new Date(calYear, calMonIdx + 1, 0).getDate();
  const firstDow = new Date(calYear, calMonIdx, 1).getDay();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-3xl font-semibold text-[var(--text-primary)]">
            Personal Journal
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            A calm, distraction-free space for gratitude, reflections, and cherished memories
          </p>
        </div>
        <button
          type="button"
          onClick={startNewEntry}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white whitespace-nowrap shrink-0"
          style={{ background: 'linear-gradient(135deg, #A51D65, #D52B88)' }}
        >
          <Plus className="w-4 h-4" />
          New Entry
        </button>
      </div>

      {/* Section tabs */}
      <div className="flex flex-wrap gap-1.5">
        {(['All', ...SECTIONS] as (JournalSection | 'All')[]).map((sec) => {
          const active = sectionFilter === sec;
          return (
            <button
              key={sec}
              type="button"
              onClick={() => setSectionFilter(sec)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                active
                  ? 'text-white border-transparent'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
              }`}
              style={
                active
                  ? { background: 'linear-gradient(135deg, #A51D65, #D52B88)' }
                  : undefined
              }
            >
              {sec}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Distraction-free Writing Canvas */}
        <section className="lg:col-span-8 planner-card rounded-3xl p-6 sm:p-8">
          <form onSubmit={handleSaveEntry} className="space-y-5">
            <div className="flex flex-wrap items-center gap-2.5 pb-4 border-b border-[var(--border-subtle)]">
              <select
                aria-label="Journal section"
                value={section}
                onChange={(e) => setSection(e.target.value as JournalSection)}
                className="planner-input px-3 py-1.5 rounded-xl text-xs font-medium"
              >
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <input
                type="date"
                aria-label="Entry date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="planner-input px-3 py-1.5 rounded-xl text-xs tabular-nums"
              />

              <select
                aria-label="Entry mood"
                value={mood}
                onChange={(e) => setMood(e.target.value as MoodOption)}
                className="planner-input px-3 py-1.5 rounded-xl text-xs font-medium"
              >
                {MOODS.map((m) => (
                  <option key={m} value={m}>
                    Mood: {m}
                  </option>
                ))}
              </select>

              <label className="ml-auto cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)]">
                <Upload className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                Photo
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <label htmlFor="journal-title" className="sr-only">
                Entry title
              </label>
              <input
                id="journal-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Give today's page a gentle title..."
                className="w-full bg-transparent font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/60 focus:outline-none"
              />
            </div>

            {photoUrl && (
              <div className="relative rounded-2xl overflow-hidden max-h-64">
                <SafeImage src={photoUrl} alt={title || 'Journal memory'} className="w-full max-h-64 object-cover" />
                <button
                  type="button"
                  onClick={() => setPhotoUrl('')}
                  className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-black/60 text-white text-xs"
                >
                  Remove photo
                </button>
              </div>
            )}

            <div>
              <label htmlFor="journal-body" className="sr-only">
                Journal entry text
              </label>
              <textarea
                id="journal-body"
                rows={11}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Write freely... What are you grateful for? What shifted in your perspective today?"
                className="w-full bg-transparent text-[15px] leading-[1.85] text-[var(--text-primary)] placeholder:text-[var(--text-muted)]/65 focus:outline-none resize-y"
              />
            </div>

            {error && (
              <p className="text-xs text-[#C1125B]" role="alert">
                {error}
              </p>
            )}

            <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-[var(--accent-primary)]">
                {savedToast ? 'Entry saved privately to your journal.' : ''}
              </span>
              <div className="flex items-center gap-2">
                {editingId && (
                  <button
                    type="button"
                    onClick={() => {
                      updateData((prev) => ({
                        ...prev,
                        journalEntries: prev.journalEntries.filter((x) => x.id !== editingId),
                      }));
                      startNewEntry();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium text-[#C1125B] hover:bg-[var(--bg-muted)]"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                )}
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-sm font-medium text-white"
                  style={{ background: 'linear-gradient(135deg, #A51D65, #D52B88)' }}
                >
                  {editingId ? 'Update Entry' : 'Save Entry'}
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* RIGHT: Calendar History & Past Entries */}
        <aside className="lg:col-span-4 space-y-5">
          {/* Calendar History */}
          <div className="planner-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
                {calMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </h3>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setCalMonth(new Date(calYear, calMonIdx - 1, 1))}
                  aria-label="Previous journal month"
                  className="p-1.5 rounded-lg hover:bg-[var(--bg-muted)]"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setCalMonth(new Date(calYear, calMonIdx + 1, 1))}
                  aria-label="Next journal month"
                  className="p-1.5 rounded-lg hover:bg-[var(--bg-muted)]"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-[var(--text-muted)] mb-1">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <span key={`${d}-${i}`}>{d}</span>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-xs tabular-nums">
              {Array.from({ length: firstDow }, (_, i) => (
                <span key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInCalMonth }, (_, i) => {
                const day = i + 1;
                const iso = formatDateISO(new Date(calYear, calMonIdx, day));
                const hasEntry = entryDates.has(iso);
                const selected = dateFilter === iso;
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setDateFilter(selected ? null : iso)}
                    className={`h-8 rounded-lg font-medium transition-colors ${
                      selected
                        ? 'bg-[var(--accent-primary)] text-white'
                        : hasEntry
                        ? 'bg-[var(--accent-tint)] text-[var(--accent-primary)] font-semibold'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter(null)}
                className="mt-3 text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                Show all dates
              </button>
            )}
          </div>

          {/* Saved entries list */}
          <div className="planner-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
                Journal Archive
              </h3>
              <span className="text-xs text-[var(--text-muted)] tabular-nums">
                {filteredEntries.length}
              </span>
            </div>

            {filteredEntries.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--text-muted)]">
                <Feather className="w-5 h-5 mx-auto mb-2 opacity-50 text-[var(--accent-primary)]" />
                No journal entries here yet.
              </div>
            ) : (
              <ul className="space-y-2 max-h-80 overflow-y-auto">
                {filteredEntries.map((entry) => {
                  const isSelected = editingId === entry.id;
                  return (
                    <li key={entry.id}>
                      <button
                        type="button"
                        onClick={() => openEntry(entry)}
                        className={`w-full text-left p-3 rounded-xl border transition-colors ${
                          isSelected
                            ? 'bg-[var(--accent-tint)] border-[var(--accent-bright)]'
                            : 'bg-[var(--bg-surface-soft)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                          {entry.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] mt-0.5 tabular-nums">
                          {entry.section} · {formatDisplayDate(entry.date, data.profile.dateFormat)} · {entry.mood}
                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
