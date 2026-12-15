import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Pencil,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import {
  buildMonthCalendarCells,
  formatDisplayDate,
  formatMonthYearHeading,
  getTodayISO,
  shiftMonthKey,
} from '../../utils/plannerMath';
import { generateId } from '../../utils/storage';
import type {
  CalendarEvent,
  CalendarEventCategory,
  GoalItem,
  MonthlyMilestoneItem,
} from '../../types/planner';

const EVENT_TYPES: CalendarEventCategory[] = [
  'Personal',
  'Academic',
  'Exam',
  'Deadline',
  'Appointment',
  'Birthday',
  'Reminder',
];

const TYPE_ACCENT_DOT: Record<CalendarEventCategory, string> = {
  Personal: '#F28CCB',
  Academic: '#C8A4D9',
  Exam: '#EA4DAB',
  Deadline: '#FF7AB8',
  Appointment: '#E9B7F5',
  Birthday: '#FF9CE0',
  Reminder: '#F7C2E4',
};

interface MonthlyCalendarPanelProps {
  selectedMonth: string; // YYYY-MM
  onChangeMonth: (nextMonth: string) => void;
  milestones: MonthlyMilestoneItem[];
  goalsInMonth: GoalItem[];
}

function getDefaultDateForMonth(monthKey: string, todayISO: string): string {
  if (todayISO.startsWith(monthKey)) return todayISO;
  return `${monthKey}-01`;
}

