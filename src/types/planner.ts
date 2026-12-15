export type NavPageId =
  | 'home'
  | 'goals'
  | 'daily-planner'
  | 'monthly-planner'
  | 'calendar'
  | 'habits'
  | 'wellness'
  | 'finance'
  | 'study-career'
  | 'reading'
  | 'bucket-list'
  | 'vision-board'
  | 'journal'
  | 'settings';

export type ThemeId = 'default-pink' | 'dark-burgundy' | 'soft-blush';

export type PriorityLevel = 'High' | 'Medium' | 'Low';

export type MoodOption =
  | 'Happy'
  | 'Excited'
  | 'Calm'
  | 'Productive'
  | 'Tired'
  | 'Anxious'
  | 'Sad'
  | 'Grateful';

export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP';

export type DateFormatOption = 'DD MMM YYYY' | 'MMM DD, YYYY' | 'YYYY-MM-DD';

export interface UserProfileSettings {
  name: string;
  avatarUrl: string; // data url, idb:// key, or asset path
  bio: string;
  plannerYear: number;
  dayStartTime: string; // e.g. '06:00'
  weekStartsOn: 'Monday' | 'Sunday';
  currency: CurrencyCode;
  dateFormat: DateFormatOption;
  theme: ThemeId;
  notifications: {
    dailyPriorities: boolean;
    habitReminders: boolean;
    upcomingEvents: boolean;
    eveningReflection: boolean;
  };
  onboardingCompleted: boolean;
}

export interface PriorityTask {
  id: string;
  title: string;
  completed: boolean;
  date: string; // YYYY-MM-DD
}

export interface MoodEntry {
  id: string;
  date: string; // YYYY-MM-DD
  mood: MoodOption;
  note: string;
  createdAt: string;
}

export interface AffirmationItem {
  id: string;
  text: string;
  isFavorite: boolean;
  isCustom: boolean;
}

export type GoalCategory =
  | 'Academic Goals'
  | 'Career Goals'
  | 'Financial Goals'
  | 'Health Goals'
  | 'Fitness Goals'
  | 'Personal Development'
  | 'Lifestyle Goals'
  | 'Travel Goals'
  | 'Relationships and Experiences';

export type GoalStatus = 'Not Started' | 'In Progress' | 'Completed';

export interface GoalMilestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface GoalItem {
  id: string;
  title: string;
  description: string;
  category: GoalCategory;
  targetDate: string; // YYYY-MM-DD
  priority: PriorityLevel;
  progress: number; // 0-100
  status: GoalStatus;
  notes: string;
  imageUrl?: string;
  milestones: GoalMilestone[];
  createdAt: string;
}

export interface ScheduleBlock {
  id: string;
  title: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  category: 'Study' | 'Work' | 'Personal' | 'Health' | 'Self-Care' | 'Creative';
  priority: PriorityLevel;
  completed: boolean;
}

export interface DailyTodo {
  id: string;
  text: string;
  completed: boolean;
  priority: PriorityLevel;
}

export interface DailyPlanRecord {
  date: string; // YYYY-MM-DD
  intention: string;
  priorities: PriorityTask[];
  schedule: ScheduleBlock[];
  todos: DailyTodo[];
  reminders: string[];
  notes: string;
  reflection: string;
}

export type MonthlyPriorityCategory =
  | 'Personal'
  | 'Career'
  | 'Academic'
  | 'Finance'
  | 'Health'
  | 'Lifestyle';

export interface MonthlyTaskItem {
  id: string;
  title: string;
  category: MonthlyPriorityCategory;
  priority: PriorityLevel;
  completed: boolean;
}

export interface WeeklyFocusItem {
  weekNumber: number; // 1..5
  focusTitle: string;
  notes: string;
  completed: boolean;
}

export interface MonthlyMilestoneItem {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  tag: 'Milestone' | 'Deadline' | 'Event' | 'Personal';
  completed: boolean;
}

export interface MonthlyPlanRecord {
  monthKey: string; // YYYY-MM
  theme: string;
  mantra: string;
  topPriorities: MonthlyTaskItem[];
  weeklyFocus: WeeklyFocusItem[];
  keyDates: MonthlyMilestoneItem[];
  habitFocus: string;
  wins: string;
  lessons: string;
  monthRating: number; // 0-5
}

export type CalendarEventCategory =
  | 'Personal'
  | 'Academic'
  | 'Exam'
  | 'Deadline'
  | 'Appointment'
  | 'Birthday'
  | 'Reminder';

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime?: string;
  endTime?: string;
  category: CalendarEventCategory;
  description: string;
}

export type HabitCategory =
  | 'Morning'
  | 'Health'
  | 'Study'
  | 'Self-Care'
  | 'Mindfulness'
  | 'Career'
  | 'Evening';

export interface HabitItem {
  id: string;
  name: string;
  icon: string;
  category: HabitCategory;
  frequency: 'Daily' | 'Weekdays' | '3x Week' | '5x Week';
  completedDates: string[]; // YYYY-MM-DD array
  createdAt: string;
}

