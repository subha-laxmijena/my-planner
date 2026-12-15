import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  DailyPlanRecord,
  MonthlyPlanRecord,
  NavPageId,
  PlannerData,
  ThemeId,
  WellnessDayLog,
} from '../types/planner';
import {
  createFreshPlannerData,
  createInspirationTemplates,
} from '../utils/storage';
import { getMonthWeeks, getTodayISO } from '../utils/plannerMath';
import { authFetch, getFreshIdToken } from '../lib/firebase';
import { useAuth } from './AuthContext';

export type CloudSaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'offline';

interface CelebrationEvent {
  id: number;
  message: string;
}

interface PlannerContextValue {
  data: PlannerData;
  activePage: NavPageId;
  setActivePage: (page: NavPageId) => void;
  updateData: (updater: (prev: PlannerData) => PlannerData) => void;
  setTheme: (theme: ThemeId) => void;
  getDailyPlan: (dateISO: string) => DailyPlanRecord;
  updateDailyPlan: (dateISO: string, updater: (plan: DailyPlanRecord) => DailyPlanRecord) => void;
  getMonthlyPlan: (monthKey: string) => MonthlyPlanRecord;
  updateMonthlyPlan: (
    monthKey: string,
    updater: (plan: MonthlyPlanRecord) => MonthlyPlanRecord
  ) => void;
  getWellnessLog: (dateISO: string) => WellnessDayLog;
  updateWellnessLog: (dateISO: string, updater: (log: WellnessDayLog) => WellnessDayLog) => void;
  celebrate: (message: string) => void;
  celebration: CelebrationEvent | null;
  dismissCelebration: () => void;
  loadInspiration: () => void;
  resetAllData: () => void;
  importBackup: (jsonText: string) => { ok: boolean; error?: string };
  exportBackup: () => string;
  cloudLoading: boolean;
  cloudLoadError: string | null;
  reloadFromCloud: () => Promise<void>;
  saveStatus: CloudSaveStatus;
  saveError: string | null;
  lastSavedAt: string | null;
  accountCreatedAt: string | null;
  retrySave: () => Promise<void>;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

export function createEmptyDailyPlan(date: string): DailyPlanRecord {
  return {
    date,
    intention: '',
    priorities: [],
    schedule: [],
    todos: [],
    reminders: [],
    notes: '',
    reflection: '',
  };
}

export function createEmptyMonthlyPlan(monthKey: string): MonthlyPlanRecord {
  const weeks = getMonthWeeks(monthKey);
  return {
    monthKey,
    theme: '',
    mantra: '',
    topPriorities: [],
    weeklyFocus: weeks.map((w) => ({
      weekNumber: w.weekNumber,
      focusTitle: '',
      notes: '',
      completed: false,
    })),
    keyDates: [],
    habitFocus: '',
    wins: '',
    lessons: '',
    monthRating: 0,
  };
}

export function createEmptyWellnessLog(date: string): WellnessDayLog {
  return {
    date,
    waterGlasses: 0,
    waterGoal: 8,
    bedtime: '23:00',
    wakeTime: '07:00',
    sleepGoalHours: 8,
    steps: 0,
  };
}

export const PlannerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, authReady, needsEmailVerification } = useAuth();

  const [data, setData] = useState<PlannerData>(() => createFreshPlannerData(''));
  const [activePage, setActivePage] = useState<NavPageId>('home');
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);

  // Cloud synchronisation state
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudLoadError, setCloudLoadError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<CloudSaveStatus>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [accountCreatedAt, setAccountCreatedAt] = useState<string | null>(null);

  const clientIdRef = useRef<string>(
    `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  );
  const hydratedUidRef = useRef<string | null>(null);
  const versionRef = useRef<number>(0);
  const dirtyRef = useRef<boolean>(false);
  const saveTimerRef = useRef<number | null>(null);
  const latestDataRef = useRef<PlannerData>(data);
  latestDataRef.current = data;

  const isAuthenticatedActive = Boolean(authReady && user && !needsEmailVerification);

  // Sync theme attribute on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', data.profile.theme);
  }, [data.profile.theme]);

  const celebrate = useCallback((message: string) => {
    const id = Date.now();
    setCelebration({ id, message });
    window.setTimeout(() => {
      setCelebration((curr) => (curr?.id === id ? null : curr));
    }, 3400);
  }, []);

  const dismissCelebration = useCallback(() => {
    setCelebration(null);
  }, []);

  // Load authenticated user's cloud data from PostgreSQL (never overwrites with empty defaults!)
  const loadFromCloud = useCallback(
    async (silent = false) => {
      if (!user || needsEmailVerification) return;
      if (!silent) {
        setCloudLoading(true);
        setCloudLoadError(null);
      }
      try {
        const res = await authFetch('/api/planner');
        if (!res.ok) {
          const errBody = await res.json().catch(() => ({}));
          throw new Error(
            (errBody as { error?: string }).error || 'Unable to load your cloud planner.'
          );
        }
        const payload = (await res.json()) as {
          isNewUser: boolean;
          version: number;
          updatedAt: string;
          accountCreatedAt: string;
          data: PlannerData;
        };
        versionRef.current = payload.version;
        hydratedUidRef.current = user.uid;
        dirtyRef.current = false;
        setData(payload.data);
        setLastSavedAt(payload.updatedAt);
        setAccountCreatedAt(payload.accountCreatedAt);
        setSaveStatus('saved');
        setSaveError(null);
      } catch (err) {
        const msg =
          !navigator.onLine
            ? 'You appear to be offline. Connect to the internet to load your cloud planner.'
            : err instanceof Error
              ? err.message
              : 'Unable to reach cloud database.';
        if (!silent) {
          setCloudLoadError(msg);
        }
      } finally {
        if (!silent) setCloudLoading(false);
      }
    },
    [user, needsEmailVerification]
  );

  // Hydrate cloud state when user logs in; clear in-memory state cleanly on logout (without deleting cloud data!)
  useEffect(() => {
    if (!authReady) return;

    if (!user || needsEmailVerification) {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      hydratedUidRef.current = null;
      versionRef.current = 0;
      dirtyRef.current = false;
      setData(createFreshPlannerData(''));
      setActivePage('home');
      setSaveStatus('idle');
      setSaveError(null);
      setCloudLoadError(null);
      setLastSavedAt(null);
      setAccountCreatedAt(null);
      return;
    }

    if (hydratedUidRef.current !== user.uid) {
      loadFromCloud(false);
    }
  }, [authReady, user, needsEmailVerification, loadFromCloud]);

  // Persist changes to Cloud SQL PostgreSQL with optimistic concurrency conflict handling
  const persistToCloud = useCallback(async () => {
    if (!user || needsEmailVerification || hydratedUidRef.current !== user.uid) return;
    if (!navigator.onLine) {
      setSaveStatus('offline');
      setSaveError('Offline — changes will sync when your connection returns.');
      return;
    }

    setSaveStatus('saving');
    setSaveError(null);
    const snapshot = latestDataRef.current;

    try {
      const res = await authFetch('/api/planner', {
        method: 'PUT',
        body: JSON.stringify({
          data: snapshot,
          expectedVersion: versionRef.current,
          clientId: clientIdRef.current,
        }),
      });

      if (res.status === 409) {
        // Another device saved a newer version — refresh cleanly from server to avoid silent overwrite
        const conflictBody = (await res.json()) as {
          latest?: { version: number; updatedAt: string; data: PlannerData };
        };
        if (conflictBody.latest) {
          versionRef.current = conflictBody.latest.version;
          dirtyRef.current = false;
          setData(conflictBody.latest.data);
          setLastSavedAt(conflictBody.latest.updatedAt);
          setSaveStatus('saved');
          celebrate('Synced newer changes saved from another device.');
          return;
        }
      }

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error((errBody as { error?: string }).error || 'Unable to save to cloud.');
      }

      const confirmed = (await res.json()) as {
        ok: boolean;
        version: number;
        updatedAt: string;
      };

      if (confirmed.ok) {
        versionRef.current = confirmed.version;
        dirtyRef.current = false;
        setLastSavedAt(confirmed.updatedAt);
        setSaveStatus('saved');
        setSaveError(null);
      }
    } catch (err) {
      setSaveStatus(navigator.onLine ? 'error' : 'offline');
      setSaveError(
        err instanceof Error ? err.message : 'Unable to save changes. Tap retry.'
      );
    }
  }, [user, needsEmailVerification, celebrate]);

  const scheduleCloudSave = useCallback(() => {
    if (!user || needsEmailVerification || hydratedUidRef.current !== user.uid) return;
    dirtyRef.current = true;
    setSaveStatus('saving');
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      persistToCloud();
    }, 650);
  }, [user, needsEmailVerification, persistToCloud]);

  // Retry automatically when browser comes back online with unsaved edits
  useEffect(() => {
    const onOnline = () => {
      if (dirtyRef.current) {
        persistToCloud();
      } else if (isAuthenticatedActive) {
        loadFromCloud(true);
      }
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [persistToCloud, loadFromCloud, isAuthenticatedActive]);

  // Real-time Cross-Device Sync via authenticated SSE stream + window focus refresh
  useEffect(() => {
    if (!isAuthenticatedActive || !user) return;

    const abortController = new AbortController();
    let reconnectTimer: number | null = null;

    const connectStream = async () => {
      try {
        const token = await getFreshIdToken();
        const res = await fetch('/api/planner/stream', {
          headers: { Authorization: `Bearer ${token}` },
          signal: abortController.signal,
        });
        if (!res.ok || !res.body) return;
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (!abortController.signal.aborted) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split('\n\n');
          buffer = frames.pop() ?? '';
          for (const frame of frames) {
            const line = frame.trim();
            if (!line.startsWith('data:')) continue;
            try {
              const evt = JSON.parse(line.slice(5).trim()) as {
                type?: string;
                version?: number;
                clientId?: string;
              };
              if (
                evt.type === 'planner_updated' &&
                evt.clientId !== clientIdRef.current &&
                typeof evt.version === 'number' &&
                evt.version > versionRef.current &&
                !dirtyRef.current
              ) {
                await loadFromCloud(true);
              }
            } catch {
              // ignore malformed keepalive frame
            }
          }
        }
      } catch {
        if (!abortController.signal.aborted && navigator.onLine) {
          reconnectTimer = window.setTimeout(connectStream, 10000);
        }
      }
    };

    connectStream();

    const checkForUpdatesOnFocus = async () => {
      if (document.visibilityState === 'hidden' || dirtyRef.current) return;
      try {
        const res = await authFetch('/api/planner/version');
        if (!res.ok) return;
        const info = (await res.json()) as { version?: number };
        if (typeof info.version === 'number' && info.version > versionRef.current) {
          await loadFromCloud(true);
        }
      } catch {
        // silent background check
      }
    };

    window.addEventListener('focus', checkForUpdatesOnFocus);
    document.addEventListener('visibilitychange', checkForUpdatesOnFocus);

    return () => {
      abortController.abort();
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      window.removeEventListener('focus', checkForUpdatesOnFocus);
      document.removeEventListener('visibilitychange', checkForUpdatesOnFocus);
    };
  }, [isAuthenticatedActive, user, loadFromCloud]);

  const updateData = useCallback(
    (updater: (prev: PlannerData) => PlannerData) => {
      setData((prev) => {
        const next = updater(prev);
        latestDataRef.current = next;
        return next;
      });
      scheduleCloudSave();
    },
    [scheduleCloudSave]
  );

  const setTheme = useCallback(
    (theme: ThemeId) => {
      updateData((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          theme,
        },
      }));
    },
    [updateData]
  );

  const getDailyPlan = useCallback(
    (dateISO: string): DailyPlanRecord => {
      return data.dailyPlans[dateISO] ?? createEmptyDailyPlan(dateISO);
    },
    [data.dailyPlans]
  );

  const updateDailyPlan = useCallback(
    (dateISO: string, updater: (plan: DailyPlanRecord) => DailyPlanRecord) => {
      updateData((prev) => {
        const current = prev.dailyPlans[dateISO] ?? createEmptyDailyPlan(dateISO);
        return {
          ...prev,
          dailyPlans: {
            ...prev.dailyPlans,
            [dateISO]: updater(current),
          },
        };
      });
    },
    [updateData]
  );

  const getMonthlyPlan = useCallback(
    (monthKey: string): MonthlyPlanRecord => {
      return data.monthlyPlans?.[monthKey] ?? createEmptyMonthlyPlan(monthKey);
    },
    [data.monthlyPlans]
  );

  const updateMonthlyPlan = useCallback(
    (monthKey: string, updater: (plan: MonthlyPlanRecord) => MonthlyPlanRecord) => {
      updateData((prev) => {
        const current = prev.monthlyPlans?.[monthKey] ?? createEmptyMonthlyPlan(monthKey);
        return {
          ...prev,
          monthlyPlans: {
            ...(prev.monthlyPlans ?? {}),
            [monthKey]: updater(current),
          },
        };
      });
    },
    [updateData]
  );

  const getWellnessLog = useCallback(
    (dateISO: string): WellnessDayLog => {
      return data.wellnessLogs[dateISO] ?? createEmptyWellnessLog(dateISO);
    },
    [data.wellnessLogs]
  );

  const updateWellnessLog = useCallback(
    (dateISO: string, updater: (log: WellnessDayLog) => WellnessDayLog) => {
      updateData((prev) => {
        const current = prev.wellnessLogs[dateISO] ?? createEmptyWellnessLog(dateISO);
        return {
          ...prev,
          wellnessLogs: {
            ...prev.wellnessLogs,
            [dateISO]: updater(current),
          },
        };
      });
    },
    [updateData]
  );

  const loadInspiration = useCallback(() => {
    updateData((prev) => createInspirationTemplates(prev));
    celebrate('Starter inspiration templates added — syncing to your cloud account.');
  }, [updateData, celebrate]);

  const resetAllData = useCallback(() => {
    updateData((prev) => {
      const fresh = createFreshPlannerData(prev.profile.name || 'Dreamer');
      fresh.profile.onboardingCompleted = true;
      fresh.profile.theme = prev.profile.theme;
      fresh.profile.avatarUrl = prev.profile.avatarUrl;
      return fresh;
    });
  }, [updateData]);

  const exportBackup = useCallback(() => {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        version: '2027.2-cloud',
        planner: data,
      },
      null,
      2
    );
  }, [data]);

  const importBackup = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(jsonText);
        const candidate: Partial<PlannerData> = parsed?.planner ?? parsed;
        if (!candidate || typeof candidate !== 'object' || !candidate.profile) {
          return {
            ok: false,
            error: 'This file does not look like a valid Dream Planner backup.',
          };
        }
        const base = createFreshPlannerData(candidate.profile.name || 'Dreamer');
        const merged: PlannerData = {
          ...base,
          ...candidate,
          profile: {
            ...base.profile,
            ...candidate.profile,
            onboardingCompleted: true,
          },
          finance: { ...base.finance, ...(candidate.finance ?? {}) },
          studyCareer: { ...base.studyCareer, ...(candidate.studyCareer ?? {}) },
        };
        updateData(() => merged);
        celebrate(`Backup restored for ${merged.profile.name} (${getTodayISO()}).`);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to parse JSON backup file.' };
      }
    },
    [updateData, celebrate]
  );

  const reloadFromCloud = useCallback(async () => {
    await loadFromCloud(false);
  }, [loadFromCloud]);

  const retrySave = useCallback(async () => {
    await persistToCloud();
  }, [persistToCloud]);

  const value = useMemo<PlannerContextValue>(
    () => ({
      data,
      activePage,
      setActivePage,
      updateData,
      setTheme,
      getDailyPlan,
      updateDailyPlan,
      getMonthlyPlan,
      updateMonthlyPlan,
      getWellnessLog,
      updateWellnessLog,
      celebrate,
      celebration,
      dismissCelebration,
      loadInspiration,
      resetAllData,
      importBackup,
      exportBackup,
      cloudLoading,
      cloudLoadError,
      reloadFromCloud,
      saveStatus,
      saveError,
      lastSavedAt,
      accountCreatedAt,
      retrySave,
    }),
    [
      data,
      activePage,
      updateData,
      setTheme,
      getDailyPlan,
      updateDailyPlan,
      getMonthlyPlan,
      updateMonthlyPlan,
      getWellnessLog,
      updateWellnessLog,
      celebrate,
      celebration,
      dismissCelebration,
      loadInspiration,
      resetAllData,
      importBackup,
      exportBackup,
      cloudLoading,
      cloudLoadError,
      reloadFromCloud,
      saveStatus,
      saveError,
      lastSavedAt,
      accountCreatedAt,
      retrySave,
    ]
  );

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
};

export function usePlanner(): PlannerContextValue {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error('usePlanner must be used inside PlannerProvider');
  return ctx;
}
