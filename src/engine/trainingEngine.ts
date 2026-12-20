import { EXERCISE_CATALOG } from '../data/exerciseCatalog';
import type {
  BodyRegion,
  ExerciseEquipment,
  FitnessGoal,
  InactivityAssessment,
  LevelDefinition,
  LoadProgressionRecommendation,
  LoggedSet,
  PlannedExercise,
  PlannedWorkoutDay,
  TrainingLevelId,
  UserProfile,
  WeeklyPlan
} from '../types';

export const LEVELS: LevelDefinition[] = [
  {
    id: 'iniciante_1',
    index: 0,
    label: 'Iniciante I',
    tier: 'Iniciante',
    minXp: 0,
    minConsistentWeeks: 0,
    setsMultiplier: 0.85,
    description: 'Foco em aprender a técnica, criar o hábito e adaptar articulações.'
  },
  {
    id: 'iniciante_2',
    index: 1,
    label: 'Iniciante II',
    tier: 'Iniciante',
    minXp: 600,
    minConsistentWeeks: 2,
    setsMultiplier: 1,
    description: 'Base construída! Hora de evoluir cargas com segurança e regularidade.'
  },
  {
    id: 'intermediario_1',
    index: 2,
    label: 'Intermediário I',
    tier: 'Intermediário',
    minXp: 1600,
    minConsistentWeeks: 6,
    setsMultiplier: 1.05,
    description: 'Mais volume semanal e controle fino de esforço (RPE) em cada série.'
  },
  {
    id: 'intermediario_2',
    index: 3,
    label: 'Intermediário II',
    tier: 'Intermediário',
    minXp: 3200,
    minConsistentWeeks: 12,
    setsMultiplier: 1.15,
    description: 'Treinos sólidos, alta consistência e progressão estruturada.'
  },
  {
    id: 'avancado_1',
    index: 4,
    label: 'Avançado I',
    tier: 'Avançado',
    minXp: 5500,
    minConsistentWeeks: 20,
    setsMultiplier: 1.25,
    description: 'Alto volume, domínio técnico e uso pontual de técnicas avançadas.'
  },
  {
    id: 'avancado_2',
    index: 5,
    label: 'Avançado II',
    tier: 'Avançado',
    minXp: 8500,
    minConsistentWeeks: 30,
    setsMultiplier: 1.35,
    description: 'Nível máximo: disciplina de atleta, foco total em performance e longevidade.'
  }
];

export function getLevelById(levelId: TrainingLevelId): LevelDefinition {
  return LEVELS.find((l) => l.id === levelId) ?? LEVELS[0];
}

export function getNextLevel(levelId: TrainingLevelId): LevelDefinition | null {
  const current = getLevelById(levelId);
  return LEVELS[current.index + 1] ?? null;
}

export function resolveLevelProgress(
  currentLevelId: TrainingLevelId,
  xp: number,
  consistentWeeks: number
): TrainingLevelId {
  const current = getLevelById(currentLevelId);
  let target = current;

  for (let i = current.index + 1; i < LEVELS.length; i++) {
    const candidate = LEVELS[i];
    if (xp >= candidate.minXp && consistentWeeks >= candidate.minConsistentWeeks) {
      target = candidate;
    } else {
      break;
    }
  }

  return target.id;
}

export interface GoalTargets {
  repMin: number;
  repMax: number;
  restSeconds: number;
  baseSets: number;
  label: string;
}

export function getGoalTargets(goal: FitnessGoal): GoalTargets {
  switch (goal) {
    case 'strength':
      return {
        repMin: 4,
        repMax: 6,
        restSeconds: 180,
        baseSets: 4,
        label: 'Força'
      };
    case 'hypertrophy':
      return {
        repMin: 8,
        repMax: 12,
        restSeconds: 90,
        baseSets: 3,
        label: 'Hipertrofia'
      };
    case 'fat_loss':
      return {
        repMin: 12,
        repMax: 15,
        restSeconds: 60,
        baseSets: 3,
        label: 'Emagrecimento & Definição'
      };
    case 'conditioning':
      return {
        repMin: 12,
        repMax: 18,
        restSeconds: 45,
        baseSets: 3,
        label: 'Condicionamento'
      };
  }
}

export function calculateRestSeconds(
  goal: FitnessGoal,
  isCompound: boolean,
  rpe: number
): number {
  const base = getGoalTargets(goal).restSeconds;
  let adjusted = base;

  if (isCompound) {
    adjusted += 15;
  } else {
    adjusted -= 15;
  }

  if (rpe >= 9) {
    adjusted += 30;
  } else if (rpe <= 6) {
    adjusted -= 15;
  }

  return Math.max(30, Math.min(240, Math.round(adjusted / 5) * 5));
}