export interface WorkoutEntry {
  id: string;
  date: string;
  activity: string;
  durationMin: number;
  steps: number;
}

export interface SelfCareRoutineItem {
  id: string;
  label: string;
  group: 'Morning Routine' | 'Night Routine' | 'Skincare' | 'Haircare' | 'Personal Care';
  completedDates: string[];
}

export interface WellnessDayLog {
  date: string;
  waterGlasses: number;
  waterGoal: number;
  bedtime: string; // HH:mm
  wakeTime: string; // HH:mm
  sleepGoalHours: number;
  steps: number;
}

export type ExpenseCategory =
  | 'Food'
  | 'Shopping'
  | 'Education'
  | 'Transport'
  | 'Entertainment'
  | 'Health'
  | 'Subscriptions'
  | 'Others';

export interface FinanceTransaction {
  id: string;
  type: 'income' | 'expense';
  amount: number;
  date: string; // YYYY-MM-DD
  category: ExpenseCategory | 'Salary' | 'Freelance' | 'Allowance' | 'Gift' | 'Other Income';
  description: string;
  paymentMethod: 'UPI' | 'Card' | 'Cash' | 'Bank Transfer';
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  savedAmount: number;
  targetDate: string;
}

export interface FinanceState {
  monthlyBudget: number;
  transactions: FinanceTransaction[];
  savingsGoals: SavingsGoal[];
}

export interface StudySubject {
  id: string;
  name: string;
  totalChapters: number;
  completedChapters: number;
  nextExamDate?: string;
  notes: string;
}

export interface StudyTask {
  id: string;
  title: string;
  subject: string;
  type: 'Assignment' | 'Exam' | 'Study Session';
  dueDate: string;
  completed: boolean;
}

export interface CareerSkill {
  id: string;
  name: string;
  category: 'Skill' | 'Course' | 'Certification' | 'Project';
  progress: number; // 0-100
  notes: string;
}

export interface CareerApplication {
  id: string;
  role: string;
  organization: string;
  type: 'Internship' | 'Job' | 'Interview Prep';
  status: 'Preparing' | 'Applied' | 'Interviewing' | 'Offer' | 'Completed';
  targetDate: string;
  notes: string;
}

export interface StudyCareerState {
  subjects: StudySubject[];
  tasks: StudyTask[];
  skills: CareerSkill[];
  applications: CareerApplication[];
  futureSelfVision: string;
  pomodoroCompletedCount: number;
}

export type BookStatus = 'Currently Reading' | 'Want to Read' | 'Completed';

export interface BookItem {
  id: string;
  title: string;
  author: string;
  category: string;
  status: BookStatus;
  progress: number; // 0-100
  rating: number; // 0-5
  isFavorite: boolean;
  coverUrl?: string;
  notes: string;
  quotes: string[];
}

export type BucketCategory =
  | 'Places I Want to Visit'
  | 'Things I Want to Experience'
  | 'Skills I Want to Learn'
  | 'Things I Want to Buy'
  | 'Personal Milestones'
  | 'New Experiences';

export interface BucketItem {
  id: string;
  title: string;
  description: string;
  category: BucketCategory;
  imageUrl?: string;
  completed: boolean;
  completedDate?: string;
}

export type VisionCategory =
  | 'Dream Lifestyle'
  | 'Career'
  | 'Education'
  | 'Travel'
  | 'Personal Growth'
  | 'Health and Fitness'
  | 'Financial Freedom'
  | 'Relationships';

export interface VisionCard {
  id: string;
  boardId: string;
  type: 'image' | 'quote';
  imageUrl?: string;
  caption: string;
  quote?: string;
  category: VisionCategory;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
}

export interface VisionBoardCollection {
  id: string;
  name: string;
  subtitle: string;
}

export type JournalSection =
  | 'Daily Journal'
  | 'Gratitude Journal'
  | 'Weekly Reflection'
  | 'Monthly Reflection'
  | 'Lessons Learned'
  | 'Memorable Moments';

export interface JournalEntry {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  section: JournalSection;
  mood: MoodOption;
  content: string;
  photoUrl?: string;
  updatedAt: string;
}

export interface PlannerData {
  profile: UserProfileSettings;
  quickNotes: string;
  moodEntries: MoodEntry[];
  affirmations: AffirmationItem[];
  activeAffirmationId: string;
  goals: GoalItem[];
  dailyPlans: Record<string, DailyPlanRecord>;
  monthlyPlans: Record<string, MonthlyPlanRecord>;
  calendarEvents: CalendarEvent[];
  habits: HabitItem[];
  wellnessLogs: Record<string, WellnessDayLog>;
  workouts: WorkoutEntry[];
  selfCareRoutines: SelfCareRoutineItem[];
  finance: FinanceState;
  studyCareer: StudyCareerState;
  books: BookItem[];
  bucketList: BucketItem[];
  visionBoards: VisionBoardCollection[];
  visionCards: VisionCard[];
  journalEntries: JournalEntry[];
}
