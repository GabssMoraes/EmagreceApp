import { GoogleGenAI } from '@google/genai';
import { EXERCISE_CATALOG, findCatalogExercise } from '../data/exerciseCatalog';
import {
  buildCardioPlanForDay,
  buildFallbackWeeklyReview,
  calculateRestSeconds,
  getGoalTargets,
  getLevelById,
  getTodayIsoDate,
  getWeeklyProgress
} from '../engine/trainingEngine';
import type {
  CardioPlan,
  InactivityAssessment,
  NextWorkoutGuidance,
  NutritionContext,
  PlannedExercise,
  PlannedWorkoutDay,
  UserProfile,
  WeeklyAiReview,
  WeeklyPlan,
  WorkoutSession
} from '../types';

export const DEFAULT_GEMINI_MODEL = 'auto';

export const GEMINI_MODEL_FALLBACK_CHAIN = [
  'gemini-flash-latest',
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3-flash-preview'
] as const;

export function isLegacyUnsupportedModel(model: string): boolean {
  const m = (model || '').toLowerCase();
  return !m || m === 'auto' || m.includes('2.5') || m.includes('2.0') || m.includes('1.5') || m.includes('1.0');
}

function buildModelQueue(preferredModel: string): string[] {
  const queue: string[] = [];
  if (!isLegacyUnsupportedModel(preferredModel)) {
    queue.push(preferredModel.trim());
  }
  for (const candidate of GEMINI_MODEL_FALLBACK_CHAIN) {
    if (!queue.includes(candidate)) {
      queue.push(candidate);
    }
  }
  return queue;
}

function isApiKeyError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes('api_key_invalid') ||
    msg.includes('api key not valid') ||
    msg.includes('invalid api key') ||
    msg.includes('permission_denied') ||
    msg.includes('401')
  );
}

async function generateContentWithFallback(
  ai: GoogleGenAI,
  preferredModel: string,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
) {
  const queue = buildModelQueue(preferredModel);
  let lastError: unknown = null;

  for (const model of queue) {
    try {
      return await ai.models.generateContent({
        ...params,
        model
      });
    } catch (err) {
      if (isApiKeyError(err)) {
        throw new Error(
          'Chave da API Gemini inválida ou sem permissão. Confira sua chave em Ajustes.'
        );
      }
      lastError = err;
      // Tenta o próximo modelo da cadeia (ex: acabou cota 429, indisponível 503 ou 404)
    }
  }

  throw lastError instanceof Error
    ? new Error(`Todos os modelos Gemini falharam (possível limite de cota atingido): ${lastError.message}`)
    : new Error('Não foi possível conectar à API Gemini no momento.');
}

function extractJsonBlock(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced && fenced[1]) return fenced[1].trim();
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function hydrateExercise(raw: Partial<PlannedExercise>, profile: UserProfile): PlannedExercise {
  const fromCatalog =
    (raw.exerciseId ? findCatalogExercise(raw.exerciseId) : undefined) ??
    (raw.name ? findCatalogExercise(raw.name) : undefined);

  const targets = getGoalTargets(profile.goal);
  const isCompound = raw.isCompound ?? fromCatalog?.isCompound ?? true;

  return {
    exerciseId:
      fromCatalog?.id ??
      raw.exerciseId ??
      (raw.name ?? 'exercicio')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-'),
    name: fromCatalog?.name ?? raw.name ?? 'Exercício Personalizado',
    muscleGroup: fromCatalog?.muscleGroup ?? raw.muscleGroup ?? 'peito',
    bodyRegion: fromCatalog?.bodyRegion ?? raw.bodyRegion ?? 'upper',
    equipment: fromCatalog?.equipment ?? raw.equipment ?? 'machine',
    isCompound,
    sets: Math.max(2, Math.min(5, Number(raw.sets) || targets.baseSets)),
    repMin: Math.max(3, Number(raw.repMin) || targets.repMin),
    repMax: Math.max(6, Number(raw.repMax) || targets.repMax),
    restSeconds:
      Number(raw.restSeconds) || calculateRestSeconds(profile.goal, isCompound, 8),
    notes: raw.notes,
    steps: fromCatalog?.steps ?? raw.steps,
    commonMistakes: fromCatalog?.commonMistakes ?? raw.commonMistakes,
    youtubeQuery:
      fromCatalog?.youtubeQuery ??
      raw.youtubeQuery ??
      `como fazer ${raw.name ?? 'exercicio musculacao'} execucao correta`
  };
}

