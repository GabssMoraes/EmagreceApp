import { describe, expect, it } from 'vitest';
import {
  assessInactivity,
  buildFallbackWeeklyPlan,
  calculateRestSeconds,
  evaluateLoadProgression,
  resolveLevelProgress
} from './trainingEngine';
import type { UserProfile } from '../types';

const baseProfile: UserProfile = {
  id: 'default',
  name: 'Gabriel',
  goal: 'hypertrophy',
  daysPerWeek: 4,
  minutesPerWorkout: 60,
  weightKg: 82,
  heightCm: 178,
  age: 26,
  equipment: 'full_gym',
  limitations: '',
  levelId: 'intermediario_1',
  xp: 1800,
  streakDays: 6,
  consistentWeeks: 7,
  lastWorkoutDate: '2026-12-01',
  lastInactivityCheckDate: null,
  readaptationWorkoutsRemaining: 0,
  inactivityRules: {
    reminderDays: 4,
    warningDays: 7,
    regressOneDays: 14,
    regressTwoDays: 28
  },
  createdAt: '2026-10-01T10:00:00Z'
};

describe('trainingEngine', () => {
  it('calculates rest time respecting goal, compound exercises and RPE', () => {
    expect(calculateRestSeconds('hypertrophy', true, 8)).toBe(105);
    expect(calculateRestSeconds('hypertrophy', false, 6)).toBe(60);
    expect(calculateRestSeconds('strength', true, 9)).toBe(225);
  });

  it('requires 2 consecutive top-rep sessions for beginners before increasing load', () => {
    const firstTime = evaluateLoadProgression({
      sets: [
        { setNumber: 1, weightKg: 40, reps: 12, rpe: 7, hadPain: false, completedAt: '' },
        { setNumber: 2, weightKg: 40, reps: 12, rpe: 8, hadPain: false, completedAt: '' }
      ],
      targetRepMin: 8,
      targetRepMax: 12,
      bodyRegion: 'upper',
      isCompound: true,
      equipment: 'machine',
      levelId: 'iniciante_1',
      previousSessionsMetTopReps: 0,
      readaptationWorkoutsRemaining: 0
    });
    expect(firstTime.action).toBe('maintain');

    const secondTime = evaluateLoadProgression({
      sets: [
        { setNumber: 1, weightKg: 40, reps: 12, rpe: 7, hadPain: false, completedAt: '' },
        { setNumber: 2, weightKg: 40, reps: 12, rpe: 8, hadPain: false, completedAt: '' }
      ],
      targetRepMin: 8,
      targetRepMax: 12,
      bodyRegion: 'upper',
      isCompound: true,
      equipment: 'machine',
      levelId: 'iniciante_1',
      previousSessionsMetTopReps: 1,
      readaptationWorkoutsRemaining: 0
    });
    expect(secondTime.action).toBe('increase');
    expect(secondTime.suggestedWeightKg).toBe(42.5);
    expect(secondTime.nextTargetReps).toBe(8);
  });

  it('blocks load increase and suggests decrease when user reports pain', () => {
    const rec = evaluateLoadProgression({
      sets: [
        { setNumber: 1, weightKg: 60, reps: 12, rpe: 7, hadPain: true, completedAt: '' }
      ],
      targetRepMin: 8,
      targetRepMax: 12,
      bodyRegion: 'lower',
      isCompound: true,
      equipment: 'machine',
      levelId: 'intermediario_1',
      previousSessionsMetTopReps: 2,
      readaptationWorkoutsRemaining: 0
    });
    expect(rec.action).toBe('decrease');
    expect(rec.suggestedWeightKg).toBeLessThan(60);
    expect(rec.safetyWarning).toBeTruthy();
  });

  it('regresses level when inactive for 14+ and 28+ days', () => {
    const warning = assessInactivity(baseProfile, '2026-12-09'); // 8 days
    expect(warning.status).toBe('warning');
    expect(warning.newLevelId).toBe('intermediario_1');
    expect(warning.streakReset).toBe(true);

    const regress1 = assessInactivity(baseProfile, '2026-12-16'); // 15 days
    expect(regress1.status).toBe('regressed_1');
    expect(regress1.newLevelId).toBe('iniciante_2');
    expect(regress1.readaptationWorkouts).toBeGreaterThan(0);

    const regress2 = assessInactivity(baseProfile, '2026-12-30'); // 29 days
    expect(regress2.status).toBe('regressed_2');
    expect(regress2.newLevelId).toBe('iniciante_1');
  });

  it('advances level only when both XP and consistent weeks are met', () => {
    expect(resolveLevelProgress('iniciante_1', 700, 1)).toBe('iniciante_1');
    expect(resolveLevelProgress('iniciante_1', 700, 2)).toBe('iniciante_2');
  });

  it('builds a valid local fallback weekly plan matching daysPerWeek', () => {
    const plan = buildFallbackWeeklyPlan(baseProfile);
    expect(plan.days.length).toBe(4);
    expect(plan.days[0].exercises.length).toBeGreaterThanOrEqual(4);
  });
});
