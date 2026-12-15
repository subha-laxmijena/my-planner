import { and, eq } from 'drizzle-orm';
import { db } from './index.ts';
import {
  bucketList,
  calendarEvents,
  financialTransactions,
  goals,
  habitCompletions,
  habits,
  journalEntries,
  mediaAssets,
  moodEntries,
  personalNotes,
  profiles,
  readingList,
  savingsGoals,
  studyRecords,
  tasks,
  userSettings,
  visionBoardItems,
} from './schema.ts';
import type {
  AffirmationItem,
  BookItem,
  BookStatus,
  BucketCategory,
  BucketItem,
  CalendarEvent,
  CalendarEventCategory,
  CareerApplication,
  CareerSkill,
  CurrencyCode,
  DailyPlanRecord,
  DateFormatOption,
  FinanceTransaction,
  GoalCategory,
  GoalItem,
  GoalMilestone,
  GoalStatus,
  HabitCategory,
  HabitItem,
  JournalEntry,
  JournalSection,
  MonthlyPlanRecord,
  MoodEntry,
  MoodOption,
  PlannerData,
  PriorityLevel,
  SavingsGoal,
  SelfCareRoutineItem,
  StudySubject,
  StudyTask,
  ThemeId,
  VisionBoardCollection,
  VisionCard,
  VisionCategory,
  WellnessDayLog,
  WorkoutEntry,
} from '../types/planner.ts';
import { createFreshPlannerData } from '../utils/storage.ts';

export interface AuthUserMetadata {
  uid: string;
  email: string;
  phoneNumber: string;
  displayName: string;
  photoUrl: string;
  authProvider: string;
}

export interface LoadedPlannerResult {
  isNewUser: boolean;
  version: number;
  updatedAt: string;
  accountCreatedAt: string;
  data: PlannerData;
}

export type SavePlannerResult =
  | { ok: true; version: number; updatedAt: string }
  | { ok: false; conflict: true; serverVersion: number; updatedAt: string };

function scopeId(uid: string, rawId: string): string {
  const prefix = `${uid}::`;
  return rawId.startsWith(prefix) ? rawId : `${prefix}${rawId}`;
}

function unscopeId(uid: string, storedId: string): string {
  const prefix = `${uid}::`;
  return storedId.startsWith(prefix) ? storedId.slice(prefix.length) : storedId;
}

