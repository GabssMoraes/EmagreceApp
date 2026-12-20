import { useState } from 'react';
import { Footprints, Play, RefreshCw, Repeat, Sparkles } from 'lucide-react';
import { buildCardioPlanForDay } from '../engine/trainingEngine';
import { useAppStore } from '../store/useAppStore';
import type { PlannedExercise } from '../types';
import { ExerciseVideoModal } from './ExerciseVideoModal';
import { NutritionDocCard } from './NutritionDocCard';

export function PlanView() {
  const profile = useAppStore((s) => s.profile);
  const currentPlan = useAppStore((s) => s.currentPlan);
  const settings = useAppStore((s) => s.settings);
  const aiBusy = useAppStore((s) => s.aiBusy);
  const regenerateWeeklyPlan = useAppStore((s) => s.regenerateWeeklyPlan);
  const swapExerciseInPlan = useAppStore((s) => s.swapExerciseInPlan);

  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [videoExercise, setVideoExercise] = useState<PlannedExercise | null>(null);

  if (!currentPlan) return null;

  const hasApiKey = Boolean(settings?.geminiApiKey);
  const safeIdx = Math.min(selectedDayIdx, Math.max(0, currentPlan.days.length - 1));
  const selectedDay = currentPlan.days[safeIdx];
  const dayCardio =
    selectedDay && profile
      ? selectedDay.cardio ?? buildCardioPlanForDay(profile, selectedDay.focus, safeIdx)
      : null;

  const handleSwap = async (dayId: string, idx: number, name: string) => {
    const reason = window.prompt(
      `Por que quer trocar "${name}"? (ex: máquina ocupada, desconforto)`,
      'Máquina ocupada'
    );
    if (reason === null) return;
    await swapExerciseInPlan(dayId, idx, reason);
  };

  return (
    <div className="space-y-6 pb-28">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8E8E93]">
          {currentPlan.splitName}
        </p>
        <h1 className="mt-0.5 text-[34px] font-bold leading-none tracking-tight text-white">
          Plano
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#8E8E93]">{currentPlan.summary}</p>
      </div>

      {/* Botões principais */}
      <div className="flex gap-2.5">
        <button
          onClick={() => regenerateWeeklyPlan(true)}
          disabled={aiBusy || !hasApiKey}
          className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#30D158] py-3.5 text-sm font-semibold text-black active:scale-[0.98] disabled:opacity-40"
        >
          <Sparkles className={`h-4 w-4 ${aiBusy ? 'animate-spin' : ''}`} />
          {aiBusy ? 'Gerando...' : 'Gerar com Gemini'}
        </button>
        <button
          onClick={() => regenerateWeeklyPlan(false)}
          disabled={aiBusy}
          className="flex items-center justify-center gap-1.5 rounded-full bg-[#1C1C1E] px-4 py-3.5 text-sm font-semibold text-white active:scale-[0.98]"
        >
          <RefreshCw className="h-4 w-4 text-[#8E8E93]" />
          Offline
        </button>
      </div>

      {!hasApiKey && (
        <p className="rounded-2xl bg-[#1C1C1E] p-3.5 text-xs leading-relaxed text-[#8E8E93]">
          Adicione sua chave Gemini na aba <strong className="text-white">Ajustes</strong> para
          montar treinos personalizados com a IA.
        </p>
      )}

      {/* Seletor de Dia estilo iOS */}
      <div className="space-y-3">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl bg-[#1C1C1E] p-1">
          {currentPlan.days.map((day, idx) => (
            <button
              key={day.id}
              onClick={() => setSelectedDayIdx(idx)}
              className={`flex-1 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition ${
                safeIdx === idx ? 'bg-[#2C2C2E] text-white shadow' : 'text-[#8E8E93]'
              }`}
            >
              {day.dayLabel}
            </button>
          ))}
        </div>

        {selectedDay && (
          <div className="ios-card overflow-hidden">
            <div className="border-b border-white/10 px-4 py-3.5">
              <h2 className="text-[17px] font-bold text-white">{selectedDay.dayLabel}</h2>
              <p className="text-xs font-medium text-[#30D158]">{selectedDay.focus}</p>
            </div>

            <div className="ios-grouped-divider">
              {selectedDay.exercises.map((ex, idx) => (
                <div
                  key={`${ex.exerciseId}-${idx}`}
                  className="flex items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold text-white">{ex.name}</p>
                    <p className="text-xs text-[#8E8E93]">
                      {ex.sets} séries • {ex.repMin}–{ex.repMax} reps • {ex.restSeconds}s
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      onClick={() => setVideoExercise(ex)}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0A84FF]/15 text-[#0A84FF] active:scale-90"
                      title="Ver vídeo e como fazer"
                    >
                      <Play className="h-4 w-4 fill-current" />
                    </button>
                    <button
                      onClick={() => handleSwap(selectedDay.id, idx, ex.name)}
                      disabled={aiBusy}
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2C2C2E] text-[#8E8E93] active:scale-90 disabled:opacity-40"
                      title="Trocar exercício"
                    >
                      <Repeat className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {dayCardio && (
              <div className="border-t border-white/10 bg-[#2C2C2E]/35 px-4 py-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FF9F0A]/15 text-[#FF9F0A]">
                    <Footprints className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-white">
                      Cardio: {dayCardio.exercise} · {dayCardio.durationMinutes} min
                    </p>
                    <p className="text-xs text-[#FF9F0A]">
                      {dayCardio.when} · {dayCardio.intensity}
                    </p>
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#8E8E93]">{dayCardio.howTo}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Documento da Nutricionista */}
      <NutritionDocCard />

      {videoExercise && (
        <ExerciseVideoModal
          exercise={videoExercise}
          onClose={() => setVideoExercise(null)}
        />
      )}
    </div>
  );
}