function roundToPracticalStep(weightKg: number, equipment: ExerciseEquipment): number {
  if (equipment === 'bodyweight') return 0;
  const step = equipment === 'dumbbell' ? 1 : 2.5;
  return Math.max(step, Math.round(weightKg / step) * step);
}

export interface LoadProgressionInput {
  sets: LoggedSet[];
  targetRepMin: number;
  targetRepMax: number;
  bodyRegion: BodyRegion;
  isCompound: boolean;
  equipment: ExerciseEquipment;
  levelId: TrainingLevelId;
  previousSessionsMetTopReps: number; // quantos treinos anteriores seguidos já bateram o critério
  readaptationWorkoutsRemaining: number;
}

export function evaluateLoadProgression(
  input: LoadProgressionInput
): LoadProgressionRecommendation {
  const {
    sets,
    targetRepMin,
    targetRepMax,
    bodyRegion,
    isCompound,
    equipment,
    levelId,
    previousSessionsMetTopReps,
    readaptationWorkoutsRemaining
  } = input;

  if (sets.length === 0) {
    return {
      action: 'maintain',
      currentWeightKg: 0,
      suggestedWeightKg: 0,
      deltaKg: 0,
      nextTargetReps: targetRepMin,
      reason: 'Registre suas séries para receber a recomendação de carga.'
    };
  }

  const workingWeight = Math.max(...sets.map((s) => s.weightKg));
  const avgRpe = sets.reduce((sum, s) => sum + s.rpe, 0) / sets.length;
  const anyPain = sets.some((s) => s.hadPain);
  const allMetMin = sets.every((s) => s.reps >= targetRepMin);
  const allMetMax = sets.every((s) => s.reps >= targetRepMax);
  const avgReps = Math.round(sets.reduce((sum, s) => sum + s.reps, 0) / sets.length);

  if (anyPain) {
    const reduced = roundToPracticalStep(workingWeight * 0.9, equipment);
    return {
      action: 'decrease',
      currentWeightKg: workingWeight,
      suggestedWeightKg: reduced,
      deltaKg: Number((reduced - workingWeight).toFixed(1)),
      nextTargetReps: targetRepMin,
      reason: 'Você marcou desconforto/dor neste exercício. Priorize a articulação e a técnica.',
      safetyWarning:
        'Aumento bloqueado por segurança. Reduza ~10% da carga ou troque o exercício se a dor persistir.'
    };
  }

  if (readaptationWorkoutsRemaining > 0) {
    const readaptWeight = roundToPracticalStep(workingWeight * 0.9, equipment);
    return {
      action: 'readapt',
      currentWeightKg: workingWeight,
      suggestedWeightKg: readaptWeight,
      deltaKg: Number((readaptWeight - workingWeight).toFixed(1)),
      nextTargetReps: targetRepMin,
      reason:
        'Você está em semana de readaptação após pausa. Mantenha carga controlada para reacordar tendões e músculos sem lesão.'
    };
  }

  if (equipment === 'bodyweight') {
    if (allMetMax && avgRpe <= 8) {
      return {
        action: 'increase',
        currentWeightKg: 0,
        suggestedWeightKg: 0,
        deltaKg: 0,
        nextTargetReps: targetRepMax + 2,
        reason:
          'Você dominou o peso corporal! Aumente a dificuldade (descida mais lenta em 3s ou +2 reps).'
      };
    }
    return {
      action: 'maintain',
      currentWeightKg: 0,
      suggestedWeightKg: 0,
      deltaKg: 0,
      nextTargetReps: Math.min(targetRepMax, avgReps + 1),
      reason: 'Continue aprimorando a técnica e buscando mais repetições limpas.'
    };
  }

  if (!allMetMin || avgRpe >= 9.5) {
    const shouldReduce = !allMetMin && avgRpe >= 9;
    const suggested = shouldReduce
      ? roundToPracticalStep(workingWeight * 0.95, equipment)
      : workingWeight;
    return {
      action: shouldReduce ? 'decrease' : 'maintain',
      currentWeightKg: workingWeight,
      suggestedWeightKg: suggested,
      deltaKg: Number((suggested - workingWeight).toFixed(1)),
      nextTargetReps: targetRepMin,
      reason: shouldReduce
        ? 'A carga ficou muito pesada para a faixa alvo. Reduza levemente (~5%) para executar com postura limpa.'
        : 'Esforço no limite. Mantenha essa carga até conseguir fazer todas as séries dentro da faixa alvo com controle.',
      safetyWarning: 'Evite subir carga quando a técnica começar a falhar (RPE ≥ 9,5).'
    };
  }

  const isBeginner = levelId === 'iniciante_1' || levelId === 'iniciante_2';
  const neededConsecutive = isBeginner ? 2 : 1;
  const totalConsecutive = allMetMax && avgRpe <= 8 ? previousSessionsMetTopReps + 1 : 0;

  if (allMetMax && avgRpe <= 8) {
    if (totalConsecutive < neededConsecutive) {
      return {
        action: 'maintain',
        currentWeightKg: workingWeight,
        suggestedWeightKg: workingWeight,
        deltaKg: 0,
        nextTargetReps: targetRepMax,
        reason:
          'Excelente! Você bateu o topo das repetições com boa folga. Repita esse desempenho em mais 1 treino para liberar o aumento de carga com segurança.'
      };
    }

    // Cálculo de incremento seguro (anti-lesão): teto de 10%
    let rawDelta: number;
    if (bodyRegion === 'lower') {
      rawDelta = isCompound ? Math.min(10, Math.max(5, workingWeight * 0.05)) : Math.min(5, Math.max(2.5, workingWeight * 0.05));
    } else if (isCompound) {
      rawDelta = Math.min(5, Math.max(2.5, workingWeight * 0.05));
    } else {
      rawDelta = Math.min(2.5, Math.max(1, workingWeight * 0.04));
    }

    const maxSafeDelta = Math.max(1, workingWeight * 0.1);
    const clampedDelta = Math.min(rawDelta, maxSafeDelta);
    let suggested = roundToPracticalStep(workingWeight + clampedDelta, equipment);

    if (suggested <= workingWeight) {
      suggested = workingWeight + (equipment === 'dumbbell' ? 1 : 2.5);
    }

    const actualDelta = Number((suggested - workingWeight).toFixed(1));

    return {
      action: 'increase',
      currentWeightKg: workingWeight,
      suggestedWeightKg: suggested,
      deltaKg: actualDelta,
      nextTargetReps: targetRepMin,
      reason: `Hora de subir a carga! Aumente +${actualDelta} kg (para ${suggested} kg) e volte a mirar ${targetRepMin} reps com técnica limpa.`
    };
  }

  const nextReps = Math.min(targetRepMax, Math.max(targetRepMin, avgReps + 1));
  return {
    action: 'maintain',
    currentWeightKg: workingWeight,
    suggestedWeightKg: workingWeight,
    deltaKg: 0,
    nextTargetReps: nextReps,
    reason: `Mantenha ${workingWeight} kg no próximo treino e tente alcançar ${nextReps} reps por série com boa forma.`
  };
}