export async function generateWeeklyPlanWithGemini(
  apiKey: string,
  model: string,
  profile: UserProfile,
  recentSessions: WorkoutSession[],
  previousPlan?: WeeklyPlan | null
): Promise<WeeklyPlan> {
  if (!apiKey.trim()) {
    throw new Error('Adicione sua chave da API Gemini nas Configurações primeiro.');
  }

  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
  const level = getLevelById(profile.levelId);
  const targets = getGoalTargets(profile.goal);

  const catalogList = EXERCISE_CATALOG.map(
    (e) => `- ${e.id} | ${e.name} (${e.muscleGroup}, ${e.equipment})`
  ).join('\n');

  const recentSummary =
    recentSessions.length === 0
      ? 'Nenhum treino registrado ainda (primeira semana).'
      : recentSessions
          .slice(0, 5)
          .map(
            (s) =>
              `${s.date}: ${s.dayLabel} (${s.focus}) - ${s.exercises.length} exercícios, volume ${s.totalVolumeKg} kg`
          )
          .join('\n');

  const nutritionBlock = profile.nutritionContext
    ? `
DOCUMENTO DA NUTRICIONISTA / BIOIMPEDÂNCIA DO ALUNO (MUITO IMPORTANTE — ALINHE O TREINO A ISSO):
- Resumo: ${profile.nutritionContext.extractedSummary}
- Recomendações para o treino: ${profile.nutritionContext.trainingRecommendations.join(' | ')}
- Pontos da dieta/meta: ${profile.nutritionContext.nutritionHighlights.join(' | ')}
`
    : '';

  const previousPlanBlock = previousPlan
    ? `
PLANO ANTERIOR (TROCA DE CICLO — VARIE OS EXERCÍCIOS E ESTÍMULOS PARA EVITAR PLATÔ):
- Divisão anterior: ${previousPlan.splitName}
- Exercícios anteriores: ${previousPlan.days
        .flatMap((d) => d.exercises.map((e) => e.name))
        .slice(0, 18)
        .join(', ')}
`
    : '';

  const prompt = `
Você é um personal trainer experiente, motivador e focado em segurança articular.
Monte um plano semanal de musculação em JSON puro (sem markdown extra) para o aluno abaixo:

PERFIL DO ALUNO:
- Nome: ${profile.name}
- Objetivo: ${targets.label} (${profile.goal})
- Nível atual: ${level.label} (${level.description})
- Dias por semana: ${profile.daysPerWeek}
- Tempo por treino: ${profile.minutesPerWorkout} minutos
- Equipamentos: ${profile.equipment}
- Peso: ${profile.weightKg} kg | Altura: ${profile.heightCm} cm | Idade: ${profile.age} anos
- Lesões/limitações: ${profile.limitations || 'Nenhuma informada'}
- Em semana de readaptação? ${profile.readaptationWorkoutsRemaining > 0 ? 'SIM (use volume moderado e cargas leves)' : 'Não'}
${nutritionBlock}${previousPlanBlock}
HISTÓRICO RECENTE:
${recentSummary}

CATÁLOGO DE EXERCÍCIOS PREFERIDOS (priorize usar exatamente esses "exerciseId" para que o app mostre o vídeo e guia verificado):
${catalogList}

REGRAS OBRIGATÓRIAS:
1. Retorne EXATAMENTE ${profile.daysPerWeek} dias de treino no array "days".
2. Cada dia deve ter entre 4 e 6 exercícios adequados ao tempo de ${profile.minutesPerWorkout} min.
3. Inclua em CADA dia o objeto "cardio" com o melhor exercício aeróbico para aquele dia (ex: bicicleta em dia de perna, esteira inclinada em superiores, respeitando limitações e meta da nutricionista), duração em minutos, intensidade e como fazer em 1 frase prática.
4. Respeite as faixas base (${targets.repMin}-${targets.repMax} reps) ajustando conforme o exercício.
5. Escreva "aiMotivation" em português do Brasil, curto (2 frases), direto e empolgante.
6. Retorne APENAS JSON válido no formato:
{
  "splitName": "ex: ABC ou Upper/Lower",
  "summary": "resumo curto da estratégia da semana",
  "aiMotivation": "mensagem motivadora personalizada",
  "days": [
    {
      "id": "day-a",
      "dayLabel": "Treino A",
      "focus": "Peito, Ombros e Tríceps",
      "exercises": [
        {
          "exerciseId": "supino-reto-maquina",
          "name": "Supino Reto na Máquina",
          "muscleGroup": "peito",
          "bodyRegion": "upper",
          "equipment": "machine",
          "isCompound": true,
          "sets": 3,
          "repMin": 8,
          "repMax": 12,
          "restSeconds": 90,
          "notes": "dica rápida de execução"
        }
      ],
      "cardio": {
        "exercise": "Esteira inclinada",
        "durationMinutes": 20,
        "intensity": "Moderado · Zona 2",
        "when": "Pós-treino",
        "howTo": "Inclinação 6–8%, velocidade 5,0 km/h, sem segurar no painel."
      }
    }
  ]
}
`;

  const response = await generateContentWithFallback(ai, model, {
    contents: prompt,
    config: {
      responseMimeType: 'application/json'
    }
  });

  const text = response.text ?? '';
  const parsed = JSON.parse(extractJsonBlock(text)) as {
    splitName?: string;
    summary?: string;
    aiMotivation?: string;
    days?: PlannedWorkoutDay[];
  };

  if (!parsed.days || !Array.isArray(parsed.days) || parsed.days.length === 0) {
    throw new Error('A IA retornou um formato inesperado. Tente gerar novamente.');
  }

  const days: PlannedWorkoutDay[] = parsed.days.map((day, idx) => {
    const focus = day.focus || 'Treino Geral';
    const fallbackCardio = buildCardioPlanForDay(profile, focus, idx);
    const rawCardio = day.cardio as Partial<CardioPlan> | undefined;
    const cardio: CardioPlan = rawCardio?.exercise
      ? {
          exercise: rawCardio.exercise,
          durationMinutes: Math.max(5, Math.min(60, Number(rawCardio.durationMinutes) || fallbackCardio.durationMinutes)),
          intensity: rawCardio.intensity || fallbackCardio.intensity,
          when: rawCardio.when || 'Pós-treino',
          howTo: rawCardio.howTo || fallbackCardio.howTo
        }
      : fallbackCardio;

    return {
      id: day.id || `day-${idx + 1}`,
      dayLabel: day.dayLabel || `Treino ${String.fromCharCode(65 + idx)}`,
      focus,
      exercises: (day.exercises ?? []).map((ex) => hydrateExercise(ex, profile)),
      cardio
    };
  });

  return {
    createdAt: new Date().toISOString(),
    weekStartDate: getTodayIsoDate(),
    splitName: parsed.splitName || 'Plano Personalizado IA',
    summary: parsed.summary || 'Plano semanal gerado pelo Gemini para o seu objetivo.',
    aiMotivation:
      parsed.aiMotivation ||
      'Bora pra cima! Cada série bem feita hoje te deixa mais perto da sua melhor versão.',
    source: 'gemini',
    days
  };
}

