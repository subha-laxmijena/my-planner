import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  DailyPlanRecord,
  NavPageId,
  PlannerData,
  ThemeId,
  WellnessDayLog,
} from '../types/planner';
import {
  createFreshPlannerData,
  createInspirationTemplates,
  loadPlannerData,
  savePlannerData,
} from '../utils/storage';
import { getTodayISO } from '../utils/plannerMath';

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
  getWellnessLog: (dateISO: string) => WellnessDayLog;
  updateWellnessLog: (dateISO: string, updater: (log: WellnessDayLog) => WellnessDayLog) => void;
  celebrate: (message: string) => void;
  celebration: CelebrationEvent | null;
  dismissCelebration: () => void;
  loadInspiration: () => void;
  resetAllData: () => void;
  importBackup: (jsonText: string) => { ok: boolean; error?: string };
  exportBackup: () => string;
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
  const [data, setData] = useState<PlannerData>(() => {
    const loaded = loadPlannerData();
    // Honor ?autostart=1 for automated testing or direct entry
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1' && !loaded.profile.onboardingCompleted) {
        return {
          ...loaded,
          profile: {
            ...loaded.profile,
            onboardingCompleted: true,
          },
        };
      }
    }
    return loaded;
  });

  const [activePage, setActivePage] = useState<NavPageId>('home');
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);

  // Sync theme attribute on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', data.profile.theme);
  }, [data.profile.theme]);

  // Persist every change automatically to localStorage
  useEffect(() => {
    savePlannerData(data);
  }, [data]);

  const updateData = useCallback((updater: (prev: PlannerData) => PlannerData) => {
    setData((prev) => updater(prev));
  }, []);

  const setTheme = useCallback((theme: ThemeId) => {
    setData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        theme,
      },
    }));
  }, []);

  const getDailyPlan = useCallback(
    (dateISO: string): DailyPlanRecord => {
      return data.dailyPlans[dateISO] ?? createEmptyDailyPlan(dateISO);
    },
    [data.dailyPlans]
  );

  const updateDailyPlan = useCallback(
    (dateISO: string, updater: (plan: DailyPlanRecord) => DailyPlanRecord) => {
      setData((prev) => {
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
    []
  );

  const getWellnessLog = useCallback(
    (dateISO: string): WellnessDayLog => {
      return data.wellnessLogs[dateISO] ?? createEmptyWellnessLog(dateISO);
    },
    [data.wellnessLogs]
  );

  const updateWellnessLog = useCallback(
    (dateISO: string, updater: (log: WellnessDayLog) => WellnessDayLog) => {
      setData((prev) => {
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
    []
  );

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

  const loadInspiration = useCallback(() => {
    setData((prev) => createInspirationTemplates(prev));
    celebrate('Starter inspiration templates added — all ready for your personal touch.');
  }, [celebrate]);

  const resetAllData = useCallback(() => {
    const fresh = createFreshPlannerData(data.profile.name || 'Subha');
    fresh.profile.onboardingCompleted = true;
    fresh.profile.theme = data.profile.theme;
    setData(fresh);
  }, [data.profile.name, data.profile.theme]);

  const exportBackup = useCallback(() => {
    return JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        version: '2027.1',
        planner: data,
      },
      null,
      2
    );
  }, [data]);

  const importBackup = useCallback((jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText);
      const candidate: Partial<PlannerData> = parsed?.planner ?? parsed;
      if (!candidate || typeof candidate !== 'object' || !candidate.profile) {
        return { ok: false, error: 'This file does not look like a valid Dream Planner backup.' };
      }
      const base = createFreshPlannerData(candidate.profile.name || 'Subha');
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
      setData(merged);
      celebrate(`Backup restored for ${merged.profile.name} (${getTodayISO()}).`);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Unable to parse JSON backup file.' };
    }
  }, [celebrate]);

  const value = useMemo<PlannerContextValue>(
    () => ({
      data,
      activePage,
      setActivePage,
      updateData,
      setTheme,
      getDailyPlan,
      updateDailyPlan,
      getWellnessLog,
      updateWellnessLog,
      celebrate,
      celebration,
      dismissCelebration,
      loadInspiration,
      resetAllData,
      importBackup,
      exportBackup,
    }),
    [
      data,
      activePage,
      updateData,
      setTheme,
      getDailyPlan,
      updateDailyPlan,
      getWellnessLog,
      updateWellnessLog,
      celebrate,
      celebration,
      dismissCelebration,
      loadInspiration,
      resetAllData,
      importBackup,
      exportBackup,
    ]
  );

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
};

export function usePlanner(): PlannerContextValue {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error('usePlanner must be used inside PlannerProvider');
  return ctx;
}