function formatSelectedDateHeading(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export const MonthlyCalendarPanel: React.FC<MonthlyCalendarPanelProps> = ({
  selectedMonth,
  onChangeMonth,
  milestones,
  goalsInMonth,
}) => {
  const { data, updateData, setActivePage, celebrate } = usePlanner();
  const todayISO = getTodayISO();

  const [selectedDate, setSelectedDate] = useState<string>(() =>
    getDefaultDateForMonth(selectedMonth, todayISO)
  );

  // Inline "Add event" form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState<string>(() =>
    getDefaultDateForMonth(selectedMonth, todayISO)
  );
  const [time, setTime] = useState('');
  const [eventType, setEventType] = useState<CalendarEventCategory>('Personal');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [formSavedNote, setFormSavedNote] = useState('');

  // Keep selectedDate synchronized when user switches months from the ribbon or arrows
  useEffect(() => {
    if (!selectedDate.startsWith(selectedMonth)) {
      const nextDate = getDefaultDateForMonth(selectedMonth, todayISO);
      setSelectedDate(nextDate);
      if (!editingId) {
        setDate(nextDate);
      }
    }
  }, [selectedMonth, selectedDate, todayISO, editingId]);

  const calendarGrid = useMemo(
    () => buildMonthCalendarCells(selectedMonth, data.profile.weekStartsOn),
    [selectedMonth, data.profile.weekStartsOn]
  );

  // Group events, milestones, and goals due by ISO date for the active month
  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of data.calendarEvents) {
      if (!ev.date.startsWith(selectedMonth)) continue;
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.startTime ?? '').localeCompare(b.startTime ?? ''));
    }
    return map;
  }, [data.calendarEvents, selectedMonth]);

  const milestonesByDate = useMemo(() => {
    const map = new Map<string, MonthlyMilestoneItem[]>();
    for (const ms of milestones) {
      if (!ms.date.startsWith(selectedMonth)) continue;
      const list = map.get(ms.date) ?? [];
      list.push(ms);
      map.set(ms.date, list);
    }
    return map;
  }, [milestones, selectedMonth]);

  const goalsByDate = useMemo(() => {
    const map = new Map<string, GoalItem[]>();
    for (const g of goalsInMonth) {
      if (!g.targetDate.startsWith(selectedMonth)) continue;
      const list = map.get(g.targetDate) ?? [];
      list.push(g);
      map.set(g.targetDate, list);
    }
    return map;
  }, [goalsInMonth, selectedMonth]);

  const totalMonthEvents = useMemo(
    () => data.calendarEvents.filter((ev) => ev.date.startsWith(selectedMonth)).length,
    [data.calendarEvents, selectedMonth]
  );

  const selectedDayEvents = eventsByDate.get(selectedDate) ?? [];
  const selectedDayMilestones = milestonesByDate.get(selectedDate) ?? [];
  const selectedDayGoals = goalsByDate.get(selectedDate) ?? [];

  const handleSelectDay = (iso: string) => {
    setSelectedDate(iso);
    if (!editingId) {
      setDate(iso);
    }
    setFormSavedNote('');
  };

  const handleJumpToday = () => {
    const todayMonth = todayISO.slice(0, 7);
    onChangeMonth(todayMonth);
    setSelectedDate(todayISO);
    if (!editingId) {
      setDate(todayISO);
    }
  };

  const resetForm = (targetDate: string) => {
    setEditingId(null);
    setTitle('');
    setDate(targetDate);
    setTime('');
    setEventType('Personal');
    setNotes('');
    setFormError('');
  };

  const handleStartEdit = (ev: CalendarEvent) => {
    setEditingId(ev.id);
    setTitle(ev.title);
    setDate(ev.date);
    setTime(ev.startTime ?? '');
    setEventType(ev.category);
    setNotes(ev.description ?? '');
    setFormError('');
    setFormSavedNote('');
  };

  const handleDeleteEvent = (id: string) => {
    updateData((prev) => ({
      ...prev,
      calendarEvents: prev.calendarEvents.filter((ev) => ev.id !== id),
    }));
    if (editingId === id) {
      resetForm(selectedDate);
    }
  };

  const handleSubmitEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setFormError('Please enter an event title.');
      return;
    }

    const targetDate = date || selectedDate;
    const payload: CalendarEvent = {
      id: editingId ?? generateId('ev'),
      title: trimmed,
      date: targetDate,
      startTime: time || undefined,
      category: eventType,
      description: notes.trim(),
    };

    updateData((prev) => ({
      ...prev,
      calendarEvents: editingId
        ? prev.calendarEvents.map((ev) => (ev.id === editingId ? payload : ev))
        : [...prev.calendarEvents, payload],
    }));

    const targetMonth = targetDate.slice(0, 7);
    if (targetMonth && targetMonth !== selectedMonth) {
      onChangeMonth(targetMonth);
    }
    setSelectedDate(targetDate);

    if (editingId) {
      setFormSavedNote(`Updated "${trimmed}"`);
    } else {
      setFormSavedNote(`Added to ${formatDisplayDate(targetDate, data.profile.dateFormat)}`);
      celebrate('Event added to your monthly calendar!');
    }
    resetForm(targetDate);
  };

  return (
    <div className="space-y-5">
      {/* Interactive Burgundy Tile Calendar Board */}
      <section
        aria-label="Interactive monthly calendar"
        className="rounded-[28px] p-5 sm:p-7 text-white border border-[#F28CCB]/25"
        style={{
          background: 'linear-gradient(155deg, #621542 0%, #71194A 52%, #5A113C 100%)',
          boxShadow: '0 18px 42px -18px rgba(75, 16, 56, 0.55)',
        }}
      >
        {/* Top bar: < Month Year > + Today shortcut */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonthKey(selectedMonth, -1))}
              aria-label="Previous calendar month"
              className="w-10 h-10 rounded-xl bg-white/12 hover:bg-white/22 border border-white/10 text-[#FFF0F7] flex items-center justify-center transition-colors shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-white tracking-tight min-w-[165px] text-center tabular-nums">
              {formatMonthYearHeading(selectedMonth)}
            </h3>

            <button
              type="button"
              onClick={() => onChangeMonth(shiftMonthKey(selectedMonth, 1))}
              aria-label="Next calendar month"
              className="w-10 h-10 rounded-xl bg-white/12 hover:bg-white/22 border border-white/10 text-[#FFF0F7] flex items-center justify-center transition-colors shrink-0"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#F5C5E2]">
            <span className="tabular-nums">
              {totalMonthEvents} {totalMonthEvents === 1 ? 'event' : 'events'} scheduled
            </span>
            <span aria-hidden="true" className="opacity-40">
              &middot;
            </span>
            <button
              type="button"
              onClick={handleJumpToday}
              className="px-3 py-1.5 rounded-xl bg-white/12 hover:bg-white/22 text-[#FFF0F7] font-medium transition-colors whitespace-nowrap"
            >
              Today
            </button>
          </div>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5 mb-2.5">
          {calendarGrid.weekdays.map((dayLabel) => (
            <div
              key={dayLabel}
              className="text-center text-xs font-medium text-[#F4B8DC] py-1 tracking-wide"
            >
              {dayLabel}
            </div>
          ))}
        </div>

        {/* Rounded Day Tiles */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
          {Array.from({ length: calendarGrid.leadingBlanks }).map((_, idx) => (
            <div key={`blank-${idx}`} aria-hidden="true" />
          ))}

          {calendarGrid.days.map((cell) => {
            const isSelected = cell.iso === selectedDate;
            const isToday = cell.iso === todayISO;
            const dayEvents = eventsByDate.get(cell.iso) ?? [];
            const dayMilestones = milestonesByDate.get(cell.iso) ?? [];
            const dayGoals = goalsByDate.get(cell.iso) ?? [];
            const totalItems = dayEvents.length + dayMilestones.length + dayGoals.length;

            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => handleSelectDay(cell.iso)}
                aria-pressed={isSelected}
                aria-label={`${formatSelectedDateHeading(cell.iso)}${
                  totalItems > 0 ? `, ${totalItems} planned items` : ''
                }`}
                className={`group min-h-[64px] sm:min-h-[88px] rounded-2xl p-2 sm:p-2.5 text-left flex flex-col justify-between transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#F28CCB] ${
                  isSelected
                    ? 'bg-[#FDE7F3] text-[#4B1038] border-2 border-[#EA4DAB] shadow-[0_0_0_3px_rgba(234,77,171,0.22)]'
                    : isToday
                      ? 'bg-[#4B0E35] text-[#FFF0F7] border border-[#EA4DAB]/80 hover:bg-[#59133F]'
                      : 'bg-[#480E32]/90 text-[#FFF0F7] border border-[#F28CCB]/12 hover:bg-[#56123D] hover:border-[#F28CCB]/35'
                }`}
              >
                <div className="flex items-center justify-between gap-1 w-full">
                  <span
                    className={`text-xs sm:text-sm tabular-nums leading-none ${
                      isSelected
                        ? 'font-bold text-[#4B1038]'
                        : isToday
                          ? 'font-bold text-[#F79DD2]'
                          : 'font-medium text-[#FFF0F7]'
                    }`}
                  >
                    {cell.day}
                  </span>
                  {isToday && (
                    <span
                      className={`hidden sm:inline text-[10px] font-medium leading-none ${
                        isSelected ? 'text-[#A51D65]' : 'text-[#F28CCB]'
                      }`}
                    >
                      Today
                    </span>
                  )}
                </div>

                {/* Desktop event previews inside the day tile */}
                {totalItems > 0 && (
                  <div className="mt-1.5 w-full space-y-1">
                    {/* Mobile compact indicators */}
                    <div className="flex sm:hidden items-center gap-1 flex-wrap">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <span
                          key={ev.id}
                          className="w-1.5 h-1.5 rounded-full"
                          style={{
                            backgroundColor: isSelected
                              ? '#A51D65'
                              : TYPE_ACCENT_DOT[ev.category],
                          }}
                        />
                      ))}
                      {(dayMilestones.length > 0 || dayGoals.length > 0) && (
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: isSelected ? '#D52B88' : '#FCE3F1' }}
                        />
                      )}
                    </div>

                    {/* Desktop event lines */}
                    <div className="hidden sm:block space-y-1">
                      {dayEvents.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className={`text-[11px] leading-tight truncate rounded-md px-1.5 py-0.5 font-medium ${
                            isSelected
                              ? 'bg-[#D52B88]/14 text-[#4B1038]'
                              : 'bg-white/10 text-[#FCE3F1]'
                          }`}
                        >
                          {ev.startTime ? `${ev.startTime} ` : ''}
                          {ev.title}
                        </div>
                      ))}
                      {dayEvents.length === 0 && dayMilestones.slice(0, 1).map((ms) => (
                        <div
                          key={ms.id}
                          className={`text-[11px] leading-tight truncate rounded-md px-1.5 py-0.5 font-medium ${
                            isSelected
                              ? 'bg-[#A51D65]/14 text-[#4B1038]'
                              : 'bg-[#EA4DAB]/22 text-[#FFE5F4]'
                          }`}
                        >
                          {ms.title}
                        </div>
                      ))}
                      {dayEvents.length === 0 &&
                        dayMilestones.length === 0 &&
                        dayGoals.slice(0, 1).map((g) => (
                          <div
                            key={g.id}
                            className={`text-[11px] leading-tight truncate rounded-md px-1.5 py-0.5 font-medium ${
                              isSelected
                                ? 'bg-[#A51D65]/14 text-[#4B1038]'
                                : 'bg-white/10 text-[#FCE3F1]'
                            }`}
                          >
                            {g.title}
                          </div>
                        ))}
                      {totalItems > 2 && (
                        <p
                          className={`text-[10px] px-1 tabular-nums ${
                            isSelected ? 'text-[#8C2B62]' : 'text-[#F28CCB]'
                          }`}
                        >
                          +{totalItems - 2} more
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom Row: Inline "Add event" Card + Selected Day Schedule */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Add Event Card (styled directly after the burgundy reference card) */}
        <section
          aria-label={editingId ? 'Edit calendar event' : 'Add calendar event'}
          className="lg:col-span-6 rounded-[28px] p-6 sm:p-7 text-white border border-[#F28CCB]/25 flex flex-col justify-between"
          style={{
            background: 'linear-gradient(155deg, #621542 0%, #6F1849 100%)',
            boxShadow: '0 14px 36px -16px rgba(75, 16, 56, 0.5)',
          }}
        >
          <form onSubmit={handleSubmitEvent} className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-editorial text-2xl font-semibold text-white">
                {editingId ? 'Edit event' : 'Add event'}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={() => resetForm(selectedDate)}
                  className="text-xs font-medium text-[#F4B8DC] hover:text-white underline"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="monthly-cal-title"
                  className="block text-xs font-medium text-[#F4B8DC] mb-1.5"
                >
                  Title
                </label>
                <input
                  id="monthly-cal-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (formError) setFormError('');
                    if (formSavedNote) setFormSavedNote('');
                  }}
                  placeholder="Event title..."
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#460D31] border border-[#F28CCB]/22 text-white placeholder:text-[#F4B8DC]/45 focus:outline-none focus:border-[#EA4DAB]"
                />
              </div>

              <div>
                <label
                  htmlFor="monthly-cal-date"
                  className="block text-xs font-medium text-[#F4B8DC] mb-1.5"
                >
                  Date
                </label>
                <input
                  id="monthly-cal-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm tabular-nums bg-[#460D31] border border-[#F28CCB]/22 text-white focus:outline-none focus:border-[#EA4DAB] [color-scheme:dark]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="monthly-cal-time"
                  className="block text-xs font-medium text-[#F4B8DC] mb-1.5"
                >
                  Time
                </label>
                <input
                  id="monthly-cal-time"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm tabular-nums bg-[#460D31] border border-[#F28CCB]/22 text-white focus:outline-none focus:border-[#EA4DAB] [color-scheme:dark]"
                />
              </div>

              <div>
                <label
                  htmlFor="monthly-cal-type"
                  className="block text-xs font-medium text-[#F4B8DC] mb-1.5"
                >
                  Type
                </label>
                <select
                  id="monthly-cal-type"
                  value={eventType}
                  onChange={(e) => setEventType(e.target.value as CalendarEventCategory)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#460D31] border border-[#F28CCB]/22 text-white focus:outline-none focus:border-[#EA4DAB]"
                >
                  {EVENT_TYPES.map((typeOption) => (
                    <option
                      key={typeOption}
                      value={typeOption}
                      className="bg-[#3B0E2C] text-white"
                    >
                      {typeOption}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="monthly-cal-notes"
                className="block text-xs font-medium text-[#F4B8DC] mb-1.5"
              >
                Notes (optional)
              </label>
              <input
                id="monthly-cal-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Location, prep note, or reminder..."
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#460D31] border border-[#F28CCB]/22 text-white placeholder:text-[#F4B8DC]/45 focus:outline-none focus:border-[#EA4DAB]"
              />
            </div>

            {formError && (
              <p className="text-xs text-[#FF9EC9]" role="alert">
                {formError}
              </p>
            )}
            {formSavedNote && (
              <p className="text-xs text-[#FCE3F1]" role="status">
                {formSavedNote}
              </p>
            )}

            <div className="pt-1 flex items-center justify-between gap-3">
              <span className="text-xs text-[#F4B8DC]/80">
                Synced with Calendar &amp; Cloud
              </span>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
                style={{
                  background: 'linear-gradient(135deg, #D52B88 0%, #EA4DAB 100%)',
                }}
              >
                <Plus className="w-4 h-4" />
                {editingId ? 'Save Changes' : 'Add Event'}
              </button>
            </div>
          </form>
        </section>

        {/* Selected Day Agenda Card */}
        <section
          aria-label="Selected day schedule"
          className="lg:col-span-6 planner-card rounded-[28px] p-6 sm:p-7 flex flex-col justify-between gap-4"
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
              <div>
                <p className="text-xs text-[var(--accent-primary)] font-medium">
                  Selected Date
                </p>
                <h3 className="font-editorial text-xl sm:text-2xl font-semibold text-[var(--text-primary)] mt-0.5">
                  {formatSelectedDateHeading(selectedDate)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('calendar')}
                className="text-xs font-medium text-[var(--accent-primary)] hover:underline whitespace-nowrap"
              >
                Full Calendar
              </button>
            </div>

            {selectedDayEvents.length === 0 &&
            selectedDayMilestones.length === 0 &&
            selectedDayGoals.length === 0 ? (
              <div className="py-8 text-center border border-dashed border-[var(--border-subtle)] rounded-2xl px-4">
                <CalendarIcon className="w-5 h-5 text-[var(--accent-primary)] mx-auto mb-2 opacity-75" />
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  Open day on your calendar
                </p>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Use the Add event form to schedule appointments, exams, deadlines, or personal plans for this date.
                </p>
              </div>
            ) : (
              <div className="space-y-3 max-h-[290px] overflow-y-auto pr-1">
                {selectedDayEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start justify-between gap-3 p-3.5 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {ev.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                        <span>{ev.category}</span>
                        {ev.startTime && (
                          <>
                            <span aria-hidden="true">&middot;</span>
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <Clock className="w-3 h-3" />
                              {ev.startTime}
                            </span>
                          </>
                        )}
                      </div>
                      {ev.description && (
                        <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                          {ev.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(ev)}
                        aria-label={`Edit event ${ev.title}`}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-muted)] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteEvent(ev.id)}
                        aria-label={`Delete event ${ev.title}`}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[#C1125B] hover:bg-[var(--bg-muted)] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {selectedDayMilestones.map((ms) => (
                  <div
                    key={ms.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--accent-tint)]/45 border border-[var(--border-subtle)]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Flag className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {ms.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Monthly milestone &middot; {ms.tag}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}

                {selectedDayGoals.map((g) => (
                  <div
                    key={g.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Target className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {g.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                          Goal target date &middot; {g.progress}% complete
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
            <span className="tabular-nums">
              {selectedDayEvents.length} {selectedDayEvents.length === 1 ? 'event' : 'events'}
              {selectedDayMilestones.length > 0
                ? ` · ${selectedDayMilestones.length} ${
                    selectedDayMilestones.length === 1 ? 'milestone' : 'milestones'
                  }`
                : ''}
            </span>
            <button
              type="button"
              onClick={() => setActivePage('daily-planner')}
              className="font-medium text-[var(--accent-primary)] hover:underline whitespace-nowrap"
            >
              Open Daily Planner
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
