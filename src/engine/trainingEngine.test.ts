import { describe, expect, it } from 'vitest';
import {
  assessInactivity,
  buildCardioPlanForDay,
  buildFallbackNextWorkoutGuidance,
  buildFallbackWeeklyPlan,
  calculateRestSeconds,
  evaluateLoadProgression,
  getPlanCycleStatus,
  getWeeklyProgress,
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
    expect(resolveLevelProgress('iniciante_1', 1600, 2)).toBe('iniciante_1');
    expect(resolveLevelProgress('iniciante_1', 1200, 3)).toBe('iniciante_1');
    expect(resolveLevelProgress('iniciante_1', 1600, 3)).toBe('iniciante_2');
  });

  it('builds a valid local fallback weekly plan matching daysPerWeek', () => {
    const plan = buildFallbackWeeklyPlan(baseProfile);
    expect(plan.days.length).toBe(4);
    expect(plan.days[0].exercises.length).toBeGreaterThanOrEqual(4);
    expect(plan.days[0].cardio?.durationMinutes).toBeGreaterThan(0);

    const legCardio = buildCardioPlanForDay(baseProfile, 'Inferiores — Quadríceps', 0);
    expect(['Bicicleta ergométrica', 'Elíptico']).toContain(legCardio.exercise);
  });

  it('calculates next workout recommended time and no-loss deadline', () => {
    const plan = buildFallbackWeeklyPlan(baseProfile);
    const now = new Date('2026-12-20T17:30:00');
    const guidance = buildFallbackNextWorkoutGuidance(
      baseProfile,
      {
        date: '2026-12-20',
        startedAt: '2026-12-20T16:30:00',
        finishedAt: '2026-12-20T17:30:00',
        planDayId: plan.days[0].id,
        dayLabel: plan.days[0].dayLabel,
        focus: plan.days[0].focus,
        exercises: plan.days[0].exercises.map((e) => ({
          exerciseId: e.exerciseId,
          name: e.name,
          muscleGroup: e.muscleGroup,
          bodyRegion: e.bodyRegion,
          equipment: e.equipment,
          isCompound: e.isCompound,
          targetRepMin: e.repMin,
          targetRepMax: e.repMax,
          sets: [{ setNumber: 1, weightKg: 40, reps: 10, rpe: 8, hadPain: false, completedAt: '' }]
        })),
        totalVolumeKg: 2000,
        xpEarned: 150,
        wasReadaptation: false
      },
      plan.days[1],
      now
    );

    expect(guidance.recommendedLabel).toContain('às 16:30');
    expect(guidance.deadlineLabel).toContain('até 23:59');
    expect(new Date(guidance.deadlineDateTimeIso).getTime()).toBeGreaterThan(
      new Date(guidance.recommendedDateTimeIso).getTime()
    );
  });

  it('tracks Monday-to-Sunday weekly progress against daysPerWeek', () => {
    const now = new Date('2026-12-23T12:00:00'); // quarta-feira
    const summary = getWeeklyProgress(
      [
        {
          date: '2026-12-21',
          startedAt: '',
          finishedAt: '',
          planDayId: 'day-a',
          dayLabel: 'Treino A',
          focus: 'Superiores',
          exercises: [],
          totalVolumeKg: 1000,
          xpEarned: 120,
          wasReadaptation: false
        },
        {
          date: '2026-12-23',
          startedAt: '',
          finishedAt: '',
          planDayId: 'day-b',
          dayLabel: 'Treino B',
          focus: 'Inferiores',
          exercises: [],
          totalVolumeKg: 1500,
          xpEarned: 140,
          wasReadaptation: false
        }
      ],
      4,
      now
    );

    expect(summary.completedCount).toBe(2);
    expect(summary.target).toBe(4);
    expect(summary.days).toHaveLength(7);
    expect(summary.days[0].done).toBe(true); // segunda 21/12
    expect(summary.days[2].isToday).toBe(true); // quarta 23/12
  });

  it('detects when current workout plan cycle should rotate', () => {
    const plan = buildFallbackWeeklyPlan(baseProfile);
    plan.createdAt = '2026-12-01T10:00:00Z';

    const makeSession = (i: number) => ({
      date: `2026-12-${String(i + 2).padStart(2, '0')}`,
      startedAt: `2026-12-${String(i + 2).padStart(2, '0')}T10:00:00Z`,
      finishedAt: `2026-12-${String(i + 2).padStart(2, '0')}T11:00:00Z`,
      planDayId: 'day-a',
      dayLabel: 'Treino A',
      focus: 'Superiores',
      exercises: [],
      totalVolumeKg: 1000,
      xpEarned: 120,
      wasReadaptation: false
    });

    const mid = getPlanCycleStatus(plan, Array.from({ length: 14 }, (_, i) => makeSession(i)), 4);
    expect(mid.targetWorkouts).toBe(16);
    expect(mid.approachingRotation).toBe(true);
    expect(mid.shouldRotate).toBe(false);

    const done = getPlanCycleStatus(plan, Array.from({ length: 16 }, (_, i) => makeSession(i)), 4);
    expect(done.shouldRotate).toBe(true);
    expect(done.remainingWorkouts).toBe(0);
  });
});
