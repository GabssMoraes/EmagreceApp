import Dexie, { type Table } from 'dexie';
import type {
  AppSettings,
  UserProfile,
  WeeklyPlan,
  WorkoutSession
} from '../types';

export class IronAIDatabase extends Dexie {
  profile!: Table<UserProfile, string>;
  weeklyPlans!: Table<WeeklyPlan, number>;
  workoutSessions!: Table<WorkoutSession, number>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('IronAIDatabase');
    this.version(1).stores({
      profile: 'id',
      weeklyPlans: '++id, weekStartDate, createdAt',
      workoutSessions: '++id, date, planDayId',
      settings: 'id'
    });
  }
}

export const db = new IronAIDatabase();

export const DEFAULT_INACTIVITY_RULES = {
  reminderDays: 4,
  warningDays: 7,
  regressOneDays: 14,
  regressTwoDays: 28
};

export async function getOrCreateSettings(): Promise<AppSettings> {
  const existing = await db.settings.get('default');
  if (existing) {
    // Migra automaticamente modelos 2.5 descontinuados para modo automático (último Flash + fallback)
    if (!existing.geminiModel || existing.geminiModel.includes('2.5')) {
      const migrated: AppSettings = { ...existing, geminiModel: 'auto' };
      await db.settings.put(migrated);
      return migrated;
    }
    return existing;
  }
  const fresh: AppSettings = {
    id: 'default',
    geminiApiKey: '',
    geminiModel: 'auto',
    lastMotivationMessage: '',
    lastMotivationDate: null
  };
  await db.settings.put(fresh);
  return fresh;
}

export interface BackupPayload {
  exportedAt: string;
  version: number;
  profile: UserProfile | null;
  weeklyPlans: WeeklyPlan[];
  workoutSessions: WorkoutSession[];
  settings: Omit<AppSettings, 'geminiApiKey'> | null;
}

export async function exportBackupJson(): Promise<string> {
  const [profile, weeklyPlans, workoutSessions, settings] = await Promise.all([
    db.profile.get('default'),
    db.weeklyPlans.toArray(),
    db.workoutSessions.toArray(),
    db.settings.get('default')
  ]);

  const payload: BackupPayload = {
    exportedAt: new Date().toISOString(),
    version: 1,
    profile: profile ?? null,
    weeklyPlans,
    workoutSessions,
    settings: settings
      ? {
          id: settings.id,
          geminiModel: settings.geminiModel,
          lastMotivationMessage: settings.lastMotivationMessage,
          lastMotivationDate: settings.lastMotivationDate
        }
      : null
  };

  return JSON.stringify(payload, null, 2);
}

export async function importBackupJson(rawJson: string): Promise<void> {
  const parsed = JSON.parse(rawJson) as BackupPayload;
  if (!parsed || parsed.version !== 1) {
    throw new Error('Arquivo de backup inválido ou incompatível.');
  }

  await db.transaction('rw', db.profile, db.weeklyPlans, db.workoutSessions, db.settings, async () => {
    if (parsed.profile) {
      await db.profile.put(parsed.profile);
    }
    if (Array.isArray(parsed.weeklyPlans)) {
      await db.weeklyPlans.clear();
      await db.weeklyPlans.bulkPut(parsed.weeklyPlans);
    }
    if (Array.isArray(parsed.workoutSessions)) {
      await db.workoutSessions.clear();
      await db.workoutSessions.bulkPut(parsed.workoutSessions);
    }
    if (parsed.settings) {
      const current = await db.settings.get('default');
      await db.settings.put({
        ...parsed.settings,
        geminiApiKey: current?.geminiApiKey ?? ''
      });
    }
  });
}