export async function swapExerciseWithGemini(
  apiKey: string,
  model: string,
  profile: UserProfile,
  currentExercise: PlannedExercise,
  reason: string
): Promise<PlannedExercise> {
  if (!apiKey.trim()) {
    // Fallback local inteligente se não houver chave
    const alternatives = EXERCISE_CATALOG.filter(
      (e) => e.muscleGroup === currentExercise.muscleGroup && e.id !== currentExercise.exerciseId
    );
    const pick = alternatives[0];
    if (!pick) return currentExercise;
    return hydrateExercise(
      {
        ...pick,
        sets: currentExercise.sets,
        repMin: currentExercise.repMin,
        repMax: currentExercise.repMax,
        restSeconds: currentExercise.restSeconds
      },
      profile
    );
  }

  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
  const sameMuscleCatalog = EXERCISE_CATALOG.filter(
    (e) => e.muscleGroup === currentExercise.muscleGroup && e.id !== currentExercise.exerciseId
  )
    .map((e) => `- ${e.id} | ${e.name} (${e.equipment})`)
    .join('\n');

  const prompt = `
Substitua o exercício "${currentExercise.name}" (grupo: ${currentExercise.muscleGroup}) por um equivalente seguro.
Motivo da troca: ${reason || 'Máquina ocupada / preferência do aluno'}.
Equipamentos disponíveis: ${profile.equipment}. Limitações: ${profile.limitations || 'Nenhuma'}.
Prefira uma opção desta lista se fizer sentido:
${sameMuscleCatalog || 'Sugira um equivalente clássico de academia.'}

Retorne APENAS JSON:
{
  "exerciseId": "id-do-catalogo-ou-slug",
  "name": "Nome do Exercício",
  "muscleGroup": "${currentExercise.muscleGroup}",
  "bodyRegion": "${currentExercise.bodyRegion}",
  "equipment": "machine|cable|dumbbell|barbell|bodyweight",
  "isCompound": true,
  "sets": ${currentExercise.sets},
  "repMin": ${currentExercise.repMin},
  "repMax": ${currentExercise.repMax},
  "restSeconds": ${currentExercise.restSeconds},
  "notes": "dica rápida",
  "steps": ["passo 1", "passo 2", "passo 3"],
  "commonMistakes": ["erro comum 1"]
}
`;

  const response = await generateContentWithFallback(ai, model, {
    contents: prompt,
    config: { responseMimeType: 'application/json' }
  });

  const parsed = JSON.parse(extractJsonBlock(response.text ?? '')) as Partial<PlannedExercise>;
  return hydrateExercise(parsed, profile);
}

