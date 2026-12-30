export type FitnessGoal = 'hypertrophy' | 'fat_loss' | 'strength' | 'conditioning';

export type EquipmentAccess = 'full_gym' | 'home_dumbbells' | 'bodyweight';

export type ExerciseEquipment = 'machine' | 'cable' | 'dumbbell' | 'barbell' | 'bodyweight';

export type BodyRegion = 'upper' | 'lower' | 'core';

export type MuscleGroup =
  | 'peito'
  | 'costas'
  | 'pernas'
  | 'ombros'
  | 'biceps'
  | 'triceps'
  | 'abdomen';

export type TrainingLevelId =
  | 'iniciante_1'
  | 'iniciante_2'
  | 'intermediario_1'
  | 'intermediario_2'
  | 'avancado_1'
  | 'avancado_2';

export interface LevelDefinition {
  id: TrainingLevelId;
  index: number;
  label: string;
  tier: 'Iniciante' | 'Intermediário' | 'Avançado';
  minXp: number;
  minConsistentWeeks: number;
  setsMultiplier: number;
  description: string;
}

export interface InactivityRules {
  reminderDays: number;
  warningDays: number;
  regressOneDays: number;
  regressTwoDays: number;
}

export interface NutritionContext {
  fileName: string;
  uploadedAt: string;
  extractedSummary: string;
  trainingRecommendations: string[];
  nutritionHighlights: string[];
}

export interface NextWorkoutGuidance {
  generatedAt: string;
  source: 'gemini' | 'local';
  nextWorkoutLabel: string;
  recommendedDateTimeIso: string;
  recommendedLabel: string;
  deadlineDateTimeIso: string;
  deadlineLabel: string;
  recoveryHours: number;
  aiReason: string;
}

export interface WeightEntry {
  date: string; // YYYY-MM-DD
  weightKg: number;
}

export interface WeeklyAiReview {
  generatedAt: string;
  source: 'gemini' | 'local';
  highlights: string[];
  adjustment: string;
}

export interface UserProfile {
  id: string; // 'default'
  name: string;
  goal: FitnessGoal;
  daysPerWeek: number; // 2..6
  minutesPerWorkout: number; // 30..120
  weightKg: number;
  weightHistory?: WeightEntry[];
  heightCm: number;
  age: number;
  equipment: EquipmentAccess;
  limitations: string;
  exerciseNotes?: Record<string, string>;
  nutritionContext?: NutritionContext | null;
  nextWorkoutGuidance?: NextWorkoutGuidance | null;
  weeklyAiReview?: WeeklyAiReview | null;
  levelId: TrainingLevelId;
  xp: number;
  streakDays: number;
  consistentWeeks: number;
  lastWorkoutDate: string | null; // YYYY-MM-DD
  lastInactivityCheckDate: string | null; // YYYY-MM-DD
  readaptationWorkoutsRemaining: number;
  inactivityRules: InactivityRules;
  createdAt: string;
}

export interface CatalogExercise {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  bodyRegion: BodyRegion;
  equipment: ExerciseEquipment;
  isCompound: boolean;
  steps: string[];
  commonMistakes: string[];
  youtubeQuery: string;
  customVideoUrl?: string;
}

export interface PlannedExercise {
  exerciseId: string;
  name: string;
  muscleGroup: MuscleGroup;
  bodyRegion: BodyRegion;
  equipment: ExerciseEquipment;
  isCompound: boolean;
  sets: number;
  repMin: number;
  repMax: number;
  restSeconds: number;
  notes?: string;
  steps?: string[];
  commonMistakes?: string[];
  youtubeQuery?: string;
}

export interface CardioPlan {
  exercise: string;
  durationMinutes: number;
  intensity: string;
  when: string;
  howTo: string;
}

export interface PlannedWorkoutDay {
  id: string;
  dayLabel: string; // ex: "Treino A"
  focus: string; // ex: "Peito, Ombros e Tríceps"
  exercises: PlannedExercise[];
  cardio?: CardioPlan;
}

export interface WeeklyPlan {
  id?: number;
  createdAt: string;
  weekStartDate: string; // YYYY-MM-DD
  splitName: string;
  summary: string;
  aiMotivation: string;
  source: 'gemini' | 'local';
  days: PlannedWorkoutDay[];
}

export interface LoggedSet {
  setNumber: number;
  weightKg: number;
  reps: number;
  rpe: number; // 1..10
  hadPain: boolean;
  completedAt: string;
}

export interface LoggedExercise {
  exerciseId: string;
  name: string;
  muscleGroup: MuscleGroup;
  bodyRegion: BodyRegion;
  equipment: ExerciseEquipment;
  isCompound: boolean;
  targetRepMin: number;
  targetRepMax: number;
  sets: LoggedSet[];
}

export interface WorkoutSession {
  id?: number;
  date: string; // YYYY-MM-DD
  startedAt: string;
  finishedAt: string;
  planDayId: string;
  dayLabel: string;
  focus: string;
  exercises: LoggedExercise[];
  totalVolumeKg: number;
  xpEarned: number;
  wasReadaptation: boolean;
  cardioCompleted?: { exercise: string; durationMinutes: number } | null;
  prCount?: number;
}

export interface AppSettings {
  id: string; // 'default'
  geminiApiKey: string;
  geminiModel: string;
  lastMotivationMessage: string;
  lastMotivationDate: string | null;
}

export type LoadRecommendationAction =
  | 'increase'
  | 'maintain'
  | 'decrease'
  | 'readapt';

export interface LoadProgressionRecommendation {
  action: LoadRecommendationAction;
  currentWeightKg: number;
  suggestedWeightKg: number;
  deltaKg: number;
  nextTargetReps: number;
  reason: string;
  safetyWarning?: string;
}

export interface InactivityAssessment {
  daysInactive: number;
  status: 'active' | 'reminder' | 'warning' | 'regressed_1' | 'regressed_2';
  previousLevelId: TrainingLevelId;
  newLevelId: TrainingLevelId;
  xpPenalty: number;
  streakReset: boolean;
  readaptationWorkouts: number;
  message: string;
}
