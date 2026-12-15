import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// 1. User Accounts & Profiles
export const profiles = pgTable('profiles', {
  uid: text('uid').primaryKey(), // Verified Firebase Auth UID
  fullName: text('full_name').notNull().default('Dreamer'),
  email: text('email').notNull().default(''),
  phoneNumber: text('phone_number').notNull().default(''),
  avatarUrl: text('avatar_url').notNull().default(''),
  bio: text('bio').notNull().default('Designing a thoughtful, inspired, and joyful 2027.'),
  authProvider: text('auth_provider').notNull().default('google'),
  onboardingCompleted: boolean('onboarding_completed').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2. User Preferences, Planner Settings & Sync Version
export const userSettings = pgTable(
  'user_settings',
  {
    id: serial('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .unique()
      .references(() => profiles.uid, { onDelete: 'cascade' }),
    plannerYear: integer('planner_year').notNull().default(2027),
    dayStartTime: text('day_start_time').notNull().default('06:30'),
    weekStartsOn: text('week_starts_on').notNull().default('Monday'),
    currency: text('currency').notNull().default('INR'),
    dateFormat: text('date_format').notNull().default('DD MMM YYYY'),
    theme: text('theme').notNull().default('default-pink'),
    notificationsJson: jsonb('notifications_json').notNull(),
    activeAffirmationId: text('active_affirmation_id').notNull().default('aff-1'),
    affirmationsJson: jsonb('affirmations_json').notNull(),
    wellnessLogsJson: jsonb('wellness_logs_json').notNull(),
    workoutsJson: jsonb('workouts_json').notNull(),
    selfCareJson: jsonb('self_care_json').notNull(),
    monthlyBudget: numeric('monthly_budget', { precision: 14, scale: 2 }).notNull().default('0'),
    futureSelfVision: text('future_self_vision').notNull().default(''),
    pomodoroCount: integer('pomodoro_count').notNull().default(0),
    visionBoardsJson: jsonb('vision_boards_json').notNull(),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('user_settings_user_id_idx').on(table.userId)]
);

// 3. Goals
export const goals = pgTable(
  'goals',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => profiles.uid, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    category: text('category').notNull(),
    targetDate: text('target_date').notNull(),
    priority: text('priority').notNull().default('Medium'),
    progress: integer('progress').notNull().default(0),
    status: text('status').notNull().default('Not Started'),
    notes: text('notes').notNull().default(''),
    imageUrl: text('image_url'),
    milestonesJson: jsonb('milestones_json').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('goals_user_id_idx').on(table.userId)]
);

// 4. Daily & Monthly Planner Tasks/Records
export const tasks = pgTable(
  'tasks',
  {
    id: text('id').primaryKey(), // `${userId}:${scope}:${periodKey}`
    userId: text('user_id')
      .notNull()
      .references(() => profiles.uid, { onDelete: 'cascade' }),
    scope: text('scope').notNull(), // 'daily' | 'monthly'
    periodKey: text('period_key').notNull(), // YYYY-MM-DD or YYYY-MM
    payloadJson: jsonb('payload_json').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('tasks_user_id_idx').on(table.userId),
    uniqueIndex('tasks_user_scope_period_idx').on(table.userId, table.scope, table.periodKey),
  ]
);

// 5. Habits
export const habits = pgTable(
  'habits',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => profiles.uid, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    icon: text('icon').notNull().default('Sparkles'),
    category: text('category').notNull(),
    frequency: text('frequency').notNull().default('Daily'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('habits_user_id_idx').on(table.userId)]
);

// 6. Habit Completions
export const habitCompletions = pgTable(
  'habit_completions',
  {
    id: serial('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => profiles.uid, { onDelete: 'cascade' }),
    habitId: text('habit_id')
      .notNull()
      .references(() => habits.id, { onDelete: 'cascade' }),
    completedDate: text('completed_date').notNull(), // YYYY-MM-DD
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('habit_completions_user_id_idx').on(table.userId),
    uniqueIndex('habit_completions_habit_date_idx').on(table.habitId, table.completedDate),
  ]
);

// 7. Calendar Events
export const calendarEvents = pgTable(
  'calendar_events',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => profiles.uid, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    eventDate: text('event_date').notNull(), // YYYY-MM-DD
    startTime: text('start_time'),
    endTime: text('end_time'),
    category: text('category').notNull(),
    description: text('description').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('calendar_events_user_id_idx').on(table.userId)]
);

// 8. Journal Entries
export const journalEntries = pgTable(
  'journal_entries',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => profiles.uid, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    entryDate: text('entry_date').notNull(), // YYYY-MM-DD
    section: text('section').notNull(),
    mood: text('mood').notNull(),
    content: text('content').notNull(),
    photoUrl: text('photo_url'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('journal_entries_user_id_idx').on(table.userId)]
);

// 9. Mood Entries
export const moodEntries = pgTable(
  'mood_entries',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => profiles.uid, { onDelete: 'cascade' }),
    entryDate: text('entry_date').notNull(), // YYYY-MM-DD
    mood: text('mood').notNull(),
    note: text('note').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('mood_entries_user_id_idx').on(table.userId)]
);

