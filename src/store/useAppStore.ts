import { create } from 'zustand';
import {
  DEFAULT_INACTIVITY_RULES,
  db,
  getOrCreateSettings
} from '../db/database';
import {
  assessInactivity,
  buildFallbackNextWorkoutGuidance,
  buildFallbackWeeklyPlan,
  calculateWorkoutXp,
  evaluateLoadProgression,
  getTodayIsoDate,
  resolveLevelProgress
} from '../engine/trainingEngine';
import {
  analyzeNutritionDocumentWithGemini,
  generateDailyMotivationWithGemini,
  generateNextWorkoutGuidanceWithGemini,
  generateWeeklyPlanWithGemini,
  swapExerciseWithGemini
} from '../services/geminiService';
import type {
  AppSettings,
  InactivityAssessment,
  LoggedExercise,
  NextWorkoutGuidance,
  PlannedExercise,
  PlannedWorkoutDay,
  UserProfile,
  WeeklyPlan,
  WorkoutSession
} from '../types';

export type AppTab = 'today' | 'plan' | 'progress' | 'settings';

interface ActiveWorkoutState {
  planDay: PlannedWorkoutDay;
  startedAt: string;
  exercises: LoggedExercise[];
}

export interface WorkoutSummary {
  xpEarned: number;
  leveledUp: boolean;
  guidance: NextWorkoutGuidance;
  guidanceLoading: boolean;
}

// Treino em andamento sobrevive a reload/kill do Safari iOS (PWA é descarregado com frequência)
const ACTIVE_WORKOUT_KEY = 'ironai.activeWorkout';

function persistActiveWorkout(active: ActiveWorkoutState | null) {
  try {
    if (active) localStorage.setItem(ACTIVE_WORKOUT_KEY, JSON.stringify(active));
    else localStorage.removeItem(ACTIVE_WORKOUT_KEY);
  } catch {
    // sem localStorage (ex.: testes/node ou modo privado)
  }
}

