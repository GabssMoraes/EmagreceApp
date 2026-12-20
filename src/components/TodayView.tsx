import { useState } from 'react';
import {
  AlertTriangle,
  Flame,
  Play,
  PlayCircle,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trophy
} from 'lucide-react';
import { getLevelById, getNextLevel } from '../engine/trainingEngine';
import { useAppStore } from '../store/useAppStore';
import type { PlannedExercise } from '../types';
import { ExerciseVideoModal } from './ExerciseVideoModal';

export function TodayView() {
  const profile = useAppStore((s) => s.profile);
  const currentPlan = useAppStore((s) => s.currentPlan);
  const sessions = useAppStore((s) => s.sessions);
  const inactivity = useAppStore((s) => s.inactivity);
  const settings = useAppStore((s) => s.settings);
  const aiBusy = useAppStore((s) => s.aiBusy);
  const startWorkout = useAppStore((s) => s.startWorkout);
  const refreshDailyMotivation = useAppStore((s) => s.refreshDailyMotivation);

  const [selectedDayIndex, setSelectedDayIndex] = useState(() => {
    if (!currentPlan || currentPlan.days.length === 0) return 0;
    return sessions.length % currentPlan.days.length;
  });
  const [videoExercise, setVideoExercise] = useState<PlannedExercise | null>(null);

  if (!profile || !currentPlan) return null;

  const level = getLevelById(profile.levelId);
  const nextLevel = getNextLevel(profile.levelId);
  const xpProgress = nextLevel
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(((profile.xp - level.minXp) / (nextLevel.minXp - level.minXp)) * 100)
        )
      )
    : 100;

  const safeIndex = Math.min(selectedDayIndex, currentPlan.days.length - 1);
  const todayWorkout = currentPlan.days[safeIndex];

  const motivationText =
    settings?.lastMotivationMessage ||
    currentPlan.aiMotivation ||
    inactivity?.message ||
    'Bora treinar! Cada série conta.';

  const isWarning =
    inactivity &&
    (inactivity.status === 'warning' ||
      inactivity.status === 'regressed_1' ||
      inactivity.status === 'regressed_2');

  return (
    <div className="space-y-5 pb-28">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-zinc-400">Fala, {profile.name}!</p>
          <h1 className="text-2xl font-bold text-white">Treino de Hoje</h1>
        </div>
        <div className="flex items-center gap-1.5 rounded-full border border-orange-500/30 bg-orange-500/10 px-3 py-1.5 text-sm font-bold text-orange-400">
          <Flame className="h-4 w-4" />
          {profile.streakDays}d
        </div>
      </div>

      {/* Card de Nível */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-zinc-400">Seu nível atual</p>
              <p className="text-base font-bold text-white">{level.label}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold text-emerald-400">{profile.xp} XP</p>
            {nextLevel && (
              <p className="text-[11px] text-zinc-500">
                Próx.: {nextLevel.label} ({nextLevel.minXp} XP)
              </p>
            )}
          </div>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-300 transition-all"
            style={{ width: `${xpProgress}%` }}
          />
        </div>
        {profile.readaptationWorkoutsRemaining > 0 && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              Modo readaptação ativo ({profile.readaptationWorkoutsRemaining} treino(s) restante(s)):
              cargas ~10% mais leves para voltar sem lesão.
            </span>
          </div>
        )}
      </div>

      {/* Alerta de Inatividade / Regressão */}
      {isWarning && inactivity && (
        <div className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" />
            <div>
              <p className="text-sm font-bold text-red-300">
                {inactivity.status === 'warning'
                  ? 'Alerta de perdas por inatividade'
                  : 'Regressão de nível por pausa'}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-red-100/90">
                {inactivity.message}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Motivação da IA */}
      <div className="rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 via-zinc-900 to-zinc-900 p-4">
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-emerald-400">
            <Sparkles className="h-3.5 w-3.5" />
            Coach Gemini
          </div>
          {settings?.geminiApiKey && (
            <button
              onClick={refreshDailyMotivation}
              disabled={aiBusy}
              className="flex items-center gap-1 text-xs text-zinc-400 active:text-white disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${aiBusy ? 'animate-spin' : ''}`} />
              Nova frase
            </button>
          )}
        </div>
        <p className="text-sm leading-relaxed text-zinc-100">{motivationText}</p>
      </div>

      {/* Seletor de Treino do Dia */}
      <div>
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-300">Escolha o treino</h2>
          <span className="text-xs text-zinc-500">{currentPlan.splitName}</span>
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {currentPlan.days.map((day, idx) => (
            <button
              key={day.id}
              onClick={() => setSelectedDayIndex(idx)}
              className={`shrink-0 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                safeIndex === idx
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                  : 'border-zinc-800 bg-zinc-900 text-zinc-400'
              }`}
            >
              {day.dayLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Card do Treino Selecionado */}
      {todayWorkout && (
        <div className="rounded-3xl border border-zinc-800 bg-zinc-900 p-4">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-white">{todayWorkout.dayLabel}</h3>
              <p className="text-xs text-zinc-400">{todayWorkout.focus}</p>
            </div>
            <span className="rounded-full bg-zinc-800 px-2.5 py-1 text-xs text-zinc-300">
              {todayWorkout.exercises.length} exercícios
            </span>
          </div>

          <div className="mb-5 space-y-2.5">
            {todayWorkout.exercises.map((ex, i) => (
              <div
                key={`${ex.exerciseId}-${i}`}
                className="flex items-center justify-between gap-2 rounded-2xl bg-zinc-950/80 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-zinc-100">{ex.name}</p>
                  <p className="text-xs text-zinc-400">
                    {ex.sets} séries × {ex.repMin}–{ex.repMax} reps • descanso {ex.restSeconds}s
                  </p>
                </div>
                <button
                  onClick={() => setVideoExercise(ex)}
                  className="flex shrink-0 items-center gap-1 rounded-xl bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-200 active:scale-95"
                >
                  <PlayCircle className="h-3.5 w-3.5 text-red-400" />
                  Vídeo
                </button>
              </div>
            ))}
          </div>

          <button
            onClick={() => startWorkout(todayWorkout)}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-4 text-base font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 active:scale-[0.98]"
          >
            <Play className="h-5 w-5 fill-current" />
            Começar {todayWorkout.dayLabel}
          </button>
        </div>
      )}

      {videoExercise && (
        <ExerciseVideoModal
          exercise={videoExercise}
          onClose={() => setVideoExercise(null)}
        />
      )}
    </div>
  );
}