export async function generateDailyMotivationWithGemini(
  apiKey: string,
  model: string,
  profile: UserProfile,
  inactivity: InactivityAssessment,
  recentSessions: WorkoutSession[]
): Promise<string> {
  if (!apiKey.trim()) {
    return inactivity.message;
  }

  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
  const lastSession = recentSessions[0];
  const level = getLevelById(profile.levelId);

  const prompt = `
Escreva UMA mensagem curta de motivação (máximo 2 frases, em português do Brasil, tom de parceiro de treino que cobra com carinho e nunca deixa desistir) para ${profile.name}.
Contexto:
- Nível atual: ${level.label} | XP: ${profile.xp} | Sequência: ${profile.streakDays} dias
- Status de inatividade: ${inactivity.status} (${inactivity.daysInactive} dias sem treinar)
- Último treino: ${lastSession ? `${lastSession.dayLabel} (${lastSession.focus}) em ${lastSession.date}` : 'Ainda não fez o primeiro treino'}
- Objetivo: ${getGoalTargets(profile.goal).label}
${profile.nutritionContext ? `- Meta nutricional/bioimpedância: ${profile.nutritionContext.extractedSummary}` : ''}

Responda apenas com o texto da mensagem, sem aspas nem markdown.
`;

  const response = await generateContentWithFallback(ai, model, {
    contents: prompt
  });

  return (response.text ?? inactivity.message).trim();
}

