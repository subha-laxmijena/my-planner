import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { Modal } from '../components/ui/Modal';
import {
  addDaysISO,
  formatDateISO,
  formatDisplayDate,
  getTodayISO,
} from '../utils/plannerMath';
import { generateId } from '../utils/storage';
import type { CalendarEvent, CalendarEventCategory } from '../types/planner';

type CalendarView = 'Month' | 'Week' | 'Day' | 'Year';

const CATEGORIES: CalendarEventCategory[] = [
  'Personal',
  'Academic',
  'Exam',
  'Deadline',
  'Appointment',
  'Birthday',
  'Reminder',
];

const CATEGORY_SHADES: Record<CalendarEventCategory, { bg: string; text: string }> = {
  Personal: { bg: '#FCE3F1', text: '#67143F' },
  Academic: { bg: '#F7D2E8', text: '#4B1038' },
  Exam: { bg: '#D52B88', text: '#FFFFFF' },
  Deadline: { bg: '#A51D65', text: '#FFFFFF' },
  Appointment: { bg: '#E8C5E8', text: '#4B1038' },
  Birthday: { bg: '#EA4DAB', text: '#FFFFFF' },
  Reminder: { bg: '#F2B8DA', text: '#4B1038' },
};

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const CalendarPage: React.FC = () => {
  const { data, updateData } = usePlanner();
  const todayISO = getTodayISO();

  const [view, setView] = useState<CalendarView>('Month');
  const [anchorDate, setAnchorDate] = useState<Date>(() => new Date());
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);

  // Form fields
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayISO);
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [category, setCategory] = useState<CalendarEventCategory>('Personal');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const weekStartsMonday = data.profile.weekStartsOn === 'Monday';
  const weekdayHeaders = weekStartsMonday
    ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of data.calendarEvents) {
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [data.calendarEvents]);

  const openNewEvent = (presetDate?: string) => {
    setEditingEvent(null);
    setTitle('');
    setDate(presetDate ?? formatDateISO(anchorDate));
    setStartTime('');
    setEndTime('');
    setCategory('Personal');
    setDescription('');
    setError('');
    setModalOpen(true);
  };

  const openEventDetails = (ev: CalendarEvent) => {
    setEditingEvent(ev);
    setTitle(ev.title);
    setDate(ev.date);
    setStartTime(ev.startTime ?? '');
    setEndTime(ev.endTime ?? '');
    setCategory(ev.category);
    setDescription(ev.description);
    setError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter an event title.');
      return;
    }
    const payload: CalendarEvent = {
      id: editingEvent?.id ?? generateId('ev'),
      title: title.trim(),
      date: date || todayISO,
      startTime: startTime || undefined,
      endTime: endTime || undefined,
      category,
      description: description.trim(),
    };
    updateData((prev) => ({
      ...prev,
      calendarEvents: editingEvent
        ? prev.calendarEvents.map((x) => (x.id === editingEvent.id ? payload : x))
        : [...prev.calendarEvents, payload],
    }));
    setModalOpen(false);
  };

  const handleDelete = () => {
    if (!editingEvent) return;
    updateData((prev) => ({
      ...prev,
      calendarEvents: prev.calendarEvents.filter((x) => x.id !== editingEvent.id),
    }));
    setModalOpen(false);
  };

  // Navigation arrows
  const navigatePrev = () => {
    const d = new Date(anchorDate);
    if (view === 'Month') d.setMonth(d.getMonth() - 1);
    else if (view === 'Week') d.setDate(d.getDate() - 7);
    else if (view === 'Day') d.setDate(d.getDate() - 1);
    else d.setFullYear(d.getFullYear() - 1);
    setAnchorDate(d);
  };

  const navigateNext = () => {
    const d = new Date(anchorDate);
    if (view === 'Month') d.setMonth(d.getMonth() + 1);
    else if (view === 'Week') d.setDate(d.getDate() + 7);
    else if (view === 'Day') d.setDate(d.getDate() + 1);
    else d.setFullYear(d.getFullYear() + 1);
    setAnchorDate(d);
  };

  // Month grid cells
  const monthGrid = useMemo(() => {
    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth();
    const first = new Date(year, month, 1);
    const firstDow = first.getDay(); // 0=Sun..6=Sat
    const offset = weekStartsMonday ? (firstDow === 0 ? 6 : firstDow - 1) : firstDow;
    const start = new Date(year, month, 1 - offset);
    const cells: { iso: string; day: number; inMonth: boolean }[] = [];
    for (let i = 0; i < 42; i += 1) {
      const dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      cells.push({
        iso: formatDateISO(dt),
        day: dt.getDate(),
        inMonth: dt.getMonth() === month,
      });
    }
    return cells;
  }, [anchorDate, weekStartsMonday]);

  // Week grid cells
  const weekDays = useMemo(() => {
    const dow = anchorDate.getDay();
    const offset = weekStartsMonday ? (dow === 0 ? 6 : dow - 1) : dow;
    const startISO = addDaysISO(formatDateISO(anchorDate), -offset);
    return Array.from({ length: 7 }, (_, i) => {
      const iso = addDaysISO(startISO, i);
      return { iso, label: weekdayHeaders[i] };
    });
  }, [anchorDate, weekStartsMonday]);

  const anchorISO = formatDateISO(anchorDate);
  const headingLabel =
    view === 'Year'
      ? `${anchorDate.getFullYear()}`
      : view === 'Day'
      ? formatDisplayDate(anchorISO, data.profile.dateFormat)
      : `${MONTH_NAMES[anchorDate.getMonth()]} ${anchorDate.getFullYear()}`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-editorial text-3xl font-semibold text-[var(--text-primary)]">
            Calendar
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Events, deadlines, exams, birthdays &amp; appointments
          </p>
        </div>
        <button
          type="button"
          onClick={() => openNewEvent()}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium text-white whitespace-nowrap shrink-0"
          style={{
            background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)',
          }}
        >
          <Plus className="w-4 h-4" />
          Add Event
        </button>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={navigatePrev}
            aria-label="Previous period"
            className="p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)]"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)] min-w-[175px] text-center tabular-nums">
            {headingLabel}
          </h3>
          <button
            type="button"
            onClick={navigateNext}
            aria-label="Next period"
            className="p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:bg-[var(--bg-muted)]"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setAnchorDate(new Date())}
            className="ml-1 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--accent-tint)] text-[var(--accent-primary)]"
          >
            Today
          </button>
          <button
            type="button"
            onClick={() => setAnchorDate(new Date(data.profile.plannerYear, 0, 1))}
            className="px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
          >
            {data.profile.plannerYear}
          </button>
        </div>

        <div
          className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] self-start"
          role="tablist"
          aria-label="Calendar views"
        >
          {(['Month', 'Week', 'Day', 'Year'] as CalendarView[]).map((v) => {
            const active = view === v;
            return (
              <button
                key={v}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setView(v)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                  active ? 'text-white' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                style={
                  active
                    ? { background: 'linear-gradient(135deg, #A51D65 0%, #D52B88 100%)' }
                    : undefined
                }
              >
                {v}
              </button>
            );
          })}
        </div>
      </div>

      {/* Category legend (clean unboxed text with tiny color square) */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--text-muted)]">
        {CATEGORIES.map((c) => (
          <span key={c} className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-xs shrink-0"
              style={{ backgroundColor: CATEGORY_SHADES[c].bg, border: '1px solid rgba(103,20,63,0.2)' }}
            />
            {c}
          </span>
        ))}
      </div>

      {/* MONTH VIEW */}
      {view === 'Month' && (
        <div className="planner-card rounded-2xl overflow-hidden">
          <div className="grid grid-cols-7 border-b border-[var(--border-subtle)] bg-[var(--bg-surface-soft)]">
            {weekdayHeaders.map((day) => (
              <div
                key={day}
                className="py-2.5 text-center text-xs font-semibold text-[var(--text-muted)]"
              >
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-[var(--border-subtle)]">
            {monthGrid.map((cell) => {
              const dayEvents = eventsByDate.get(cell.iso) ?? [];
              const isToday = cell.iso === todayISO;
              return (
                <div
                  key={cell.iso}
                  className={`min-h-[96px] sm:min-h-[112px] p-1.5 sm:p-2 flex flex-col justify-between transition-colors ${
                    cell.inMonth ? 'bg-[var(--bg-surface)]' : 'bg-[var(--bg-surface-soft)]/55 opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`text-xs font-semibold tabular-nums w-6 h-6 rounded-full flex items-center justify-center ${
                        isToday
                          ? 'bg-[var(--accent-bright)] text-white'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {cell.day}
                    </span>
                    <button
                      type="button"
                      onClick={() => openNewEvent(cell.iso)}
                      aria-label={`Add event on ${cell.iso}`}
                      className="opacity-40 hover:opacity-100 p-0.5 rounded text-[var(--accent-primary)] transition-opacity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="mt-1 space-y-1">
                    {dayEvents.slice(0, 3).map((ev) => {
                      const shade = CATEGORY_SHADES[ev.category];
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          onClick={() => openEventDetails(ev)}
                          className="w-full text-left px-1.5 py-0.5 rounded-md text-[11px] font-medium truncate block hover:opacity-90 transition-opacity"
                          style={{ backgroundColor: shade.bg, color: shade.text }}
                        >
                          {ev.title}
                        </button>
                      );
                    })}
                    {dayEvents.length > 3 && (
                      <span className="block text-[10px] text-[var(--text-muted)] px-1">
                        +{dayEvents.length - 3} more
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* WEEK VIEW */}
      {view === 'Week' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map(({ iso, label }) => {
            const list = eventsByDate.get(iso) ?? [];
            const isToday = iso === todayISO;
            return (
              <div
                key={iso}
                className={`planner-card rounded-2xl p-3.5 min-h-[220px] flex flex-col justify-between ${
                  isToday ? 'ring-2 ring-[var(--accent-bright)]' : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--border-subtle)]">
                    <div>
                      <p className="text-xs text-[var(--text-muted)]">{label}</p>
                      <p className="font-editorial text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                        {iso.slice(-2)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openNewEvent(iso)}
                      aria-label={`Add event on ${iso}`}
                      className="p-1.5 rounded-lg hover:bg-[var(--bg-muted)] text-[var(--accent-primary)]"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>

                  {list.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] py-3">Open day</p>
                  ) : (
                    <div className="space-y-2">
                      {list.map((ev) => {
                        const shade = CATEGORY_SHADES[ev.category];
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => openEventDetails(ev)}
                            className="w-full text-left p-2 rounded-xl text-xs font-medium"
                            style={{ backgroundColor: shade.bg, color: shade.text }}
                          >
                            <p className="truncate font-semibold">{ev.title}</p>
                            {ev.startTime && (
                              <p className="text-[10px] opacity-85 mt-0.5 tabular-nums">
                                {ev.startTime}
                              </p>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* DAY VIEW */}
      {view === 'Day' && (
        <div className="planner-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
              Schedule for {formatDisplayDate(anchorISO, data.profile.dateFormat)}
            </h4>
            <button
              type="button"
              onClick={() => openNewEvent(anchorISO)}
              className="text-xs font-semibold text-[var(--accent-primary)] hover:underline"
            >
              + Add Event Today
            </button>
          </div>
          {(eventsByDate.get(anchorISO) ?? []).length === 0 ? (
            <p className="text-sm text-[var(--text-muted)] py-8 text-center">
              No events scheduled on this day yet.
            </p>
          ) : (
            <ul className="space-y-3">
              {(eventsByDate.get(anchorISO) ?? []).map((ev) => {
                const shade = CATEGORY_SHADES[ev.category];
                return (
                  <li key={ev.id}>
                    <button
                      type="button"
                      onClick={() => openEventDetails(ev)}
                      className="w-full text-left p-4 rounded-xl flex items-start justify-between gap-4 transition-opacity hover:opacity-95"
                      style={{ backgroundColor: shade.bg, color: shade.text }}
                    >
                      <div>
                        <p className="font-semibold text-sm">{ev.title}</p>
                        {ev.description && (
                          <p className="text-xs opacity-90 mt-1">{ev.description}</p>
                        )}
                      </div>
                      <span className="text-xs font-medium tabular-nums shrink-0">
                        {ev.category}
                        {ev.startTime ? ` · ${ev.startTime}` : ''}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {/* YEAR VIEW */}
      {view === 'Year' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {MONTH_NAMES.map((mName, mIdx) => {
            const year = anchorDate.getFullYear();
            const prefix = `${year}-${String(mIdx + 1).padStart(2, '0')}`;
            const monthEvents = data.calendarEvents.filter((e) => e.date.startsWith(prefix));
            const daysInMonth = new Date(year, mIdx + 1, 0).getDate();
            return (
              <button
                key={mName}
                type="button"
                onClick={() => {
                  setAnchorDate(new Date(year, mIdx, 1));
                  setView('Month');
                }}
                className="planner-card planner-card-interactive rounded-2xl p-4 text-left"
              >
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-editorial text-lg font-semibold text-[var(--text-primary)]">
                    {mName}
                  </h4>
                  <span className="text-xs text-[var(--accent-primary)] font-medium tabular-nums">
                    {monthEvents.length} {monthEvents.length === 1 ? 'event' : 'events'}
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-1 text-[10px] text-center tabular-nums">
                  {Array.from({ length: daysInMonth }, (_, i) => {
                    const dayNum = i + 1;
                    const iso = `${prefix}-${String(dayNum).padStart(2, '0')}`;
                    const hasEv = eventsByDate.has(iso);
                    return (
                      <span
                        key={iso}
                        className={`py-0.5 rounded ${
                          hasEv
                            ? 'bg-[var(--accent-bright)] text-white font-semibold'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {dayNum}
                      </span>
                    );
                  })}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Event Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEvent ? 'Event Details' : 'Add Calendar Event'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="ev-title" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Event title
            </label>
            <input
              id="ev-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Final exam, dentist appointment, best friend's birthday"
              className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
            {error && (
              <p className="mt-1 text-xs text-[#C1125B]" role="alert">
                {error}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ev-date" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Date
              </label>
              <input
                id="ev-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="planner-input w-full px-3 py-2.5 rounded-xl text-sm"
              />
            </div>
            <div>
              <label htmlFor="ev-cat" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Category
              </label>
              <select
                id="ev-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as CalendarEventCategory)}
                className="planner-input w-full px-3 py-2.5 rounded-xl text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ev-start" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Start time (optional)
              </label>
              <input
                id="ev-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="planner-input w-full px-3 py-2 rounded-xl text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="ev-end" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                End time (optional)
              </label>
              <input
                id="ev-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="planner-input w-full px-3 py-2 rounded-xl text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ev-desc" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Details / notes
            </label>
            <textarea
              id="ev-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Location, prep checklist, or reminder notes..."
              className="planner-input w-full px-3.5 py-2 rounded-xl text-sm"
            />
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
            {editingEvent ? (
              <button
                type="button"
                onClick={handleDelete}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#C1125B] hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Event
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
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
                {editingEvent ? 'Save Changes' : 'Save Event'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
