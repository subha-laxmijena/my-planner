import type { AffirmationItem, PlannerData, SelfCareRoutineItem } from '../types/planner';
import { getTodayISO } from './plannerMath';

export const STORAGE_KEY = 'my_dream_planner_2027_v1';

export const CURATED_ASSETS = {
  heroVelvet: '/src/assets/images/hero_botanical_velvet_1797312203046.jpg',
  parisSunset: '/src/assets/images/vision_paris_sunset_1797312203721.jpg',
  minimalDesk: '/src/assets/images/vision_minimal_desk_1797312202600.jpg',
  wellnessRitual: '/src/assets/images/vision_wellness_ritual_1797312203953.jpg',
  coastalEscape: '/src/assets/images/vision_coastal_escape_1797312203717.jpg',
} as const;

export const DEFAULT_AFFIRMATIONS: AffirmationItem[] = [
  {
    id: 'aff-1',
    text: 'I am building a 2027 filled with grace, focus, abundance, and quiet confidence.',
    isFavorite: false,
    isCustom: false,
  },
  {
    id: 'aff-2',
    text: 'Every small habit I honour today brings my dream life effortlessly closer.',
    isFavorite: false,
    isCustom: false,
  },
  {
    id: 'aff-3',
    text: 'I trust my pace, protect my energy, and welcome extraordinary opportunities.',
    isFavorite: false,
    isCustom: false,
  },
  {
    id: 'aff-4',
    text: 'My mind is calm, my work is meaningful, and my future self is proud of me.',
    isFavorite: false,
    isCustom: false,
  },
  {
    id: 'aff-5',
    text: 'I attract aligned friendships, rewarding work, and financial peace.',
    isFavorite: false,
    isCustom: false,
  },
  {
    id: 'aff-6',
    text: 'I deserve rest as much as I deserve achievement.',
    isFavorite: false,
    isCustom: false,
  },
];

export const DEFAULT_SELF_CARE_ROUTINES: SelfCareRoutineItem[] = [
  { id: 'sc-1', label: 'Warm water & sunlight stretch', group: 'Morning Routine', completedDates: [] },
  { id: 'sc-2', label: 'Gentle cleanser, serum & SPF', group: 'Skincare', completedDates: [] },
  { id: 'sc-3', label: 'Screen-free wind down 30m before bed', group: 'Night Routine', completedDates: [] },
  { id: 'sc-4', label: 'Silk pillowcase & scalp massage', group: 'Haircare', completedDates: [] },
  { id: 'sc-5', label: '10 minutes of stillness or breathing', group: 'Personal Care', completedDates: [] },
];

/**
 * Creates a genuinely fresh, honest starting state (zero fabricated progress or completed stats).
 */
export function createFreshPlannerData(name = 'Subha'): PlannerData {
  return {
    profile: {
      name,
      avatarUrl: '',
      bio: 'Designing a thoughtful, inspired, and joyful 2027.',
      plannerYear: 2027,
      dayStartTime: '06:30',
      weekStartsOn: 'Monday',
      currency: 'INR',
      dateFormat: 'DD MMM YYYY',
      theme: 'default-pink',
      notifications: {
        dailyPriorities: true,
        habitReminders: true,
        upcomingEvents: true,
        eveningReflection: true,
      },
      onboardingCompleted: false,
    },
    quickNotes: '',
    moodEntries: [],
    affirmations: DEFAULT_AFFIRMATIONS,
    activeAffirmationId: DEFAULT_AFFIRMATIONS[0].id,
    goals: [],
    dailyPlans: {},
    monthlyPlans: {},
    calendarEvents: [],
    habits: [],
    wellnessLogs: {},
    workouts: [],
    selfCareRoutines: DEFAULT_SELF_CARE_ROUTINES,
    finance: {
      monthlyBudget: 0,
      transactions: [],
      savingsGoals: [],
    },
    studyCareer: {
      subjects: [],
      tasks: [],
      skills: [],
      applications: [],
      futureSelfVision: '',
      pomodoroCompletedCount: 0,
    },
    books: [],
    bucketList: [],
    visionBoards: [
      {
        id: 'board-main',
        name: 'My 2027 Dream Life',
        subtitle: 'Curate photographs, spaces, quotes, and milestones you are calling in.',
      },
    ],
    visionCards: [],
    journalEntries: [],
  };
}

/**
 * Optional inspiration templates the user can choose to add from Settings (all uncompleted/0% progress
 * so nothing pretends the user already completed tasks).
 */