export async function analyzeNutritionDocumentWithGemini(
  apiKey: string,
  model: string,
  input: {
    fileName: string;
    mimeType: string;
    base64Data?: string;
    plainText?: string;
  },
  profile: UserProfile
): Promise<NutritionContext> {
  if (!apiKey.trim()) {
    throw new Error(
      'Cole sua chave da API Gemini nos Ajustes para que a IA consiga ler o documento da nutricionista.'
    );
  }

  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });

  const instruction = `
Você é um especialista em treinamento esportivo lendo um documento de nutricionista ou exame de bioimpedância do aluno ${profile.name} (objetivo atual: ${getGoalTargets(profile.goal).label}).
Extraia as informações mais relevantes para alinhar o treino de musculação à meta do aluno (ex.: quanto de gordura precisa perder, massa magra a preservar/ganhar, déficit ou superávit calórico, meta de proteína, hidratação, cardio recomendado).

Retorne APENAS JSON válido no formato:
{
  "extractedSummary": "resumo objetivo em 2-3 frases das metas e números principais encontrados no documento",
  "trainingRecommendations": [
    "recomendação prática 1 para o treino (ex: manter compostos pesados para preservar massa magra no déficit)",
    "recomendação prática 2 (ex: adicionar 20 min de cardio moderado pós-treino 3x na semana)"
  ],
  "nutritionHighlights": [
    "ponto-chave 1 da dieta/meta (ex: bater meta de proteína diária)",
    "ponto-chave 2 (ex: hidratação e pré-treino)"
  ]
}
`;

  const contents = input.base64Data
    ? [
        {
          role: 'user' as const,
          parts: [
            { text: instruction },
            {
              inlineData: {
                mimeType: input.mimeType,
                data: input.base64Data
              }
            }
          ]
        }
      ]
    : `${instruction}\n\nTEXTO DO DOCUMENTO:\n${input.plainText ?? ''}`;

  const response = await generateContentWithFallback(ai, model, {
    contents,
    config: {
      responseMimeType: 'application/json'
    }
  });

  const parsed = JSON.parse(extractJsonBlock(response.text ?? '')) as Partial<NutritionContext>;

  return {
    fileName: input.fileName,
    uploadedAt: new Date().toISOString(),
    extractedSummary:
      parsed.extractedSummary ||
      'Documento analisado e conectado ao seu perfil de treino.',
    trainingRecommendations: Array.isArray(parsed.trainingRecommendations)
      ? parsed.trainingRecommendations.slice(0, 5)
      : [],
    nutritionHighlights: Array.isArray(parsed.nutritionHighlights)
      ? parsed.nutritionHighlights.slice(0, 5)
      : []
  };
}

export async function generateNextWorkoutGuidanceWithGemini(
  apiKey: string,
  model: string,
  profile: UserProfile,
  finishedSession: WorkoutSession,
  nextPlanDay: PlannedWorkoutDay | null,
  baseGuidance: NextWorkoutGuidance
): Promise<NextWorkoutGuidance> {
  if (!apiKey.trim()) {
    return baseGuidance;
  }

  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
  const allSets = finishedSession.exercises.flatMap((e) => e.sets);
  const avgRpe =
    allSets.length > 0
      ? (allSets.reduce((sum, s) => sum + s.rpe, 0) / allSets.length).toFixed(1)
      : '7.5';
  const hadPain = allSets.some((s) => s.hadPain);
  const finishedLocal = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(finishedSession.finishedAt));

  const prompt = `
Você é o personal trainer IA do app IronAI. O aluno ${profile.name} acabou de concluir um treino e precisa saber:
1. Qual o MELHOR dia e horário para o próximo treino (considerando recuperação muscular, ritmo circadiano e a meta de ${profile.daysPerWeek}x/semana).
2. Até que dia e horário ele tem de PRAZO LIMITE para treinar sem perder o que treinou (sem destreino / sem perder sequência e XP).

DADOS DO TREINO CONCLUÍDO AGORA (${finishedLocal}):
- Treino: ${finishedSession.dayLabel} (${finishedSession.focus})
- Séries concluídas: ${allSets.length} | Esforço médio (RPE): ${avgRpe}/10 | Sentiu dor: ${hadPain ? 'Sim' : 'Não'}
- Objetivo: ${getGoalTargets(profile.goal).label} | Nível: ${getLevelById(profile.levelId).label}
- Próximo treino do plano: ${nextPlanDay ? `${nextPlanDay.dayLabel} (${nextPlanDay.focus})` : 'Próximo dia da semana'}
- Cálculo base de referência (respeite a data limite máxima para não quebrar a regra de ${profile.inactivityRules.warningDays} dias do app):
  - Melhor momento sugerido: ${baseGuidance.recommendedLabel}
  - Prazo limite sem perdas: ${baseGuidance.deadlineLabel}

Retorne APENAS JSON válido no formato:
{
  "recommendedLabel": "ex: Ter, 22/12 às 18:00 (curto e claro)",
  "deadlineLabel": "ex: Sáb, 26/12 até 23:59 (curto e claro, nunca depois de ${baseGuidance.deadlineLabel})",
  "aiReason": "1 a 2 frases curtas e diretas em português do Brasil explicando por que esse dia/horário é o melhor e por que não passar do prazo limite."
}
`;

  const response = await generateContentWithFallback(ai, model, {
    contents: prompt,
    config: {
      responseMimeType: 'application/json'
    }
  });

  const parsed = JSON.parse(extractJsonBlock(response.text ?? '')) as {
    recommendedLabel?: string;
    deadlineLabel?: string;
    aiReason?: string;
  };

  return {
    ...baseGuidance,
    source: 'gemini',
    recommendedLabel: parsed.recommendedLabel?.trim() || baseGuidance.recommendedLabel,
    deadlineLabel: parsed.deadlineLabel?.trim() || baseGuidance.deadlineLabel,
    aiReason: parsed.aiReason?.trim() || baseGuidance.aiReason
  };
}

