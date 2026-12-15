import React, { useState } from 'react';
import {
  Check,
  Download,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { usePlanner } from '../context/PlannerContext';
import { Modal } from '../components/ui/Modal';
import { PWAInstallButton } from '../components/ui/PWAInstallButton';
import { SafeImage } from '../components/ui/SafeImage';
import { AccountSettingsSection } from '../components/settings/AccountSettingsSection';
import { readAndCompressImage } from '../utils/storage';
import type { CurrencyCode, DateFormatOption, ThemeId } from '../types/planner';

const THEME_CARDS: {
  id: ThemeId;
  name: string;
  desc: string;
  bg: string;
  sidebar: string;
  accent: string;
}[] = [
  {
    id: 'default-pink',
    name: 'Default Pink',
    desc: 'Deep burgundy sidebar, soft blush canvas, rich magenta pink accents.',
    bg: '#FFF0F7',
    sidebar: '#4B1038',
    accent: '#D52B88',
  },
  {
    id: 'dark-burgundy',
    name: 'Dark Burgundy',
    desc: 'Velvet dark wine evening sanctuary with luminous blush typography.',
    bg: '#27081D',
    sidebar: '#4B1038',
    accent: '#EA4DAB',
  },
  {
    id: 'soft-blush',
    name: 'Soft Blush',
    desc: 'Airy rose-ivory pages with pale blush sidebar and deep wine ink.',
    bg: '#FFF9FC',
    sidebar: '#FCE3F1',
    accent: '#A51D65',
  },
];

export const SettingsPage: React.FC = () => {
  const {
    data,
    updateData,
    setTheme,
    exportBackup,
    importBackup,
    loadInspiration,
    resetAllData,
    celebrate,
  } = usePlanner();

  const [importStatus, setImportStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const profile = data.profile;

  const updateProfile = (patch: Partial<typeof profile>) => {
    updateData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...patch,
      },
    }));
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await readAndCompressImage(file, 360, 0.85);
      updateProfile({ avatarUrl: compressed });
    } catch {
      // ignore
    }
  };

  const handleExport = () => {
    const json = exportBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-dream-planner-${profile.plannerYear}-backup.json`;
    a.click();
    URL.revokeObjectURL(url);
    celebrate('Planner backup downloaded safely.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = importBackup(text);
      if (res.ok) {
        setImportStatus({ ok: true, msg: 'Backup restored successfully.' });
      } else {
        setImportStatus({ ok: false, msg: res.error ?? 'Import failed.' });
      }
    } catch {
      setImportStatus({ ok: false, msg: 'Could not read backup file.' });
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="font-editorial text-3xl font-semibold text-[var(--text-primary)]">
          Settings &amp; Personalisation
        </h2>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Tailor your profile, planner preferences, theme palette, and private backups
        </p>
      </div>

      {/* PROFILE */}
      <section className="planner-card rounded-2xl p-6 space-y-5">
        <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
          Personal Profile
        </h3>

        <div className="flex flex-wrap items-center gap-4">
          {profile.avatarUrl ? (
            <SafeImage
              src={profile.avatarUrl}
              alt={profile.name}
              className="w-16 h-16 rounded-full object-cover border-2 border-[var(--accent-soft)]"
            />
          ) : (
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center font-editorial text-2xl font-semibold text-white"
              style={{ background: 'linear-gradient(135deg, #67143F, #D52B88)' }}
            >
              {(profile.name[0] || 'S').toUpperCase()}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border border-[var(--border-strong)] hover:bg-[var(--bg-muted)]">
              <Upload className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              Change Photo
              <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
            </label>
            {profile.avatarUrl && (
              <button
                type="button"
                onClick={() => updateProfile({ avatarUrl: '' })}
                className="px-3 py-2 rounded-xl text-xs text-[var(--text-muted)] hover:text-[#C1125B]"
              >
                Remove
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-name" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Display name
            </label>
            <input
              id="set-name"
              type="text"
              value={profile.name}
              onChange={(e) => updateProfile({ name: e.target.value })}
              className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm"
            />
          </div>
          <div>
            <label htmlFor="set-year" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Planner year
            </label>
            <input
              id="set-year"
              type="number"
              min={2025}
              max={2035}
              value={profile.plannerYear}
              onChange={(e) =>
                updateProfile({ plannerYear: Math.max(2025, Number(e.target.value) || 2027) })
              }
              className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm tabular-nums"
            />
          </div>
        </div>

        <div>
          <label htmlFor="set-bio" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
            Personal introduction / mantra
          </label>
          <input
            id="set-bio"
            type="text"
            value={profile.bio}
            onChange={(e) => updateProfile({ bio: e.target.value })}
            className="planner-input w-full px-3.5 py-2.5 rounded-xl text-sm"
          />
        </div>
      </section>

      {/* THEME PALETTE */}
      <section className="planner-card rounded-2xl p-6 space-y-4">
        <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
          Theme Preferences
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {THEME_CARDS.map((t) => {
            const active = profile.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className={`text-left p-4 rounded-2xl border transition-all ${
                  active
                    ? 'border-[var(--accent-bright)] bg-[var(--bg-surface-soft)] shadow-sm'
                    : 'border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div
                  className="h-14 rounded-xl overflow-hidden flex border border-black/10 mb-3"
                  style={{ backgroundColor: t.bg }}
                >
                  <div className="w-6 h-full" style={{ backgroundColor: t.sidebar }} />
                  <div className="flex-1 p-2 flex flex-col justify-between">
                    <span className="w-10 h-2 rounded-full" style={{ backgroundColor: t.accent }} />
                    <span className="w-16 h-1.5 rounded-full opacity-35" style={{ backgroundColor: t.accent }} />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm text-[var(--text-primary)]">{t.name}</span>
                  {active && <Check className="w-4 h-4 text-[var(--accent-bright)]" />}
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)] leading-relaxed">{t.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* PLANNER PREFERENCES */}
      <section className="planner-card rounded-2xl p-6 space-y-5">
        <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
          Planner &amp; Display Preferences
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label htmlFor="set-start" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Start of day
            </label>
            <input
              id="set-start"
              type="time"
              value={profile.dayStartTime}
              onChange={(e) => updateProfile({ dayStartTime: e.target.value })}
              className="planner-input w-full px-3 py-2 rounded-xl text-sm tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="set-week" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Week starts on
            </label>
            <select
              id="set-week"
              value={profile.weekStartsOn}
              onChange={(e) =>
                updateProfile({ weekStartsOn: e.target.value as 'Monday' | 'Sunday' })
              }
              className="planner-input w-full px-3 py-2 rounded-xl text-sm"
            >
              <option value="Monday">Monday</option>
              <option value="Sunday">Sunday</option>
            </select>
          </div>
          <div>
            <label htmlFor="set-curr" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Default currency
            </label>
            <select
              id="set-curr"
              value={profile.currency}
              onChange={(e) => updateProfile({ currency: e.target.value as CurrencyCode })}
              className="planner-input w-full px-3 py-2 rounded-xl text-sm"
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="GBP">GBP (£)</option>
            </select>
          </div>
          <div>
            <label htmlFor="set-datefmt" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
              Date format
            </label>
            <select
              id="set-datefmt"
              value={profile.dateFormat}
              onChange={(e) =>
                updateProfile({ dateFormat: e.target.value as DateFormatOption })
              }
              className="planner-input w-full px-3 py-2 rounded-xl text-sm"
            >
              <option value="DD MMM YYYY">14 Dec 2027</option>
              <option value="MMM DD, YYYY">Dec 14, 2027</option>
              <option value="YYYY-MM-DD">2027-12-14</option>
            </select>
          </div>
        </div>

        {/* Notifications toggles */}
        <div className="pt-4 border-t border-[var(--border-subtle)]">
          <h4 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
            In-App Reminder Preferences
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              [
                ['dailyPriorities', 'Daily priorities check-in'],
                ['habitReminders', 'Unchecked daily habits'],
                ['upcomingEvents', 'Upcoming calendar events'],
                ['eveningReflection', 'Evening reflection prompt'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[var(--bg-surface-soft)] border border-[var(--border-subtle)] cursor-pointer text-sm"
              >
                <span className="text-[var(--text-primary)]">{label}</span>
                <input
                  type="checkbox"
                  checked={profile.notifications[key]}
                  onChange={(e) =>
                    updateProfile({
                      notifications: {
                        ...profile.notifications,
                        [key]: e.target.checked,
                      },
                    })
                  }
                  className="w-4 h-4 accent-[#D52B88]"
                />
              </label>
            ))}
          </div>
        </div>
      </section>

      {/* ACCOUNT & CLOUD SYNC SECURITY */}
      <AccountSettingsSection />

      {/* INSTALL AS APP (PWA) */}
      <section className="planner-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            Install as an App
          </h3>
          <p className="text-xs text-[var(--text-muted)] max-w-xl leading-relaxed">
            Add My Dream Planner 2027 to your phone home screen or desktop so it opens full-screen like a native app and keeps working offline.
          </p>
        </div>
        <PWAInstallButton variant="card" />
      </section>

      {/* DATA BACKUP, INSPIRATION & RESET */}
      <section className="planner-card rounded-2xl p-6 space-y-4">
        <div>
          <h3 className="font-editorial text-xl font-semibold text-[var(--text-primary)]">
            Backup &amp; Data Privacy
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Your planner syncs privately to your cloud account across devices. Export an extra JSON snapshot anytime for your personal archive.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-white"
            style={{ background: 'linear-gradient(135deg, #A51D65, #D52B88)' }}
          >
            <Download className="w-4 h-4" />
            Export JSON Backup
          </button>

          <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-[var(--border-strong)] hover:bg-[var(--bg-muted)]">
            <Upload className="w-4 h-4 text-[var(--accent-primary)]" />
            Restore Backup
            <input
              type="file"
              accept="application/json"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>

          <button
            type="button"
            onClick={loadInspiration}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-[var(--accent-tint)] text-[var(--accent-primary)] hover:opacity-90"
          >
            <Sparkles className="w-4 h-4" />
            Add Starter Inspiration
          </button>

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-[#C1125B] border border-[#C1125B]/25 hover:bg-[#C1125B]/10 ml-auto"
          >
            <RefreshCw className="w-4 h-4" />
            Reset Planner
          </button>
        </div>

        {importStatus && (
          <p
            className={`text-xs font-medium ${
              importStatus.ok ? 'text-[var(--accent-primary)]' : 'text-[#C1125B]'
            }`}
            role="status"
          >
            {importStatus.msg}
          </p>
        )}
      </section>

      <Modal
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Reset All Planner Data?"
        subtitle="This clears all goals, habits, finances, journal entries, and boards on this device."
      >
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Consider exporting a JSON backup first if you would like to keep a copy of your entries.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setConfirmResetOpen(false)}
            className="px-4 py-2 rounded-xl text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-muted)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              resetAllData();
              setConfirmResetOpen(false);
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-sm font-medium text-white bg-[#C1125B]"
          >
            <Trash2 className="w-4 h-4" />
            Yes, Clear Everything
          </button>
        </div>
      </Modal>
    </div>
  );
};