export async function loadUserPlanner(meta: AuthUserMetadata): Promise<LoadedPlannerResult> {
  const { uid } = meta;
  try {
    const existingProfiles = await db
      .select()
      .from(profiles)
      .where(eq(profiles.uid, uid))
      .limit(1);

    let isNewUser = false;

    if (existingProfiles.length === 0) {
      isNewUser = true;
      const fresh = createFreshPlannerData(meta.displayName || 'Dreamer');
      const now = new Date();
      await db.transaction(async (tx) => {
        await tx
          .insert(profiles)
          .values({
            uid,
            fullName: meta.displayName || '',
            email: meta.email || '',
            phoneNumber: meta.phoneNumber || '',
            avatarUrl: meta.photoUrl || '',
            bio: fresh.profile.bio,
            authProvider: meta.authProvider || 'google',
            onboardingCompleted: false,
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoNothing({ target: profiles.uid });

        await tx
          .insert(userSettings)
          .values({
            userId: uid,
            plannerYear: fresh.profile.plannerYear,
            dayStartTime: fresh.profile.dayStartTime,
            weekStartsOn: fresh.profile.weekStartsOn,
            currency: fresh.profile.currency,
            dateFormat: fresh.profile.dateFormat,
            theme: fresh.profile.theme,
            notificationsJson: fresh.profile.notifications,
            activeAffirmationId: fresh.activeAffirmationId,
            affirmationsJson: fresh.affirmations,
            wellnessLogsJson: fresh.wellnessLogs,
            workoutsJson: fresh.workouts,
            selfCareJson: fresh.selfCareRoutines,
            monthlyBudget: String(fresh.finance.monthlyBudget),
            futureSelfVision: fresh.studyCareer.futureSelfVision,
            pomodoroCount: fresh.studyCareer.pomodoroCompletedCount,
            visionBoardsJson: fresh.visionBoards,
            version: 1,
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoNothing({ target: userSettings.userId });

        await tx
          .insert(personalNotes)
          .values({
            userId: uid,
            quickNotes: '',
            createdAt: now,
            updatedAt: now,
          })
          .onConflictDoNothing({ target: personalNotes.userId });
      });
    } else {
      // Keep verified auth email/phone/provider fresh without touching user-edited fields
      const existing = existingProfiles[0];
      const patch: Partial<typeof profiles.$inferInsert> = {};
      if (meta.email && meta.email !== existing.email) patch.email = meta.email;
      if (meta.phoneNumber && meta.phoneNumber !== existing.phoneNumber) {
        patch.phoneNumber = meta.phoneNumber;
      }
      if (meta.authProvider && meta.authProvider !== existing.authProvider) {
        patch.authProvider = meta.authProvider;
      }
      if (Object.keys(patch).length > 0) {
        await db.update(profiles).set(patch).where(eq(profiles.uid, uid));
      }
    }

    // Load every table scoped strictly to verified uid
    const [
      profileRows,
      settingsRows,
      notesRows,
      goalRows,
      taskRows,
      habitRows,
      completionRows,
      eventRows,
      journalRows,
      moodRows,
      txRows,
      savingsRows,
      studyRows,
      bookRows,
      bucketRows,
      visionRows,
    ] = await Promise.all([
      db.select().from(profiles).where(eq(profiles.uid, uid)).limit(1),
      db.select().from(userSettings).where(eq(userSettings.userId, uid)).limit(1),
      db.select().from(personalNotes).where(eq(personalNotes.userId, uid)).limit(1),
      db.select().from(goals).where(eq(goals.userId, uid)),
      db.select().from(tasks).where(eq(tasks.userId, uid)),
      db.select().from(habits).where(eq(habits.userId, uid)),
      db.select().from(habitCompletions).where(eq(habitCompletions.userId, uid)),
      db.select().from(calendarEvents).where(eq(calendarEvents.userId, uid)),
      db.select().from(journalEntries).where(eq(journalEntries.userId, uid)),
      db.select().from(moodEntries).where(eq(moodEntries.userId, uid)),
      db.select().from(financialTransactions).where(eq(financialTransactions.userId, uid)),
      db.select().from(savingsGoals).where(eq(savingsGoals.userId, uid)),
      db.select().from(studyRecords).where(eq(studyRecords.userId, uid)),
      db.select().from(readingList).where(eq(readingList.userId, uid)),
      db.select().from(bucketList).where(eq(bucketList.userId, uid)),
      db.select().from(visionBoardItems).where(eq(visionBoardItems.userId, uid)),
    ]);

    const pRow = profileRows[0];
    const sRow = settingsRows[0];
    const nRow = notesRows[0];
    const base = createFreshPlannerData(pRow?.fullName || meta.displayName || '');

    // Build dailyPlans & monthlyPlans maps
    const dailyPlans: Record<string, DailyPlanRecord> = {};
    const monthlyPlans: Record<string, MonthlyPlanRecord> = {};
    for (const tRow of taskRows) {
      if (tRow.scope === 'daily') {
        dailyPlans[tRow.periodKey] = tRow.payloadJson as DailyPlanRecord;
      } else if (tRow.scope === 'monthly') {
        monthlyPlans[tRow.periodKey] = tRow.payloadJson as MonthlyPlanRecord;
      }
    }

    // Group habit completions by habit_id
    const completionsByHabit = new Map<string, string[]>();
    for (const c of completionRows) {
      const list = completionsByHabit.get(c.habitId) ?? [];
      list.push(c.completedDate);
      completionsByHabit.set(c.habitId, list);
    }

    // Group study_records by record_type
    const subjects: StudySubject[] = [];
    const studyTasks: StudyTask[] = [];
    const skills: CareerSkill[] = [];
    const applications: CareerApplication[] = [];
    for (const sr of studyRows) {
      if (sr.recordType === 'subject') subjects.push(sr.payloadJson as StudySubject);
      else if (sr.recordType === 'task') studyTasks.push(sr.payloadJson as StudyTask);
      else if (sr.recordType === 'skill') skills.push(sr.payloadJson as CareerSkill);
      else if (sr.recordType === 'application') {
        applications.push(sr.payloadJson as CareerApplication);
      }
    }

    const assembled: PlannerData = {
      profile: {
        name: pRow?.fullName ?? base.profile.name,
        avatarUrl: pRow?.avatarUrl ?? '',
        bio: pRow?.bio ?? base.profile.bio,
        plannerYear: sRow?.plannerYear ?? 2027,
        dayStartTime: sRow?.dayStartTime ?? '06:30',
        weekStartsOn: (sRow?.weekStartsOn as 'Monday' | 'Sunday') ?? 'Monday',
        currency: (sRow?.currency as CurrencyCode) ?? 'INR',
        dateFormat: (sRow?.dateFormat as DateFormatOption) ?? 'DD MMM YYYY',
        theme: (sRow?.theme as ThemeId) ?? 'default-pink',
        notifications:
          (sRow?.notificationsJson as PlannerData['profile']['notifications']) ??
          base.profile.notifications,
        onboardingCompleted: pRow?.onboardingCompleted ?? false,
      },
      quickNotes: nRow?.quickNotes ?? '',
      moodEntries: moodRows.map(
        (m): MoodEntry => ({
          id: unscopeId(uid, m.id),
          date: m.entryDate,
          mood: m.mood as MoodOption,
          note: m.note,
          createdAt: m.createdAt.toISOString(),
        })
      ),
      affirmations:
        Array.isArray(sRow?.affirmationsJson) && (sRow.affirmationsJson as AffirmationItem[]).length > 0
          ? (sRow.affirmationsJson as AffirmationItem[])
          : base.affirmations,
      activeAffirmationId: sRow?.activeAffirmationId ?? base.activeAffirmationId,
      goals: goalRows.map(
        (g): GoalItem => ({
          id: unscopeId(uid, g.id),
          title: g.title,
          description: g.description,
          category: g.category as GoalCategory,
          targetDate: g.targetDate,
          priority: g.priority as PriorityLevel,
          progress: g.progress,
          status: g.status as GoalStatus,
          notes: g.notes,
          imageUrl: g.imageUrl ?? undefined,
          milestones: (g.milestonesJson as GoalMilestone[]) ?? [],
          createdAt: g.createdAt.toISOString().slice(0, 10),
        })
      ),
      dailyPlans,
      monthlyPlans,
      calendarEvents: eventRows.map(
        (ev): CalendarEvent => ({
          id: unscopeId(uid, ev.id),
          title: ev.title,
          date: ev.eventDate,
          startTime: ev.startTime ?? undefined,
          endTime: ev.endTime ?? undefined,
          category: ev.category as CalendarEventCategory,
          description: ev.description,
        })
      ),
      habits: habitRows.map(
        (h): HabitItem => ({
          id: unscopeId(uid, h.id),
          name: h.name,
          icon: h.icon,
          category: h.category as HabitCategory,
          frequency: h.frequency as HabitItem['frequency'],
          completedDates: completionsByHabit.get(h.id) ?? [],
          createdAt: h.createdAt.toISOString().slice(0, 10),
        })
      ),
      wellnessLogs:
        (sRow?.wellnessLogsJson as Record<string, WellnessDayLog>) ?? {},
      workouts: (sRow?.workoutsJson as WorkoutEntry[]) ?? [],
      selfCareRoutines:
        Array.isArray(sRow?.selfCareJson) && (sRow.selfCareJson as SelfCareRoutineItem[]).length > 0
          ? (sRow.selfCareJson as SelfCareRoutineItem[])
          : base.selfCareRoutines,
      finance: {
        monthlyBudget: Number(sRow?.monthlyBudget ?? 0),
        transactions: txRows.map(
          (tx): FinanceTransaction => ({
            id: unscopeId(uid, tx.id),
            type: tx.txType as 'income' | 'expense',
            amount: Number(tx.amount),
            date: tx.txDate,
            category: tx.category as FinanceTransaction['category'],
            description: tx.description,
            paymentMethod: tx.paymentMethod as FinanceTransaction['paymentMethod'],
          })
        ),
        savingsGoals: savingsRows.map(
          (sg): SavingsGoal => ({
            id: unscopeId(uid, sg.id),
            title: sg.title,
            targetAmount: Number(sg.targetAmount),
            savedAmount: Number(sg.savedAmount),
            targetDate: sg.targetDate,
          })
        ),
      },
      studyCareer: {
        subjects,
        tasks: studyTasks,
        skills,
        applications,
        futureSelfVision: sRow?.futureSelfVision ?? '',
        pomodoroCompletedCount: sRow?.pomodoroCount ?? 0,
      },
      books: bookRows.map(
        (b): BookItem => ({
          id: unscopeId(uid, b.id),
          title: b.title,
          author: b.author,
          category: b.category,
          status: b.status as BookStatus,
          progress: b.progress,
          rating: b.rating,
          isFavorite: b.isFavorite,
          coverUrl: b.coverUrl ?? undefined,
          notes: b.notes,
          quotes: (b.quotesJson as string[]) ?? [],
        })
      ),
      bucketList: bucketRows.map(
        (item): BucketItem => ({
          id: unscopeId(uid, item.id),
          title: item.title,
          description: item.description,
          category: item.category as BucketCategory,
          imageUrl: item.imageUrl ?? undefined,
          completed: item.completed,
          completedDate: item.completedDate ?? undefined,
        })
      ),
      visionBoards:
        Array.isArray(sRow?.visionBoardsJson) &&
        (sRow.visionBoardsJson as VisionBoardCollection[]).length > 0
          ? (sRow.visionBoardsJson as VisionBoardCollection[])
          : base.visionBoards,
      visionCards: visionRows.map(
        (v): VisionCard => ({
          id: unscopeId(uid, v.id),
          boardId: v.boardId,
          type: v.itemType as 'image' | 'quote',
          imageUrl: v.imageUrl ?? undefined,
          caption: v.caption,
          quote: v.quote ?? undefined,
          category: v.category as VisionCategory,
          x: v.x,
          y: v.y,
          width: v.width,
          height: v.height,
          zIndex: v.zIndex,
        })
      ),
      journalEntries: journalRows.map(
        (j): JournalEntry => ({
          id: unscopeId(uid, j.id),
          title: j.title,
          date: j.entryDate,
          section: j.section as JournalSection,
          mood: j.mood as MoodOption,
          content: j.content,
          photoUrl: j.photoUrl ?? undefined,
          updatedAt: j.updatedAt.toISOString(),
        })
      ),
    };

    return {
      isNewUser,
      version: sRow?.version ?? 1,
      updatedAt: (sRow?.updatedAt ?? new Date()).toISOString(),
      accountCreatedAt: (pRow?.createdAt ?? new Date()).toISOString(),
      data: assembled,
    };
  } catch (error) {
    console.error('loadUserPlanner failed:', error);
    throw new Error('Unable to load your cloud planner data. Please try again.', { cause: error });
  }
}

export async function getUserPlannerVersion(
  uid: string
): Promise<{ version: number; updatedAt: string } | null> {
  try {
    const rows = await db
      .select({ version: userSettings.version, updatedAt: userSettings.updatedAt })
      .from(userSettings)
      .where(eq(userSettings.userId, uid))
      .limit(1);
    if (!rows[0]) return null;
    return {
      version: rows[0].version,
      updatedAt: rows[0].updatedAt.toISOString(),
    };
  } catch (error) {
    console.error('getUserPlannerVersion failed:', error);
    throw new Error('Unable to check sync status.', { cause: error });
  }
}

export async function saveUserPlanner(
  meta: AuthUserMetadata,
  data: PlannerData,
  expectedVersion?: number
): Promise<SavePlannerResult> {
  const { uid } = meta;
  try {
    const now = new Date();
    return await db.transaction(async (tx) => {
      // Ensure profile exists
      await tx
        .insert(profiles)
        .values({
          uid,
          fullName: data.profile.name || meta.displayName || '',
          email: meta.email || '',
          phoneNumber: meta.phoneNumber || '',
          avatarUrl: data.profile.avatarUrl || '',
          bio: data.profile.bio || '',
          authProvider: meta.authProvider || 'google',
          onboardingCompleted: Boolean(data.profile.onboardingCompleted),
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: profiles.uid,
          set: {
            fullName: data.profile.name || '',
            email: meta.email || '',
            phoneNumber: meta.phoneNumber || '',
            avatarUrl: data.profile.avatarUrl || '',
            bio: data.profile.bio || '',
            authProvider: meta.authProvider || 'google',
            onboardingCompleted: Boolean(data.profile.onboardingCompleted),
            updatedAt: now,
          },
        });

      const existingSettings = await tx
        .select({ version: userSettings.version, updatedAt: userSettings.updatedAt })
        .from(userSettings)
        .where(eq(userSettings.userId, uid))
        .limit(1);

      const currentVersion = existingSettings[0]?.version ?? 0;
      if (
        typeof expectedVersion === 'number' &&
        currentVersion > 0 &&
        expectedVersion !== currentVersion
      ) {
        return {
          ok: false as const,
          conflict: true as const,
          serverVersion: currentVersion,
          updatedAt: (existingSettings[0]?.updatedAt ?? now).toISOString(),
        };
      }

      const nextVersion = currentVersion + 1;

      await tx
        .insert(userSettings)
        .values({
          userId: uid,
          plannerYear: data.profile.plannerYear,
          dayStartTime: data.profile.dayStartTime,
          weekStartsOn: data.profile.weekStartsOn,
          currency: data.profile.currency,
          dateFormat: data.profile.dateFormat,
          theme: data.profile.theme,
          notificationsJson: data.profile.notifications,
          activeAffirmationId: data.activeAffirmationId,
          affirmationsJson: data.affirmations,
          wellnessLogsJson: data.wellnessLogs,
          workoutsJson: data.workouts,
          selfCareJson: data.selfCareRoutines,
          monthlyBudget: String(data.finance.monthlyBudget ?? 0),
          futureSelfVision: data.studyCareer.futureSelfVision ?? '',
          pomodoroCount: data.studyCareer.pomodoroCompletedCount ?? 0,
          visionBoardsJson: data.visionBoards,
          version: nextVersion,
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: userSettings.userId,
          set: {
            plannerYear: data.profile.plannerYear,
            dayStartTime: data.profile.dayStartTime,
            weekStartsOn: data.profile.weekStartsOn,
            currency: data.profile.currency,
            dateFormat: data.profile.dateFormat,
            theme: data.profile.theme,
            notificationsJson: data.profile.notifications,
            activeAffirmationId: data.activeAffirmationId,
            affirmationsJson: data.affirmations,
            wellnessLogsJson: data.wellnessLogs,
            workoutsJson: data.workouts,
            selfCareJson: data.selfCareRoutines,
            monthlyBudget: String(data.finance.monthlyBudget ?? 0),
            futureSelfVision: data.studyCareer.futureSelfVision ?? '',
            pomodoroCount: data.studyCareer.pomodoroCompletedCount ?? 0,
            visionBoardsJson: data.visionBoards,
            version: nextVersion,
            updatedAt: now,
          },
        });

      await tx
        .insert(personalNotes)
        .values({
          userId: uid,
          quickNotes: data.quickNotes ?? '',
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: personalNotes.userId,
          set: {
            quickNotes: data.quickNotes ?? '',
            updatedAt: now,
          },
        });

      // Replace user-owned relational child rows cleanly inside the transaction
      // (strictly scoped to eq(table.userId, uid))
      await tx.delete(goals).where(eq(goals.userId, uid));
      if (data.goals.length > 0) {
        await tx.insert(goals).values(
          data.goals.map((g) => ({
            id: scopeId(uid, g.id),
            userId: uid,
            title: g.title,
            description: g.description ?? '',
            category: g.category,
            targetDate: g.targetDate ?? '',
            priority: g.priority ?? 'Medium',
            progress: Math.min(100, Math.max(0, Math.round(g.progress ?? 0))),
            status: g.status ?? 'Not Started',
            notes: g.notes ?? '',
            imageUrl: g.imageUrl ?? null,
            milestonesJson: g.milestones ?? [],
            updatedAt: now,
          }))
        );
      }

      await tx.delete(tasks).where(eq(tasks.userId, uid));
      const taskInserts: (typeof tasks.$inferInsert)[] = [];
      for (const [dateKey, rec] of Object.entries(data.dailyPlans ?? {})) {
        taskInserts.push({
          id: `${uid}::daily::${dateKey}`,
          userId: uid,
          scope: 'daily',
          periodKey: dateKey,
          payloadJson: rec,
          updatedAt: now,
        });
      }
      for (const [monthKey, rec] of Object.entries(data.monthlyPlans ?? {})) {
        taskInserts.push({
          id: `${uid}::monthly::${monthKey}`,
          userId: uid,
          scope: 'monthly',
          periodKey: monthKey,
          payloadJson: rec,
          updatedAt: now,
        });
      }
      if (taskInserts.length > 0) {
        await tx.insert(tasks).values(taskInserts);
      }

      await tx.delete(habitCompletions).where(eq(habitCompletions.userId, uid));
      await tx.delete(habits).where(eq(habits.userId, uid));
      if (data.habits.length > 0) {
        await tx.insert(habits).values(
          data.habits.map((h) => ({
            id: scopeId(uid, h.id),
            userId: uid,
            name: h.name,
            icon: h.icon ?? 'Sparkles',
            category: h.category,
            frequency: h.frequency ?? 'Daily',
            updatedAt: now,
          }))
        );
        const compRows: (typeof habitCompletions.$inferInsert)[] = [];
        for (const h of data.habits) {
          const uniqueDates = Array.from(new Set(h.completedDates ?? []));
          for (const d of uniqueDates) {
            compRows.push({
              userId: uid,
              habitId: scopeId(uid, h.id),
              completedDate: d,
              updatedAt: now,
            });
          }
        }
        if (compRows.length > 0) {
          await tx.insert(habitCompletions).values(compRows);
        }
      }

      await tx.delete(calendarEvents).where(eq(calendarEvents.userId, uid));
      if (data.calendarEvents.length > 0) {
        await tx.insert(calendarEvents).values(
          data.calendarEvents.map((ev) => ({
            id: scopeId(uid, ev.id),
            userId: uid,
            title: ev.title,
            eventDate: ev.date,
            startTime: ev.startTime ?? null,
            endTime: ev.endTime ?? null,
            category: ev.category,
            description: ev.description ?? '',
            updatedAt: now,
          }))
        );
      }

      await tx.delete(journalEntries).where(eq(journalEntries.userId, uid));
      if (data.journalEntries.length > 0) {
        await tx.insert(journalEntries).values(
          data.journalEntries.map((j) => ({
            id: scopeId(uid, j.id),
            userId: uid,
            title: j.title,
            entryDate: j.date,
            section: j.section,
            mood: j.mood,
            content: j.content,
            photoUrl: j.photoUrl ?? null,
            updatedAt: now,
          }))
        );
      }

      await tx.delete(moodEntries).where(eq(moodEntries.userId, uid));
      if (data.moodEntries.length > 0) {
        await tx.insert(moodEntries).values(
          data.moodEntries.map((m) => ({
            id: scopeId(uid, m.id),
            userId: uid,
            entryDate: m.date,
            mood: m.mood,
            note: m.note ?? '',
            updatedAt: now,
          }))
        );
      }

      await tx.delete(financialTransactions).where(eq(financialTransactions.userId, uid));
      if (data.finance.transactions.length > 0) {
        await tx.insert(financialTransactions).values(
          data.finance.transactions.map((t) => ({
            id: scopeId(uid, t.id),
            userId: uid,
            txType: t.type,
            amount: String(t.amount ?? 0),
            txDate: t.date,
            category: t.category,
            description: t.description ?? '',
            paymentMethod: t.paymentMethod ?? 'UPI',
            updatedAt: now,
          }))
        );
      }

      await tx.delete(savingsGoals).where(eq(savingsGoals.userId, uid));
      if (data.finance.savingsGoals.length > 0) {
        await tx.insert(savingsGoals).values(
          data.finance.savingsGoals.map((sg) => ({
            id: scopeId(uid, sg.id),
            userId: uid,
            title: sg.title,
            targetAmount: String(sg.targetAmount ?? 0),
            savedAmount: String(sg.savedAmount ?? 0),
            targetDate: sg.targetDate ?? '',
            updatedAt: now,
          }))
        );
      }

      await tx.delete(studyRecords).where(eq(studyRecords.userId, uid));
      const studyInserts: (typeof studyRecords.$inferInsert)[] = [
        ...(data.studyCareer.subjects ?? []).map((s) => ({
          id: scopeId(uid, `sub:${s.id}`),
          userId: uid,
          recordType: 'subject',
          payloadJson: s,
          updatedAt: now,
        })),
        ...(data.studyCareer.tasks ?? []).map((t) => ({
          id: scopeId(uid, `tsk:${t.id}`),
          userId: uid,
          recordType: 'task',
          payloadJson: t,
          updatedAt: now,
        })),
        ...(data.studyCareer.skills ?? []).map((sk) => ({
          id: scopeId(uid, `skl:${sk.id}`),
          userId: uid,
          recordType: 'skill',
          payloadJson: sk,
          updatedAt: now,
        })),
        ...(data.studyCareer.applications ?? []).map((ap) => ({
          id: scopeId(uid, `app:${ap.id}`),
          userId: uid,
          recordType: 'application',
          payloadJson: ap,
          updatedAt: now,
        })),
      ];
      if (studyInserts.length > 0) {
        await tx.insert(studyRecords).values(studyInserts);
      }

      await tx.delete(readingList).where(eq(readingList.userId, uid));
      if (data.books.length > 0) {
        await tx.insert(readingList).values(
          data.books.map((b) => ({
            id: scopeId(uid, b.id),
            userId: uid,
            title: b.title,
            author: b.author ?? '',
            category: b.category ?? 'General',
            status: b.status ?? 'Want to Read',
            progress: Math.min(100, Math.max(0, Math.round(b.progress ?? 0))),
            rating: Math.min(5, Math.max(0, Math.round(b.rating ?? 0))),
            isFavorite: Boolean(b.isFavorite),
            coverUrl: b.coverUrl ?? null,
            notes: b.notes ?? '',
            quotesJson: b.quotes ?? [],
            updatedAt: now,
          }))
        );
      }

      await tx.delete(bucketList).where(eq(bucketList.userId, uid));
      if (data.bucketList.length > 0) {
        await tx.insert(bucketList).values(
          data.bucketList.map((item) => ({
            id: scopeId(uid, item.id),
            userId: uid,
            title: item.title,
            description: item.description ?? '',
            category: item.category,
            imageUrl: item.imageUrl ?? null,
            completed: Boolean(item.completed),
            completedDate: item.completedDate ?? null,
            updatedAt: now,
          }))
        );
      }

      await tx.delete(visionBoardItems).where(eq(visionBoardItems.userId, uid));
      if (data.visionCards.length > 0) {
        await tx.insert(visionBoardItems).values(
          data.visionCards.map((v) => ({
            id: scopeId(uid, v.id),
            userId: uid,
            boardId: v.boardId,
            itemType: v.type,
            imageUrl: v.imageUrl ?? null,
            caption: v.caption ?? '',
            quote: v.quote ?? null,
            category: v.category,
            x: Math.round(v.x ?? 24),
            y: Math.round(v.y ?? 24),
            width: Math.round(v.width ?? 240),
            height: Math.round(v.height ?? 240),
            zIndex: Math.round(v.zIndex ?? 1),
            updatedAt: now,
          }))
        );
      }

      return { ok: true as const, version: nextVersion, updatedAt: now.toISOString() };
    });
  } catch (error) {
    console.error('saveUserPlanner failed:', error);
    throw new Error('Unable to save changes to your cloud account. Please retry.', {
      cause: error,
    });
  }
}

export async function saveMediaAsset(
  uid: string,
  id: string,
  mimeType: string,
  dataBase64: string,
  byteSize: number
): Promise<string> {
  try {
    const now = new Date();
    // Ensure profile exists before FK insert
    await db
      .insert(profiles)
      .values({ uid, createdAt: now, updatedAt: now })
      .onConflictDoNothing({ target: profiles.uid });

    await db.insert(mediaAssets).values({
      id,
      userId: uid,
      mimeType,
      dataBase64,
      byteSize,
      createdAt: now,
      updatedAt: now,
    });
    return id;
  } catch (error) {
    console.error('saveMediaAsset failed:', error);
    throw new Error('Unable to upload image to cloud storage.', { cause: error });
  }
}

export async function getMediaAssetForUser(uid: string, assetId: string) {
  try {
    const rows = await db
      .select()
      .from(mediaAssets)
      .where(and(eq(mediaAssets.id, assetId), eq(mediaAssets.userId, uid)))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('getMediaAssetForUser failed:', error);
    throw new Error('Unable to fetch image.', { cause: error });
  }
}

export async function deleteUserAccountData(uid: string): Promise<void> {
  try {
    await db.delete(profiles).where(eq(profiles.uid, uid));
  } catch (error) {
    console.error('deleteUserAccountData failed:', error);
    throw new Error('Unable to delete account data from cloud database.', { cause: error });
  }
}