export async function generateWeeklyReviewWithGemini(
  apiKey: string,
  model: string,
  profile: UserProfile,
  sessions: WorkoutSession[]
): Promise<WeeklyAiReview> {
  const fallback = buildFallbackWeeklyReview(profile, sessions);
  if (!apiKey.trim()) {
    return fallback;
  }

  const ai = new GoogleGenAI({ apiKey: apiKey.trim() });
  const weekly = getWeeklyProgress(sessions, profile.daysPerWeek);
  const recentText =
    sessions.length === 0
      ? 'Nenhum treino concluído ainda.'
      : sessions
          .slice(0, 8)
          .map(
            (s) =>
              `${s.date}: ${s.dayLabel} (${s.focus}) | vol ${s.totalVolumeKg}kg | PRs ${s.prCount ?? 0} | cardio ${s.cardioCompleted ? `${s.cardioCompleted.durationMinutes}min` : 'não'}`
          )
          .join('\n');

  const weightsText = (profile.weightHistory ?? [])
    .slice(-8)
    .map((w) => `${w.date}: ${w.weightKg}kg`)
    .join(', ');

  const prompt = `
Você é o personal trainer IA do app IronAI fazendo um check-in semanal super objetivo para ${profile.name}.
Dados:
- Objetivo: ${getGoalTargets(profile.goal).label} | Nível: ${getLevelById(profile.levelId).label}
- Meta semanal: ${weekly.completedCount} de ${weekly.target} treinos concluídos esta semana | Sequência: ${profile.streakDays} dias
- Peso recente: ${weightsText || `${profile.weightKg}kg`}
${profile.nutritionContext ? `- Nutricionista: ${profile.nutritionContext.extractedSummary}` : ''}
- Últimos treinos:
${recentText}

Retorne APENAS JSON válido no formato:
{
  "highlights": [
    "ponto positivo ou observação objetiva 1 (curta, 1 linha)",
    "ponto positivo ou observação objetiva 2 (curta, 1 linha)"
  ],
  "adjustment": "1 ajuste prático e direto para aplicar nos próximos treinos (máximo 2 frases)."
}
`;

  const response = await generateContentWithFallback(ai, model, {
    contents: prompt,
    config: { responseMimeType: 'application/json' }
  });

  const parsed = JSON.parse(extractJsonBlock(response.text ?? '')) as {
    highlights?: string[];
    adjustment?: string;
  };

  return {
    generatedAt: new Date().toISOString(),
    source: 'gemini',
    highlights:
      Array.isArray(parsed.highlights) && parsed.highlights.length > 0
        ? parsed.highlights.slice(0, 3)
        : fallback.highlights,
    adjustment: parsed.adjustment?.trim() || fallback.adjustment
  };
}