function loadActiveWorkout(): ActiveWorkoutState | null {
  try {
    const raw = localStorage.getItem(ACTIVE_WORKOUT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ActiveWorkoutState;
    return parsed?.planDay && Array.isArray(parsed.exercises) && parsed.exercises.length > 0
      ? parsed
      : null;
  } catch {
    return null;
  }
}

let finishInFlight = false;

interface AppState {
  initialized: boolean;
  loading: boolean;
  error: string | null;
  activeTab: AppTab;
  profile: UserProfile | null;
  settings: AppSettings | null;
  currentPlan: WeeklyPlan | null;
  sessions: WorkoutSession[];
  inactivity: InactivityAssessment | null;
  activeWorkout: ActiveWorkoutState | null;
  workoutSummary: WorkoutSummary | null;
  aiBusy: boolean;

  dismissWorkoutSummary: () => void;

  setActiveTab: (tab: AppTab) => void;
  clearError: () => void;
  bootstrap: () => Promise<void>;
  saveOnboarding: (
    data: Pick<
      UserProfile,
      | 'name'
      | 'goal'
      | 'daysPerWeek'
      | 'minutesPerWorkout'
      | 'weightKg'
      | 'heightCm'
      | 'age'
      | 'equipment'
      | 'limitations'
    >,
    geminiApiKey?: string
  ) => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  regenerateWeeklyPlan: (useGemini: boolean) => Promise<void>;
  swapExerciseInPlan: (
    dayId: string,
    exerciseIndex: number,
    reason: string
  ) => Promise<void>;
  refreshDailyMotivation: () => Promise<void>;
  analyzeNutritionDocument: (input: {
    fileName: string;
    mimeType: string;
    base64Data?: string;
    plainText?: string;
  }) => Promise<void>;
  clearNutritionContext: () => Promise<void>;
  startWorkout: (day: PlannedWorkoutDay) => void;
  updateActiveExercises: (exercises: LoggedExercise[]) => void;
  cancelWorkout: () => void;
  finishWorkout: () => Promise<WorkoutSummary | null>;
  getPreviousTopRepStreak: (exerciseId: string) => number;
  getLastWeightForExercise: (exerciseId: string) => number;
}

export const useAppStore = create<AppState>((set, get) => ({
  initialized: false,
  loading: true,
  error: null,
  activeTab: 'today',
  profile: null,
  settings: null,
  currentPlan: null,
  sessions: [],
  inactivity: null,
  activeWorkout: null,
  workoutSummary: null,
  aiBusy: false,

  dismissWorkoutSummary: () => set({ workoutSummary: null, activeTab: 'today' }),
  setActiveTab: (tab) => set({ activeTab: tab }),
  clearError: () => set({ error: null }),

  bootstrap: async () => {
    set({ loading: true, error: null });
    try {
      const [profile, settings, plans, sessions] = await Promise.all([
        db.profile.get('default'),
        getOrCreateSettings(),
        db.weeklyPlans.orderBy('createdAt').reverse().toArray(),
        db.workoutSessions.orderBy('date').reverse().toArray()
      ]);

      let activeProfile = profile ?? null;
      let inactivity: InactivityAssessment | null = null;

      if (activeProfile) {
        const today = getTodayIsoDate();
        inactivity = assessInactivity(activeProfile, today);

        // Aplica penalidade/regressão apenas uma vez por dia
        if (
          activeProfile.lastInactivityCheckDate !== today &&
          (inactivity.xpPenalty > 0 ||
            inactivity.newLevelId !== activeProfile.levelId ||
            inactivity.streakReset)
        ) {
          activeProfile = {
            ...activeProfile,
            levelId: inactivity.newLevelId,
            xp: Math.max(0, activeProfile.xp - inactivity.xpPenalty),
            streakDays: inactivity.streakReset ? 0 : activeProfile.streakDays,
            readaptationWorkoutsRemaining: Math.max(
              activeProfile.readaptationWorkoutsRemaining,
              inactivity.readaptationWorkouts
            ),
            lastInactivityCheckDate: today
          };
          await db.profile.put(activeProfile);
        } else if (activeProfile.lastInactivityCheckDate !== today) {
          activeProfile = { ...activeProfile, lastInactivityCheckDate: today };
          await db.profile.put(activeProfile);
        }
      }

      set({
        initialized: true,
        loading: false,
        profile: activeProfile,
        settings,
        currentPlan: plans[0] ?? null,
        sessions,
        inactivity,
        activeWorkout: activeProfile ? loadActiveWorkout() : null
      });
    } catch (err) {
      set({
        initialized: true,
        loading: false,
        error: err instanceof Error ? err.message : 'Erro ao carregar dados locais.'
      });
    }
  },

  saveOnboarding: async (data, geminiApiKey) => {
    set({ loading: true, error: null });
    try {
      const today = getTodayIsoDate();
      const newProfile: UserProfile = {
        id: 'default',
        ...data,
        levelId: 'iniciante_1',
        xp: 0,
        streakDays: 0,
        consistentWeeks: 0,
        lastWorkoutDate: null,
        lastInactivityCheckDate: today,
        readaptationWorkoutsRemaining: 0,
        inactivityRules: { ...DEFAULT_INACTIVITY_RULES },
        createdAt: new Date().toISOString()
      };

      await db.profile.put(newProfile);

      const settings = await getOrCreateSettings();
      const updatedSettings: AppSettings = {
        ...settings,
        geminiApiKey: geminiApiKey?.trim() ?? settings.geminiApiKey
      };
      await db.settings.put(updatedSettings);

      let plan: WeeklyPlan;
      if (updatedSettings.geminiApiKey) {
        try {
          plan = await generateWeeklyPlanWithGemini(
            updatedSettings.geminiApiKey,
            updatedSettings.geminiModel,
            newProfile,
            []
          );
        } catch {
          plan = buildFallbackWeeklyPlan(newProfile);
        }
      } else {
        plan = buildFallbackWeeklyPlan(newProfile);
      }

      const planId = await db.weeklyPlans.add(plan);
      plan.id = planId;

      const inactivity = assessInactivity(newProfile, today);
      set({
        profile: newProfile,
        settings: updatedSettings,
        currentPlan: plan,
        inactivity,
        loading: false,
        activeTab: 'today'
      });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : 'Erro ao salvar perfil.'
      });
    }
  },

  updateProfile: async (patch) => {
    const current = get().profile;
    if (!current) return;
    const updated: UserProfile = { ...current, ...patch };
    await db.profile.put(updated);
    const inactivity = assessInactivity(updated, getTodayIsoDate());
    set({ profile: updated, inactivity });
  },

  updateSettings: async (patch) => {
    const current = get().settings ?? (await getOrCreateSettings());
    const updated: AppSettings = { ...current, ...patch };
    await db.settings.put(updated);
    set({ settings: updated });
  },

  regenerateWeeklyPlan: async (useGemini) => {
    const { profile, settings, sessions } = get();
    if (!profile) return;
    set({ aiBusy: true, error: null });
    try {
      const plan =
        useGemini && settings?.geminiApiKey
          ? await generateWeeklyPlanWithGemini(
              settings.geminiApiKey,
              settings.geminiModel,
              profile,
              sessions
            )
          : buildFallbackWeeklyPlan(profile);

      const id = await db.weeklyPlans.add(plan);
      plan.id = id;
      set({ currentPlan: plan, aiBusy: false });
    } catch (err) {
      set({
        aiBusy: false,
        error:
          err instanceof Error
            ? err.message
            : 'Falha ao gerar plano com Gemini. Verifique sua chave de API.'
      });
    }
  },

  swapExerciseInPlan: async (dayId, exerciseIndex, reason) => {
    const { profile, settings, currentPlan } = get();
    if (!profile || !currentPlan) return;
    const day = currentPlan.days.find((d) => d.id === dayId);
    const target = day?.exercises[exerciseIndex];
    if (!day || !target) return;

    set({ aiBusy: true, error: null });
    try {
      const replacement: PlannedExercise = await swapExerciseWithGemini(
        settings?.geminiApiKey ?? '',
        settings?.geminiModel ?? 'auto',
        profile,
        target,
        reason
      );

      const updatedDays = currentPlan.days.map((d) => {
        if (d.id !== dayId) return d;
        const nextExercises = [...d.exercises];
        nextExercises[exerciseIndex] = replacement;
        return { ...d, exercises: nextExercises };
      });

      const updatedPlan: WeeklyPlan = { ...currentPlan, days: updatedDays };
      if (updatedPlan.id !== undefined) {
        await db.weeklyPlans.put(updatedPlan);
      }
      set({ currentPlan: updatedPlan, aiBusy: false });
    } catch (err) {
      set({
        aiBusy: false,
        error: err instanceof Error ? err.message : 'Não foi possível trocar o exercício.'
      });
    }
  },

  refreshDailyMotivation: async () => {
    const { profile, settings, inactivity, sessions } = get();
    if (!profile || !settings || !inactivity) return;
    set({ aiBusy: true, error: null });
    try {
      const msg = await generateDailyMotivationWithGemini(
        settings.geminiApiKey,
        settings.geminiModel,
        profile,
        inactivity,
        sessions
      );
      const updated: AppSettings = {
        ...settings,
        lastMotivationMessage: msg,
        lastMotivationDate: getTodayIsoDate()
      };
      await db.settings.put(updated);
      set({ settings: updated, aiBusy: false });
    } catch (err) {
      set({
        aiBusy: false,
        error: err instanceof Error ? err.message : 'Erro ao buscar motivação da IA.'
      });
    }
  },

  analyzeNutritionDocument: async (input) => {
    const { profile, settings } = get();
    if (!profile) return;
    set({ aiBusy: true, error: null });
    try {
      const nutritionContext = await analyzeNutritionDocumentWithGemini(
        settings?.geminiApiKey ?? '',
        settings?.geminiModel ?? 'auto',
        input,
        profile
      );
      const updatedProfile: UserProfile = {
        ...profile,
        nutritionContext
      };
      await db.profile.put(updatedProfile);
      set({ profile: updatedProfile, aiBusy: false });
    } catch (err) {
      set({
        aiBusy: false,
        error:
          err instanceof Error
            ? err.message
            : 'Não foi possível analisar o documento. Tente enviar em PDF, imagem (JPG/PNG) ou texto.'
      });
    }
  },

  clearNutritionContext: async () => {
    const { profile } = get();
    if (!profile) return;
    const updatedProfile: UserProfile = {
      ...profile,
      nutritionContext: null
    };
    await db.profile.put(updatedProfile);
    set({ profile: updatedProfile });
  },

  startWorkout: (day) => {
    const exercises: LoggedExercise[] = day.exercises.map((ex) => ({
      exerciseId: ex.exerciseId,
      name: ex.name,
      muscleGroup: ex.muscleGroup,
      bodyRegion: ex.bodyRegion,
      equipment: ex.equipment,
      isCompound: ex.isCompound,
      targetRepMin: ex.repMin,
      targetRepMax: ex.repMax,
      sets: []
    }));

    if (exercises.length === 0) return;
    const activeWorkout = {
      planDay: day,
      startedAt: new Date().toISOString(),
      exercises
    };
    persistActiveWorkout(activeWorkout);
    set({ activeWorkout, workoutSummary: null });
  },

  updateActiveExercises: (exercises) => {
    const active = get().activeWorkout;
    if (!active) return;
    const next = { ...active, exercises };
    persistActiveWorkout(next);
    set({ activeWorkout: next });
  },

  cancelWorkout: () => {
    persistActiveWorkout(null);
    set({ activeWorkout: null });
  },

  finishWorkout: async () => {
    const { activeWorkout, profile, sessions, currentPlan, settings, getPreviousTopRepStreak } = get();
    if (!activeWorkout || !profile || finishInFlight) return null;
    finishInFlight = true;
    try {

    const completedSets = activeWorkout.exercises.reduce(
      (sum, ex) => sum + ex.sets.length,
      0
    );
    const totalVolumeKg = Math.round(
      activeWorkout.exercises.reduce(
        (sum, ex) =>
          sum + ex.sets.reduce((s, item) => s + item.weightKg * item.reps, 0),
        0
      )
    );

    let hadLoadIncrease = false;
    for (const ex of activeWorkout.exercises) {
      if (ex.sets.length === 0) continue;
      const rec = evaluateLoadProgression({
        sets: ex.sets,
        targetRepMin: ex.targetRepMin,
        targetRepMax: ex.targetRepMax,
        bodyRegion: ex.bodyRegion,
        isCompound: ex.isCompound,
        equipment: ex.equipment,
        levelId: profile.levelId,
        previousSessionsMetTopReps: getPreviousTopRepStreak(ex.exerciseId),
        readaptationWorkoutsRemaining: profile.readaptationWorkoutsRemaining
      });
      if (rec.action === 'increase') hadLoadIncrease = true;
    }

    const today = getTodayIsoDate();
    const isNewDay = profile.lastWorkoutDate !== today;
    const nextStreak = isNewDay ? profile.streakDays + 1 : profile.streakDays;
    const xpEarned = calculateWorkoutXp(completedSets, nextStreak, hadLoadIncrease);

    const session: WorkoutSession = {
      date: today,
      startedAt: activeWorkout.startedAt,
      finishedAt: new Date().toISOString(),
      planDayId: activeWorkout.planDay.id,
      dayLabel: activeWorkout.planDay.dayLabel,
      focus: activeWorkout.planDay.focus,
      exercises: activeWorkout.exercises,
      totalVolumeKg,
      xpEarned,
      wasReadaptation: profile.readaptationWorkoutsRemaining > 0
    };

    const sessionId = await db.workoutSessions.add(session);
    session.id = sessionId;

    const updatedSessions = [session, ...sessions];

    // Conta semanas consistentes (a cada `daysPerWeek` treinos novos concluídos)
    const totalWorkouts = updatedSessions.length;
    const computedConsistentWeeks = Math.max(
      profile.consistentWeeks,
      Math.floor(totalWorkouts / Math.max(2, profile.daysPerWeek))
    );

    const nextXp = profile.xp + xpEarned;
    const nextLevelId = resolveLevelProgress(
      profile.levelId,
      nextXp,
      computedConsistentWeeks
    );
    const leveledUp = nextLevelId !== profile.levelId;

    const nextPlanDay =
      currentPlan && currentPlan.days.length > 0
        ? currentPlan.days[updatedSessions.length % currentPlan.days.length]
        : null;
    const baseGuidance = buildFallbackNextWorkoutGuidance(
      profile,
      session,
      nextPlanDay
    );

    const updatedProfile: UserProfile = {
      ...profile,
      xp: nextXp,
      streakDays: nextStreak,
      consistentWeeks: computedConsistentWeeks,
      levelId: nextLevelId,
      lastWorkoutDate: today,
      lastInactivityCheckDate: today,
      readaptationWorkoutsRemaining: Math.max(
        0,
        profile.readaptationWorkoutsRemaining - 1
      ),
      nextWorkoutGuidance: baseGuidance
    };

    await db.profile.put(updatedProfile);
    const inactivity = assessInactivity(updatedProfile, today);

    const hasGeminiKey = Boolean(settings?.geminiApiKey?.trim());
    const summary: WorkoutSummary = {
      xpEarned,
      leveledUp,
      guidance: baseGuidance,
      guidanceLoading: hasGeminiKey
    };
    persistActiveWorkout(null);
    set({
      profile: updatedProfile,
      sessions: updatedSessions,
      inactivity,
      activeWorkout: null,
      workoutSummary: summary
    });

    if (hasGeminiKey && settings) {
      void generateNextWorkoutGuidanceWithGemini(
        settings.geminiApiKey,
        settings.geminiModel,
        updatedProfile,
        session,
        nextPlanDay,
        baseGuidance
      )
        .then(async (aiGuidance) => {
          const latestProfile = get().profile;
          if (latestProfile) {
            const enrichedProfile: UserProfile = {
              ...latestProfile,
              nextWorkoutGuidance: aiGuidance
            };
            await db.profile.put(enrichedProfile);
            set((state) => ({
              profile: enrichedProfile,
              workoutSummary: state.workoutSummary
                ? { ...state.workoutSummary, guidance: aiGuidance, guidanceLoading: false }
                : null
            }));
          }
        })
        .catch(() => {
          set((state) => ({
            workoutSummary: state.workoutSummary
              ? { ...state.workoutSummary, guidanceLoading: false }
              : null
          }));
        });
    }

    return summary;
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : 'Não foi possível salvar o treino. Tente de novo.'
      });
      return null;
    } finally {
      finishInFlight = false;
    }
  },

  getPreviousTopRepStreak: (exerciseId) => {
    const { sessions } = get();
    let count = 0;
    for (const s of sessions) {
      const found = s.exercises.find((e) => e.exerciseId === exerciseId);
      if (!found || found.sets.length === 0) continue;
      const avgRpe =
        found.sets.reduce((sum, item) => sum + item.rpe, 0) / found.sets.length;
      const allMetMax = found.sets.every((item) => item.reps >= found.targetRepMax);
      if (allMetMax && avgRpe <= 8) {
        count += 1;
      } else {
        break;
      }
    }
    return count;
  },

  getLastWeightForExercise: (exerciseId) => {
    const { sessions } = get();
    for (const s of sessions) {
      const found = s.exercises.find((e) => e.exerciseId === exerciseId);
      if (found && found.sets.length > 0) {
        return Math.max(...found.sets.map((item) => item.weightKg));
      }
    }
    return 0;
  }
}));
