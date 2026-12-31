import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Footprints, Play, RefreshCw, Repeat, Sparkles, X } from 'lucide-react';
import { buildCardioPlanForDay, getPlanCycleStatus } from '../engine/trainingEngine';
import { useAppStore } from '../store/useAppStore';
import type { PlannedExercise } from '../types';
import { ExerciseVideoModal } from './ExerciseVideoModal';
import { NutritionDocCard } from './NutritionDocCard';

const SWAP_REASONS = ['Máquina ocupada', 'Senti dor', 'Quero variar'];

export function PlanView() {
  const profile = useAppStore((s) => s.profile);
  const currentPlan = useAppStore((s) => s.currentPlan);
  const sessions = useAppStore((s) => s.sessions);
  const settings = useAppStore((s) => s.settings);
  const aiBusy = useAppStore((s) => s.aiBusy);
  const regenerateWeeklyPlan = useAppStore((s) => s.regenerateWeeklyPlan);
  const swapExerciseInPlan = useAppStore((s) => s.swapExerciseInPlan);

  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [videoExercise, setVideoExercise] = useState<PlannedExercise | null>(null);
  const [swapTarget, setSwapTarget] = useState<{
    dayId: string;
    idx: number;
    name: string;
  } | null>(null);
  const [customReason, setCustomReason] = useState('');

  useEffect(() => {
    if (!swapTarget) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSwapTarget(null);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [swapTarget]);

  if (!currentPlan) return null;

  const hasApiKey = Boolean(settings?.geminiApiKey);
  const safeIdx = Math.min(selectedDayIdx, Math.max(0, currentPlan.days.length - 1));
  const selectedDay = currentPlan.days[safeIdx];
  const cycle = getPlanCycleStatus(currentPlan, sessions, profile?.daysPerWeek ?? 4);
  const dayCardio =
    selectedDay && profile
      ? selectedDay.cardio ?? buildCardioPlanForDay(profile, selectedDay.focus, safeIdx)
      : null;

  const confirmSwap = async (reason: string) => {
    if (!swapTarget) return;
    const target = swapTarget;
    setSwapTarget(null);
    setCustomReason('');
    await swapExerciseInPlan(target.dayId, target.idx, reason.trim() || 'Máquina ocupada');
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
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#8E8E93]">{currentPlan.summary}</p>
      </div>

      {/* 1. Ficha atual: ciclo + gerar novo treino */}
      <div>
      <p className="section-label">Ficha atual</p>
      <div
        className={`ios-card p-4 ${
          cycle.shouldRotate ? 'border border-[#0A84FF]/50' : ''
        }`}
      >
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#8E8E93]">
            Ciclo da ficha atual
          </p>
          <span
            className={`text-xs font-bold tabular-nums ${
              cycle.shouldRotate
                ? 'text-[#0A84FF]'
                : cycle.approachingRotation
                  ? 'text-[#FF9F0A]'
                  : 'text-[#30D158]'
            }`}
          >
            {cycle.workoutsDone}/{cycle.targetWorkouts} treinos
          </span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-all ${
              cycle.shouldRotate ? 'bg-[#0A84FF]' : 'bg-[#30D158]'
            }`}
            style={{ width: `${cycle.progressPct}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-[#8E8E93]">
          {cycle.shouldRotate
            ? 'Ciclo concluído! Toque em "Gerar com IA" para montar um treino novo e evitar platô.'
            : cycle.approachingRotation
              ? `Faltam só ${cycle.remainingWorkouts} treino(s) para trocar de ficha.`
              : `Troca recomendada após ${cycle.targetWorkouts} treinos (~4 semanas).`}
        </p>

      <div className="mt-3.5 flex gap-2.5">
        <button
          onClick={() => regenerateWeeklyPlan(true)}
          disabled={aiBusy || !hasApiKey}
          className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full py-3 text-[15px] font-semibold active:scale-[0.98] disabled:opacity-40 ${
            cycle.shouldRotate ? 'bg-[#0A84FF] text-white' : 'bg-[#30D158] text-black'
          }`}
        >
          <Sparkles className={`h-4 w-4 ${aiBusy ? 'animate-spin' : ''}`} />
          {aiBusy ? 'Gerando…' : 'Gerar com IA'}
        </button>
        <button
          onClick={() => regenerateWeeklyPlan(false)}
          disabled={aiBusy}
          className="flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-[#1C1C1E] px-4 py-3 text-[15px] font-semibold text-white active:scale-[0.98] disabled:opacity-40"
        >
          <RefreshCw className="h-4 w-4 text-[#8E8E93]" />
          Offline
        </button>
      </div>

      {!hasApiKey && (
        <p className="mt-2.5 text-[13px] text-[#8E8E93]">
          Adicione sua chave Gemini em <strong className="text-white">Ajustes</strong> para gerar com IA.
        </p>
      )}
      </div>
      </div>

      {/* 2. Treinos da semana */}
      <div className="space-y-3">
        <p className="section-label !mb-0">Treinos da semana</p>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto rounded-2xl bg-[#1C1C1E] p-1">
          {currentPlan.days.map((day, idx) => (
            <button
              key={day.id}
              onClick={() => setSelectedDayIdx(idx)}
              className={`min-h-10 flex-1 whitespace-nowrap rounded-xl px-3 text-[13px] font-semibold transition active:scale-95 ${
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
                  className="flex items-center justify-between gap-2 py-2.5 pl-4 pr-2.5"
                >
                  <button
                    type="button"
                    onClick={() => setVideoExercise(ex)}
                    className="min-w-0 flex-1 text-left active:opacity-70"
                  >
                    <p className="truncate text-[15px] font-semibold text-white">{ex.name}</p>
                    <p className="text-[13px] tabular-nums text-[#8E8E93]">
                      {ex.sets} × {ex.repMin}–{ex.repMax} · {ex.restSeconds}s
                    </p>
                  </button>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setVideoExercise(ex)}
                      className="flex h-11 w-11 items-center justify-center rounded-full bg-[#0A84FF]/15 text-[#0A84FF] active:scale-90"
                      aria-label={`Ver vídeo de ${ex.name}`}
                    >
                      <Play className="h-4 w-4 fill-current" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setSwapTarget({ dayId: selectedDay.id, idx, name: ex.name })
                      }
                      disabled={aiBusy}
                      className="flex h-11 w-11 items-center justify-center rounded-full bg-[#2C2C2E] text-[#8E8E93] active:scale-90 disabled:opacity-40"
                      aria-label={`Trocar ${ex.name}`}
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

      {/* 3. Nutricionista & Bioimpedância (único lugar de gestão da dieta/PDF) */}
      <div>
        <p className="section-label">Nutricionista & Bioimpedância</p>
        <NutritionDocCard />
      </div>

      {videoExercise && (
        <ExerciseVideoModal
          exercise={videoExercise}
          onClose={() => setVideoExercise(null)}
        />
      )}

      {swapTarget &&
        createPortal(
          <div
            className="animate-fade fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-md sm:items-center sm:p-4"
            onClick={() => setSwapTarget(null)}
            role="dialog"
            aria-modal="true"
          >
            <div
              className="animate-sheet w-full max-w-md rounded-t-[28px] bg-[#1C1C1E] px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 sm:rounded-[28px]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto mb-3.5 h-1.5 w-10 rounded-full bg-white/20 sm:hidden" />
              <div className="mb-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#30D158]">
                    Trocar exercício
                  </p>
                  <h3 className="truncate text-[20px] font-bold text-white">
                    {swapTarget.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSwapTarget(null)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2C2C2E] text-[#8E8E93] active:scale-90"
                  aria-label="Fechar"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2">
                {SWAP_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => confirmSwap(reason)}
                    className="flex min-h-12 w-full items-center justify-between rounded-2xl bg-[#2C2C2E] px-4 text-[15px] font-semibold text-white active:scale-[0.98]"
                  >
                    <span>{reason}</span>
                    <Repeat className="h-4 w-4 text-[#8E8E93]" />
                  </button>
                ))}
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && customReason.trim()) {
                      void confirmSwap(customReason);
                    }
                  }}
                  placeholder="Outro motivo (opcional)…"
                  className="min-h-11 flex-1 rounded-2xl bg-[#2C2C2E]/80 px-4 text-[16px] text-white placeholder-[#636366] outline-none focus:ring-2 focus:ring-[#30D158]"
                />
                <button
                  type="button"
                  disabled={!customReason.trim()}
                  onClick={() => confirmSwap(customReason)}
                  className="min-h-11 rounded-2xl bg-[#30D158] px-4 text-[15px] font-semibold text-black active:scale-95 disabled:opacity-35"
                >
                  Trocar
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