// 10. Financial Transactions
export const financialTransactions = pgTable(
  'financial_transactions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => profiles.uid, { onDelete: 'cascade' }),
    txType: text('tx_type').notNull(), // 'income' | 'expense'
    amount: numeric('amount', { precision: 14, scale: 2 }).notNull(),
    txDate: text('tx_date').notNull(), // YYYY-MM-DD
    category: text('category').notNull(),
    description: text('description').notNull().default(''),
    paymentMethod: text('payment_method').notNull().default('UPI'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('financial_transactions_user_id_idx').on(table.userId)]
);

// 11. Savings Goals
export const savingsGoals = pgTable(
  'savings_goals',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => profiles.uid, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    targetAmount: numeric('target_amount', { precision: 14, scale: 2 }).notNull(),
    savedAmount: numeric('saved_amount', { precision: 14, scale: 2 }).notNull().default('0'),
    targetDate: text('target_date').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('savings_goals_user_id_idx').on(table.userId)]
);

// 12. Study & Career Records
export const studyRecords = pgTable(
  'study_records',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => profiles.uid, { onDelete: 'cascade' }),
    recordType: text('record_type').notNull(), // 'subject' | 'task' | 'skill' | 'application'
    payloadJson: jsonb('payload_json').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('study_records_user_id_idx').on(table.userId)]
);

// 13. Reading List
export const readingList = pgTable(
  'reading_list',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => profiles.uid, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    author: text('author').notNull().default(''),
    category: text('category').notNull().default('General'),
    status: text('status').notNull().default('Want to Read'),
    progress: integer('progress').notNull().default(0),
    rating: integer('rating').notNull().default(0),
    isFavorite: boolean('is_favorite').notNull().default(false),
    coverUrl: text('cover_url'),
    notes: text('notes').notNull().default(''),
    quotesJson: jsonb('quotes_json').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('reading_list_user_id_idx').on(table.userId)]
);

// 14. Bucket List
export const bucketList = pgTable(
  'bucket_list',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => profiles.uid, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    category: text('category').notNull(),
    imageUrl: text('image_url'),
    completed: boolean('completed').notNull().default(false),
    completedDate: text('completed_date'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('bucket_list_user_id_idx').on(table.userId)]
);

// 15. Vision Board Items
export const visionBoardItems = pgTable(
  'vision_board_items',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => profiles.uid, { onDelete: 'cascade' }),
    boardId: text('board_id').notNull(),
    itemType: text('item_type').notNull(), // 'image' | 'quote'
    imageUrl: text('image_url'),
    caption: text('caption').notNull().default(''),
    quote: text('quote'),
    category: text('category').notNull(),
    x: integer('x').notNull().default(24),
    y: integer('y').notNull().default(24),
    width: integer('width').notNull().default(240),
    height: integer('height').notNull().default(240),
    zIndex: integer('z_index').notNull().default(1),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('vision_board_items_user_id_idx').on(table.userId)]
);

// 16. Personal Notes
export const personalNotes = pgTable(
  'personal_notes',
  {
    id: serial('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .unique()
      .references(() => profiles.uid, { onDelete: 'cascade' }),
    quickNotes: text('quick_notes').notNull().default(''),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('personal_notes_user_id_idx').on(table.userId)]
);

// 17. Cloud Media Assets (Private per-user uploaded photographs separated from planner tables)
export const mediaAssets = pgTable(
  'media_assets',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => profiles.uid, { onDelete: 'cascade' }),
    mimeType: text('mime_type').notNull(),
    dataBase64: text('data_base64').notNull(),
    byteSize: integer('byte_size').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('media_assets_user_id_idx').on(table.userId)]
);