export function daysBetweenDates(dateA: string, dateB: string): number {
  const a = new Date(`${dateA}T00:00:00`);
  const b = new Date(`${dateB}T00:00:00`);
  const diffMs = b.getTime() - a.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function getTodayIsoDate(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function assessInactivity(
  profile: UserProfile,
  todayIso: string
): InactivityAssessment {
  const currentLevel = getLevelById(profile.levelId);

  if (!profile.lastWorkoutDate) {
    return {
      daysInactive: 0,
      status: 'active',
      previousLevelId: profile.levelId,
      newLevelId: profile.levelId,
      xpPenalty: 0,
      streakReset: false,
      readaptationWorkouts: 0,
      message: 'Tudo pronto para o seu primeiro treino! O primeiro passo é o mais importante.'
    };
  }

  const daysInactive = daysBetweenDates(profile.lastWorkoutDate, todayIso);
  const rules = profile.inactivityRules;

  if (daysInactive >= rules.regressTwoDays) {
    const newIndex = Math.max(0, currentLevel.index - 2);
    const newLevel = LEVELS[newIndex];
    const xpPenalty = Math.min(profile.xp, 350);
    return {
      daysInactive,
      status: 'regressed_2',
      previousLevelId: profile.levelId,
      newLevelId: newLevel.id,
      xpPenalty,
      streakReset: true,
      readaptationWorkouts: Math.max(2, profile.daysPerWeek),
      message: `Faz ${daysInactive} dias desde seu último treino. Houve destreino e você regrediu para ${newLevel.label}. Sem culpa: vamos fazer 1 semana de readaptação com cargas leves para recuperar rápido e sem lesão!`
    };
  }

  if (daysInactive >= rules.regressOneDays) {
    const newIndex = Math.max(0, currentLevel.index - 1);
    const newLevel = LEVELS[newIndex];
    const xpPenalty = Math.min(profile.xp, 180);
    return {
      daysInactive,
      status: 'regressed_1',
      previousLevelId: profile.levelId,
      newLevelId: newLevel.id,
      xpPenalty,
      streakReset: true,
      readaptationWorkouts: 2,
      message: `Você ficou ${daysInactive} dias sem treinar e teve perdas de condicionamento — seu nível caiu para ${newLevel.label}. Bora voltar hoje com cargas ~10% mais leves que a memória muscular recupera rapidinho!`
    };
  }

  if (daysInactive >= rules.warningDays) {
    const xpPenalty = Math.min(profile.xp, 75);
    return {
      daysInactive,
      status: 'warning',
      previousLevelId: profile.levelId,
      newLevelId: profile.levelId,
      xpPenalty,
      streakReset: true,
      readaptationWorkouts: 0,
      message: `Atenção: ${daysInactive} dias parado! Você já está começando a ter perdas e sua sequência foi zerada. Treine hoje para evitar cair de nível.`
    };
  }

  if (daysInactive >= rules.reminderDays) {
    return {
      daysInactive,
      status: 'reminder',
      previousLevelId: profile.levelId,
      newLevelId: profile.levelId,
      xpPenalty: 0,
      streakReset: false,
      readaptationWorkouts: 0,
      message: `Já faz ${daysInactive} dias do último treino. Bora aparecer na academia hoje e proteger seu progresso!`
    };
  }

  return {
    daysInactive,
    status: 'active',
    previousLevelId: profile.levelId,
    newLevelId: profile.levelId,
    xpPenalty: 0,
    streakReset: false,
    readaptationWorkouts: 0,
    message: 'Ritmo excelente! Continue consistente que o resultado vem.'
  };
}

export function calculateWorkoutXp(
  completedSetsCount: number,
  streakDays: number,
  hadLoadIncrease: boolean
): number {
  const baseXp = 100;
  const setsXp = Math.min(80, completedSetsCount * 4);
  const streakBonus = Math.min(60, streakDays * 5);
  const prBonus = hadLoadIncrease ? 35 : 0;
  return baseXp + setsXp + streakBonus + prBonus;
}

function toPlannedExercise(
  catalogId: string,
  goal: FitnessGoal,
  levelId: TrainingLevelId
): PlannedExercise {
  const item =
    EXERCISE_CATALOG.find((e) => e.id === catalogId) ?? EXERCISE_CATALOG[0];
  const targets = getGoalTargets(goal);
  const level = getLevelById(levelId);
  const sets = Math.max(2, Math.min(5, Math.round(targets.baseSets * level.setsMultiplier)));
  const restSeconds = calculateRestSeconds(goal, item.isCompound, 8);

  return {
    exerciseId: item.id,
    name: item.name,
    muscleGroup: item.muscleGroup,
    bodyRegion: item.bodyRegion,
    equipment: item.equipment,
    isCompound: item.isCompound,
    sets,
    repMin: targets.repMin,
    repMax: targets.repMax,
    restSeconds,
    steps: item.steps,
    commonMistakes: item.commonMistakes,
    youtubeQuery: item.youtubeQuery
  };
}

export function buildFallbackWeeklyPlan(profile: UserProfile): WeeklyPlan {
  const { goal, levelId, daysPerWeek, equipment } = profile;

  const isHome = equipment === 'home_dumbbells' || equipment === 'bodyweight';

  const chestIds = isHome
    ? ['flexao-bracos', 'supino-inclinado-halteres']
    : ['supino-reto-maquina', 'supino-inclinado-halteres', 'crucifixo-maquina'];

  const backIds = isHome
    ? ['remada-unilateral-halter']
    : ['puxada-frontal-polia', 'remada-sentada-maquina', 'remada-unilateral-halter'];

  const legIds = isHome
    ? ['agachamento-goblet', 'panturrilha-maquina']
    : ['leg-press-45', 'agachamento-goblet', 'cadeira-extensora', 'mesa-flexora', 'panturrilha-maquina'];

  const shoulderIds = ['desenvolvimento-halteres', 'elevacao-lateral-halteres'];
  const armsIds = isHome
    ? ['rosca-direta-halteres', 'triceps-frances-halter']
    : ['rosca-direta-halteres', 'rosca-martelo-halteres', 'triceps-corda-polia', 'triceps-frances-halter'];
  const absIds = ['prancha-isometrica', 'abdominal-infra-chao'];

  let days: PlannedWorkoutDay[] = [];
  let splitName = 'Full Body';

  if (daysPerWeek <= 3) {
    splitName = daysPerWeek === 3 ? 'ABC (Empurrar / Puxar / Pernas)' : 'Full Body (Corpo Todo)';
    if (daysPerWeek === 3) {
      days = [
        {
          id: 'day-a',
          dayLabel: 'Treino A',
          focus: 'Peito, Ombros e Tríceps',
          exercises: [
            ...chestIds.slice(0, 2),
            ...shoulderIds,
            armsIds[armsIds.length - 1]
          ].map((id) => toPlannedExercise(id, goal, levelId))
        },
        {
          id: 'day-b',
          dayLabel: 'Treino B',
          focus: 'Costas, Bíceps e Abdômen',
          exercises: [
            ...backIds.slice(0, 2),
            armsIds[0],
            absIds[0]
          ].map((id) => toPlannedExercise(id, goal, levelId))
        },
        {
          id: 'day-c',
          dayLabel: 'Treino C',
          focus: 'Pernas Completo e Abdômen',
          exercises: [
            ...legIds.slice(0, 4),
            absIds[1]
          ].map((id) => toPlannedExercise(id, goal, levelId))
        }
      ];
    } else {
      days = [
        {
          id: 'day-a',
          dayLabel: 'Treino A',
          focus: 'Corpo Todo — Foco Força Base',
          exercises: [
            chestIds[0],
            backIds[0],
            legIds[0],
            shoulderIds[0],
            absIds[0]
          ].map((id) => toPlannedExercise(id, goal, levelId))
        },
        {
          id: 'day-b',
          dayLabel: 'Treino B',
          focus: 'Corpo Todo — Variação & Core',
          exercises: [
            chestIds[chestIds.length - 1],
            backIds[backIds.length - 1],
            legIds[Math.min(1, legIds.length - 1)],
            armsIds[0],
            armsIds[armsIds.length - 1]
          ].map((id) => toPlannedExercise(id, goal, levelId))
        }
      ];
    }
  } else {
    splitName = 'Upper / Lower (Superior e Inferior)';
    days = [
      {
        id: 'day-a',
        dayLabel: 'Treino A',
        focus: 'Superiores — Peito e Costas',
        exercises: [
          chestIds[0],
          backIds[0],
          chestIds[1] ?? chestIds[0],
          shoulderIds[1],
          armsIds[armsIds.length - 1]
        ].map((id) => toPlannedExercise(id, goal, levelId))
      },
      {
        id: 'day-b',
        dayLabel: 'Treino B',
        focus: 'Inferiores — Quadríceps e Core',
        exercises: [
          legIds[0],
          legIds[1] ?? legIds[0],
          legIds[2] ?? legIds[0],
          absIds[0]
        ].map((id) => toPlannedExercise(id, goal, levelId))
      },
      {
        id: 'day-c',
        dayLabel: 'Treino C',
        focus: 'Superiores — Ombros, Costas e Braços',
        exercises: [
          backIds[1] ?? backIds[0],
          shoulderIds[0],
          chestIds[2] ?? chestIds[0],
          armsIds[0],
          armsIds[armsIds.length - 1]
        ].map((id) => toPlannedExercise(id, goal, levelId))
      },
      {
        id: 'day-d',
        dayLabel: 'Treino D',
        focus: 'Inferiores — Posterior, Panturrilha e Abdômen',
        exercises: [
          legIds[3] ?? legIds[0],
          legIds[1] ?? legIds[0],
          legIds[4] ?? legIds[legIds.length - 1],
          absIds[1]
        ].map((id) => toPlannedExercise(id, goal, levelId))
      }
    ];

    if (daysPerWeek >= 5) {
      days.push({
        id: 'day-e',
        dayLabel: 'Treino E',
        focus: 'Pontos Fracos — Braços, Ombros e Core',
        exercises: [
          shoulderIds[1],
          armsIds[0],
          armsIds[armsIds.length - 1],
          absIds[0],
          absIds[1]
        ].map((id) => toPlannedExercise(id, goal, levelId))
      });
    }
  }

  return {
    createdAt: new Date().toISOString(),
    weekStartDate: getTodayIsoDate(),
    splitName,
    summary: `Plano ${splitName} montado para ${getGoalTargets(goal).label} no nível ${getLevelById(levelId).label}.`,
    aiMotivation:
      'Consistência vence intensidade isolada. Foque na técnica limpa hoje e deixe o app guiar suas cargas!',
    source: 'local',
    days
  };
}
