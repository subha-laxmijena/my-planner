import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  Bell,
  Cloud,
  CloudAlert,
  Loader2,
  Menu,
  Palette,
  Search,
  Settings,
  Calendar as CalendarIcon,
  CheckCircle2,
  ClipboardList,
} from 'lucide-react';
import { usePlanner } from '../../context/PlannerContext';
import {
  formatDisplayDate,
  formatFullTodayHeader,
  getTimeBasedGreeting,
  getTodayISO,
} from '../../utils/plannerMath';
import type { ThemeId } from '../../types/planner';
import { PWAInstallButton } from '../ui/PWAInstallButton';
import { SafeImage } from '../ui/SafeImage';

interface TopHeaderProps {
  onOpenMobileMenu: () => void;
  onOpenSearch: () => void;
}

const THEMES: { id: ThemeId; label: string; swatch: string }[] = [
  { id: 'default-pink', label: 'Default Pink', swatch: '#D52B88' },
  { id: 'dark-burgundy', label: 'Dark Burgundy', swatch: '#4B1038' },
  { id: 'soft-blush', label: 'Soft Blush', swatch: '#F28CCB' },
];

export const TopHeader: React.FC<TopHeaderProps> = ({
  onOpenMobileMenu,
  onOpenSearch,
}) => {
  const { data, setTheme, setActivePage, getDailyPlan, saveStatus, retrySave } = usePlanner();
  const [notifOpen, setNotifOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const themeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (themeRef.current && !themeRef.current.contains(e.target as Node)) {
        setThemeOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const now = new Date();
  const greeting = getTimeBasedGreeting(now.getHours());
  const dateLabel = formatFullTodayHeader(now);
  const mobileDateLabel = now.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const todayISO = getTodayISO(now);

  // Real notifications derived strictly from actual user data
  const reminders = useMemo(() => {
    const items: { id: string; text: string; meta: string; page: 'daily-planner' | 'habits' | 'calendar' }[] = [];

    if (data.profile.notifications.dailyPriorities) {
      const todayPlan = getDailyPlan(todayISO);
      const pendingPriorities = todayPlan.priorities.filter((p) => !p.completed);
      if (pendingPriorities.length > 0) {
        items.push({
          id: 'rem-priorities',
          text: `${pendingPriorities.length} ${
            pendingPriorities.length === 1 ? 'priority' : 'priorities'
          } remaining today`,
          meta: 'Daily Planner',
          page: 'daily-planner',
        });
      }
    }

    if (data.profile.notifications.habitReminders) {
      const pendingHabits = data.habits.filter((h) => !h.completedDates.includes(todayISO));
      if (pendingHabits.length > 0) {
        items.push({
          id: 'rem-habits',
          text: `${pendingHabits.length} ${
            pendingHabits.length === 1 ? 'habit' : 'habits'
          } waiting for today's check-in`,
          meta: 'Habit Tracker',
          page: 'habits',
        });
      }
    }

    if (data.profile.notifications.upcomingEvents) {
      const upcoming = data.calendarEvents
        .filter((ev) => ev.date >= todayISO)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 3);
      for (const ev of upcoming) {
        items.push({
          id: `rem-ev-${ev.id}`,
          text: ev.title,
          meta: `${ev.category} · ${formatDisplayDate(ev.date, data.profile.dateFormat)}`,
          page: 'calendar',
        });
      }
    }

    return items;
  }, [data, getDailyPlan, todayISO]);

  const initials = (data.profile.name || 'S')
    .trim()
    .split(/\s+/)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('');

  return (
    <header className="sticky top-0 z-20 backdrop-blur-md border-b border-[var(--border-subtle)] bg-[var(--bg-surface-elevated)]">
      <div className="max-w-[1380px] mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Mobile menu button + Personal Greeting & Current Date */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="md:hidden p-2 rounded-xl text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition-colors shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="min-w-0">
            <h1 className="font-editorial text-[15px] sm:text-xl font-semibold text-[var(--text-primary)] truncate leading-tight">
              {greeting}, {data.profile.name || 'Subha'}
            </h1>
            <p className="text-[11px] sm:text-xs text-[var(--text-muted)] truncate">
              <span className="sm:hidden">{mobileDateLabel}</span>
              <span className="hidden sm:inline">{dateLabel}</span>
            </p>
          </div>
        </div>

        {/* Right: Cloud Save Indicator, Install App, Search, Notifications, Theme/Settings, Avatar */}
        <div className="flex items-center gap-0.5 sm:gap-2 shrink-0">
          {saveStatus === 'saving' && (
            <span
              role="status"
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-[var(--text-muted)] whitespace-nowrap"
            >
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--accent-primary)]" />
              Saving&hellip;
            </span>
          )}
          {saveStatus === 'saved' && (
            <span
              role="status"
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs text-[var(--text-muted)] whitespace-nowrap"
            >
              <Cloud className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Saved
            </span>
          )}
          {(saveStatus === 'error' || saveStatus === 'offline') && (
            <button
              type="button"
              onClick={() => retrySave()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-[#C1125B] bg-[#C1125B]/10 hover:bg-[#C1125B]/15 whitespace-nowrap"
            >
              <CloudAlert className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">
                {saveStatus === 'offline' ? 'Offline · Retry' : 'Unable to save · Retry'}
              </span>
            </button>
          )}

          <PWAInstallButton variant="header" />

          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search planner"
            title="Search planner"
            className="p-1.5 sm:p-2.5 rounded-xl text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-muted)] transition-colors"
          >
            <Search className="w-[18px] h-[18px]" />
          </button>

          {/* Notifications popover */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((o) => !o);
                setThemeOpen(false);
              }}
              aria-label="Open reminders and notifications"
              aria-expanded={notifOpen}
              className="relative p-2 sm:p-2.5 rounded-xl text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-muted)] transition-colors"
            >
              <Bell className="w-[18px] h-[18px]" />
              {reminders.length > 0 && (
                <span className="sr-only">{reminders.length} reminders</span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xl p-4 z-40">
                <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[var(--border-subtle)]">
                  <span className="font-editorial text-base font-semibold text-[var(--text-primary)]">
                    Reminders
                  </span>
                  <span className="text-xs text-[var(--text-muted)] tabular-nums">
                    {reminders.length} active
                  </span>
                </div>
                {reminders.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)] py-4 text-center">
                    All caught up — no pending reminders right now.
                  </p>
                ) : (
                  <ul className="space-y-2 max-h-64 overflow-y-auto">
                    {reminders.map((rem) => (
                      <li key={rem.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setActivePage(rem.page);
                            setNotifOpen(false);
                          }}
                          className="w-full text-left flex items-start gap-2.5 p-2 rounded-xl hover:bg-[var(--bg-muted)] transition-colors"
                        >
                          {rem.page === 'calendar' ? (
                            <CalendarIcon className="w-4 h-4 text-[var(--accent-primary)] mt-0.5 shrink-0" />
                          ) : rem.page === 'habits' ? (
                            <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)] mt-0.5 shrink-0" />
                          ) : (
                            <ClipboardList className="w-4 h-4 text-[var(--accent-primary)] mt-0.5 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                              {rem.text}
                            </p>
                            <p className="text-xs text-[var(--text-muted)]">{rem.meta}</p>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Theme quick switcher (desktop/tablet; mobile users access themes via avatar -> Settings) */}
          <div className="relative hidden sm:block" ref={themeRef}>
            <button
              type="button"
              onClick={() => {
                setThemeOpen((o) => !o);
                setNotifOpen(false);
              }}
              aria-label="Switch theme"
              aria-expanded={themeOpen}
              title="Switch theme"
              className="p-1.5 sm:p-2.5 rounded-xl text-[var(--text-secondary)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-muted)] transition-colors"
            >
              <Palette className="w-[18px] h-[18px]" />
            </button>

            {themeOpen && (
              <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-xl p-2 z-40">
                <div className="px-2.5 py-1.5 text-xs font-medium text-[var(--text-muted)]">
                  Planner Theme
                </div>
                {THEMES.map((t) => {
                  const active = data.profile.theme === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setTheme(t.id);
                        setThemeOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-sm transition-colors ${
                        active
                          ? 'bg-[var(--accent-tint)] text-[var(--accent-primary)] font-semibold'
                          : 'text-[var(--text-primary)] hover:bg-[var(--bg-muted)]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-white/60 shrink-0"
                          style={{ backgroundColor: t.swatch }}
                        />
                        {t.label}
                      </span>
                      {active && <span className="text-xs">Active</span>}
                    </button>
                  );
                })}
                <div className="mt-1 pt-1 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => {
                      setActivePage('settings');
                      setThemeOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-muted)] transition-colors"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    All Settings
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Profile / Avatar shortcut */}
          <button
            type="button"
            onClick={() => setActivePage('settings')}
            aria-label={`Open profile settings for ${data.profile.name || 'Subha'}`}
            className="ml-1 flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-xl hover:bg-[var(--bg-muted)] transition-colors"
          >
            {data.profile.avatarUrl ? (
              <SafeImage
                src={data.profile.avatarUrl}
                alt={data.profile.name}
                className="w-8 h-8 rounded-full object-cover border border-[var(--border-strong)]"
              />
            ) : (
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold text-white shrink-0"
                style={{
                  background: 'linear-gradient(135deg, #67143F 0%, #D52B88 100%)',
                }}
              >
                {initials}
              </div>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
