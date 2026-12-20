import { useState } from 'react';
import { PlayCircle, RefreshCw, Repeat, Sparkles } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import type { PlannedExercise } from '../types';
import { ExerciseVideoModal } from './ExerciseVideoModal';
import { NutritionDocCard } from './NutritionDocCard';

export function PlanView() {
  const currentPlan = useAppStore((s) => s.currentPlan);
  const settings = useAppStore((s) => s.settings);
  const aiBusy = useAppStore((s) => s.aiBusy);
  const regenerateWeeklyPlan = useAppStore((s) => s.regenerateWeeklyPlan);
  const swapExerciseInPlan = useAppStore((s) => s.swapExerciseInPlan);

  const [videoExercise, setVideoExercise] = useState<PlannedExercise | null>(null);

  if (!currentPlan) return null;

  const hasApiKey = Boolean(settings?.geminiApiKey);

  const handleSwap = async (dayId: string, idx: number, name: string) => {
    const reason = window.prompt(
      `Por que quer trocar "${name}"? (ex: máquina ocupada, desconforto no ombro)`,
      'Máquina ocupada'
    );
    if (reason === null) return;
    await swapExerciseInPlan(dayId, idx, reason);
  };

  return (
    <div className="space-y-5 pb-28">
      <div>
        <h1 className="text-2xl font-bold text-white">Plano da Semana</h1>
        <p className="mt-1 text-xs text-zinc-400">{currentPlan.summary}</p>
      </div>

      <div className="flex gap-2">
        <button
          onClick={() => regenerateWeeklyPlan(true)}
          disabled={aiBusy || !hasApiKey}
          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-xs font-bold text-zinc-950 active:scale-[0.98] disabled:opacity-40"
        >
          <Sparkles className={`h-4 w-4 ${aiBusy ? 'animate-spin' : ''}`} />
          {aiBusy ? 'Gerando...' : 'Gerar com Gemini'}
        </button>
        <button
          onClick={() => regenerateWeeklyPlan(false)}
          disabled={aiBusy}
          className="flex items-center justify-center gap-1.5 rounded-2xl border border-zinc-700 bg-zinc-900 px-3.5 py-3 text-xs font-semibold text-zinc-200 active:scale-[0.98]"
        >
          <RefreshCw className="h-4 w-4" />
          Offline
        </button>
      </div>

      {!hasApiKey && (
        <p className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 text-xs text-zinc-400">
          Cole sua chave da API Gemini na aba <strong>Ajustes</strong> para deixar a IA montar e
          personalizar seus treinos toda semana.
        </p>
      )}

      <NutritionDocCard />

      <div className="space-y-4">
        {currentPlan.days.map((day) => (
          <div
            key={day.id}
            className="rounded-3xl border border-zinc-800 bg-zinc-900 p-4"
          >
            <div className="mb-3">
              <h2 className="text-base font-bold text-white">{day.dayLabel}</h2>
              <p className="text-xs text-emerald-400">{day.focus}</p>
            </div>

            <div className="space-y-2.5">
              {day.exercises.map((ex, idx) => (
                <div
                  key={`${ex.exerciseId}-${idx}`}
                  className="rounded-2xl bg-zinc-950 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-zinc-100">{ex.name}</p>
                      <p className="text-xs text-zinc-400">
                        {ex.sets} séries × {ex.repMin}–{ex.repMax} reps • {ex.restSeconds}s descanso
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setVideoExercise(ex)}
                        className="rounded-lg bg-zinc-800 p-2 text-red-400 active:scale-95"
                        title="Ver vídeo e execução"
                      >
                        <PlayCircle className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleSwap(day.id, idx, ex.name)}
                        disabled={aiBusy}
                        className="rounded-lg bg-zinc-800 p-2 text-zinc-300 active:scale-95 disabled:opacity-40"
                        title="Trocar exercício"
                      >
                        <Repeat className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {videoExercise && (
        <ExerciseVideoModal
          exercise={videoExercise}
          onClose={() => setVideoExercise(null)}
        />
      )}
    </div>
  );
}