export function createInspirationTemplates(current: PlannerData): PlannerData {
  const today = getTodayISO();
  return {
    ...current,
    goals: current.goals.length > 0 ? current.goals : [
      {
        id: 'goal-tpl-1',
        title: 'Build a standout portfolio & land dream role',
        description: 'Ship three polished projects, refine resume, and practice mock interviews weekly.',
        category: 'Career Goals',
        targetDate: '2027-09-30',
        priority: 'High',
        progress: 0,
        status: 'Not Started',
        notes: 'Break into monthly milestones.',
        imageUrl: CURATED_ASSETS.minimalDesk,
        milestones: [
          { id: 'm-1', title: 'Complete flagship case study', completed: false },
          { id: 'm-2', title: 'Update portfolio website', completed: false },
          { id: 'm-3', title: 'Apply to top 15 dream companies', completed: false },
        ],
        createdAt: today,
      },
      {
        id: 'goal-tpl-2',
        title: 'Save emergency & travel freedom fund',
        description: 'Automate monthly transfers to build calm financial independence in 2027.',
        category: 'Financial Goals',
        targetDate: '2027-12-15',
        priority: 'High',
        progress: 0,
        status: 'Not Started',
        notes: 'Track every inflow and mindful expense.',
        milestones: [
          { id: 'm-4', title: 'Set monthly savings auto-transfer', completed: false },
          { id: 'm-5', title: 'Reach 50% milestone by July', completed: false },
        ],
        createdAt: today,
      },
    ],
    habits: current.habits.length > 0 ? current.habits : [
      {
        id: 'hab-tpl-1',
        name: 'Drink 8 glasses of water',
        icon: 'Droplets',
        category: 'Health',
        frequency: 'Daily',
        completedDates: [],
        createdAt: today,
      },
      {
        id: 'hab-tpl-2',
        name: 'Read 20 pages before sleep',
        icon: 'BookOpen',
        category: 'Evening',
        frequency: 'Daily',
        completedDates: [],
        createdAt: today,
      },
      {
        id: 'hab-tpl-3',
        name: 'Morning skincare & mindfulness',
        icon: 'Sparkles',
        category: 'Self-Care',
        frequency: 'Daily',
        completedDates: [],
        createdAt: today,
      },
    ],
    bucketList: current.bucketList.length > 0 ? current.bucketList : [
      {
        id: 'bkt-tpl-1',
        title: 'Watch sunset from a Parisian balcony',
        description: 'Slow morning espresso, art galleries, and golden hour journaling.',
        category: 'Places I Want to Visit',
        imageUrl: CURATED_ASSETS.parisSunset,
        completed: false,
      },
      {
        id: 'bkt-tpl-2',
        title: 'Mediterranean coastal summer retreat',
        description: 'Unplug by the turquoise sea surrounded by bougainvillea.',
        category: 'Places I Want to Visit',
        imageUrl: CURATED_ASSETS.coastalEscape,
        completed: false,
      },
    ],
    visionCards: current.visionCards.length > 0 ? current.visionCards : [
      {
        id: 'vis-tpl-1',
        boardId: current.visionBoards[0]?.id ?? 'board-main',
        type: 'image',
        imageUrl: CURATED_ASSETS.parisSunset,
        caption: 'Golden evenings in Paris',
        category: 'Travel',
        x: 24,
        y: 24,
        width: 240,
        height: 310,
        zIndex: 1,
      },
      {
        id: 'vis-tpl-2',
        boardId: current.visionBoards[0]?.id ?? 'board-main',
        type: 'image',
        imageUrl: CURATED_ASSETS.minimalDesk,
        caption: 'Focused creative studio mornings',
        category: 'Career',
        x: 288,
        y: 24,
        width: 270,
        height: 220,
        zIndex: 2,
      },
      {
        id: 'vis-tpl-3',
        boardId: current.visionBoards[0]?.id ?? 'board-main',
        type: 'quote',
        caption: '2027 Mantra',
        quote: 'Romanticise your discipline. Every quiet morning builds the life you dream of.',
        category: 'Personal Growth',
        x: 288,
        y: 266,
        width: 270,
        height: 150,
        zIndex: 3,
      },
      {
        id: 'vis-tpl-4',
        boardId: current.visionBoards[0]?.id ?? 'board-main',
        type: 'image',
        imageUrl: CURATED_ASSETS.wellnessRitual,
        caption: 'Gentle skincare & calm mornings',
        category: 'Health and Fitness',
        x: 582,
        y: 24,
        width: 230,
        height: 300,
        zIndex: 4,
      },
    ],
  };
}

export function loadPlannerData(): PlannerData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createFreshPlannerData();
    const parsed = JSON.parse(raw) as Partial<PlannerData>;
    const base = createFreshPlannerData(parsed.profile?.name || 'Subha');
    return {
      ...base,
      ...parsed,
      profile: {
        ...base.profile,
        ...(parsed.profile ?? {}),
        notifications: {
          ...base.profile.notifications,
          ...(parsed.profile?.notifications ?? {}),
        },
      },
      finance: {
        ...base.finance,
        ...(parsed.finance ?? {}),
      },
      studyCareer: {
        ...base.studyCareer,
        ...(parsed.studyCareer ?? {}),
      },
      visionBoards:
        parsed.visionBoards && parsed.visionBoards.length > 0
          ? parsed.visionBoards
          : base.visionBoards,
      affirmations:
        parsed.affirmations && parsed.affirmations.length > 0
          ? parsed.affirmations
          : base.affirmations,
    };
  } catch {
    return createFreshPlannerData();
  }
}

export function savePlannerData(data: PlannerData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage quota exceeded — gracefully handled; uploaded images use compressed data URLs / IndexedDB
  }
}

/**
 * Compresses an uploaded image file and uploads it to private cloud media storage (/api/media)
 * when the user is signed in, so personal photographs sync seamlessly across all devices.
 */
export function readAndCompressImage(
  file: File,
  maxDimension = 900,
  quality = 0.82
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Empty image data.'));
        return;
      }
      const img = new Image();
      img.onload = async () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        const compressedDataUrl = ctx
          ? (() => {
              ctx.drawImage(img, 0, 0, width, height);
              return canvas.toDataURL('image/jpeg', quality);
            })()
          : result;

        try {
          const { auth, authFetch } = await import('../lib/firebase');
          if (auth.currentUser) {
            const res = await authFetch('/api/media', {
              method: 'POST',
              body: JSON.stringify({ dataUrl: compressedDataUrl }),
            });
            if (res.ok) {
              const json = (await res.json()) as { url?: string };
              if (json.url) {
                resolve(json.url);
                return;
              }
            }
          }
        } catch {
          // Offline or unauthenticated fallback to compressed data URL
        }
        resolve(compressedDataUrl);
      };
      img.onerror = () => resolve(result);
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export function generateId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
