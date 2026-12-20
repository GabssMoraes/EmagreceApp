import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  PlayCircle,
  Plus,
  ShieldCheck,
  Trash2,
  TrendingUp
} from 'lucide-react';
import {
  calculateRestSeconds,
  evaluateLoadProgression
} from '../engine/trainingEngine';
import { useAppStore } from '../store/useAppStore';
import type { LoggedSet, PlannedExercise } from '../types';
import { ExerciseVideoModal } from './ExerciseVideoModal';
import { RestTimerBanner } from './RestTimerBanner';

const RPE_OPTIONS = [
  { label: 'Fácil', value: 6 },
  { label: 'Bom', value: 7.5 },
  { label: 'Difícil', value: 8.5 },
  { label: 'Limite', value: 9.5 }
];

export function ActiveWorkoutView() {
  const profile = useAppStore((s) => s.profile);
  const activeWorkout = useAppStore((s) => s.activeWorkout);
  const updateActiveExercises = useAppStore((s) => s.updateActiveExercises);
  const cancelWorkout = useAppStore((s) => s.cancelWorkout);
  const finishWorkout = useAppStore((s) => s.finishWorkout);
  const getLastWeightForExercise = useAppStore((s) => s.getLastWeightForExercise);
  const getPreviousTopRepStreak = useAppStore((s) => s.getPreviousTopRepStreak);

  const [inputs, setInputs] = useState<
    Record<string, { weight: string; reps: string; rpe: number; hadPain: boolean }>
  >({});
  const [timer, setTimer] = useState<{ seconds: number; key: number } | null>(null);
  const [videoExercise, setVideoExercise] = useState<PlannedExercise | null>(null);
  const [finishSummary, setFinishSummary] = useState<{
    xpEarned: number;
    leveledUp: boolean;
  } | null>(null);

  if (!activeWorkout || !profile) return null;

  const getInput = (exId: string, defaultReps: number) => {
    if (inputs[exId]) return inputs[exId];
    const lastWeight = getLastWeightForExercise(exId);
    return {
      weight: lastWeight > 0 ? String(lastWeight) : '',
      reps: String(defaultReps),
      rpe: 7.5,
      hadPain: false
    };
  };

  const setField = (
    exId: string,
    defaultReps: number,
    patch: Partial<{ weight: string; reps: string; rpe: number; hadPain: boolean }>
  ) => {
    const current = getInput(exId, defaultReps);
    setInputs((prev) => ({
      ...prev,
      [exId]: { ...current, ...patch }
    }));
  };

  const handleAddSet = (exerciseIndex: number) => {
    const loggedEx = activeWorkout.exercises[exerciseIndex];
    const plannedEx = activeWorkout.planDay.exercises[exerciseIndex];
    const form = getInput(loggedEx.exerciseId, loggedEx.targetRepMin);

    const weightKg = loggedEx.equipment === 'bodyweight' ? 0 : Math.max(0, Number(form.weight) || 0);
    const reps = Math.max(1, Number(form.reps) || loggedEx.targetRepMin);

    const newSet: LoggedSet = {
      setNumber: loggedEx.sets.length + 1,
      weightKg,
      reps,
      rpe: form.rpe,
      hadPain: form.hadPain,
      completedAt: new Date().toISOString()
    };

    const nextExercises = activeWorkout.exercises.map((ex, idx) =>
      idx === exerciseIndex ? { ...ex, sets: [...ex.sets, newSet] } : ex
    );
    updateActiveExercises(nextExercises);

    const restSeconds = calculateRestSeconds(
      profile.goal,
      plannedEx?.isCompound ?? loggedEx.isCompound,
      form.rpe
    );
    setTimer({ seconds: restSeconds, key: Date.now() });
  };

  const handleRemoveSet = (exerciseIndex: number, setIdx: number) => {
    const nextExercises = activeWorkout.exercises.map((ex, idx) => {
      if (idx !== exerciseIndex) return ex;
      const filtered = ex.sets
        .filter((_, i) => i !== setIdx)
        .map((s, i) => ({ ...s, setNumber: i + 1 }));
      return { ...ex, sets: filtered };
    });
    updateActiveExercises(nextExercises);
  };

  const handleFinish = async () => {
    const result = await finishWorkout();
    setFinishSummary(result);
  };

  if (finishSummary) {
    return (
      <div className="flex min-h-[75vh] flex-col items-center justify-center px-4 text-center">
        <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-500/20 text-emerald-400">
          <CheckCircle2 className="h-11 w-11" />
        </div>
        <h2 className="text-2xl font-bold text-white">Treino Concluído!</h2>
        <p className="mt-2 text-sm text-zinc-400">
          Mais um tijolo na sua evolução. Você ganhou{' '}
          <strong className="text-emerald-400">+{finishSummary.xpEarned} XP</strong>!
        </p>
        {finishSummary.leveledUp && (
          <div className="mt-4 rounded-2xl border border-amber-500/40 bg-amber-500/15 px-4 py-3 text-sm font-semibold text-amber-300">
            🎉 Você subiu de nível! Confira sua nova patente na aba Progresso.
          </div>
        )}
        <button
          onClick={() => setFinishSummary(null)}
          className="mt-6 w-full max-w-xs rounded-2xl bg-emerald-500 py-3.5 text-sm font-bold text-zinc-950 active:scale-95"
        >
          Voltar para o início
        </button>
      </div>
    );
  }

  const totalSetsDone = activeWorkout.exercises.reduce((s, e) => s + e.sets.length, 0);

  return (
    <div className="space-y-4 pb-40">
      <div className="flex items-center justify-between">
        <button
          onClick={() => {
            if (totalSetsDone === 0 || window.confirm('Cancelar treino atual?')) {
              cancelWorkout();
            }
          }}
          className="flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </button>
        <div className="text-right">
          <p className="text-sm font-bold text-white">{activeWorkout.planDay.dayLabel}</p>
          <p className="text-[11px] text-zinc-400">{totalSetsDone} séries registradas</p>
        </div>
      </div>

      {activeWorkout.exercises.map((ex, exIdx) => {
        const planned = activeWorkout.planDay.exercises[exIdx];
        const form = getInput(ex.exerciseId, ex.targetRepMin);
        const rec =
          ex.sets.length > 0
            ? evaluateLoadProgression({
                sets: ex.sets,
                targetRepMin: ex.targetRepMin,
                targetRepMax: ex.targetRepMax,
                bodyRegion: ex.bodyRegion,
                isCompound: ex.isCompound,
                equipment: ex.equipment,
                levelId: profile.levelId,
                previousSessionsMetTopReps: getPreviousTopRepStreak(ex.exerciseId),
                readaptationWorkoutsRemaining: profile.readaptationWorkoutsRemaining
              })
            : null;

        return (
          <div
            key={`${ex.exerciseId}-${exIdx}`}
            className="rounded-3xl border border-zinc-800 bg-zinc-900 p-4"
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-white">{ex.name}</h3>
                <p className="text-xs text-zinc-400">
                  Meta: {planned?.sets ?? 3} séries × {ex.targetRepMin}–{ex.targetRepMax} reps •
                  Descanso base {planned?.restSeconds ?? 90}s
                </p>
              </div>
              <button
                onClick={() => planned && setVideoExercise(planned)}
                className="flex shrink-0 items-center gap-1 rounded-xl bg-zinc-800 px-2.5 py-1.5 text-xs font-medium text-zinc-200 active:scale-95"
              >
                <PlayCircle className="h-3.5 w-3.5 text-red-400" />
                Vídeo
              </button>
            </div>

            {/* Séries já feitas */}
            {ex.sets.length > 0 && (
              <div className="mb-3 space-y-1.5">
                {ex.sets.map((s, sIdx) => (
                  <div
                    key={sIdx}
                    className="flex items-center justify-between rounded-xl bg-zinc-950 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/20 font-bold text-emerald-400">
                        {s.setNumber}
                      </span>
                      <span className="font-semibold text-white">
                        {ex.equipment === 'bodyweight' ? 'Peso corporal' : `${s.weightKg} kg`}
                      </span>
                      <span className="text-zinc-400">× {s.reps} reps</span>
                      <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">
                        RPE {s.rpe}
                      </span>
                      {s.hadPain && (
                        <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-red-300">
                          Dor
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => handleRemoveSet(exIdx, sIdx)}
                      className="text-zinc-500 active:text-red-400"
                      aria-label="Remover série"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Recomendação de Carga em Tempo Real (anti-lesão) */}
            {rec && (
              <div
                className={`mb-3 rounded-2xl border p-3 text-xs ${
                  rec.action === 'increase'
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : rec.action === 'decrease'
                      ? 'border-red-500/40 bg-red-500/10 text-red-200'
                      : 'border-zinc-700 bg-zinc-950/70 text-zinc-300'
                }`}
              >
                <div className="flex items-start gap-2">
                  {rec.action === 'increase' ? (
                    <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  ) : rec.action === 'decrease' ? (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                  ) : (
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                  )}
                  <div>
                    <p className="font-semibold">{rec.reason}</p>
                    {rec.safetyWarning && (
                      <p className="mt-1 text-[11px] opacity-90">{rec.safetyWarning}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Formulário de nova série */}
            <div className="space-y-2.5 rounded-2xl bg-zinc-950/70 p-3">
              <div className="grid grid-cols-2 gap-2">
                {ex.equipment !== 'bodyweight' && (
                  <div>
                    <label className="mb-1 block text-[11px] text-zinc-400">Carga (kg)</label>
                    <input
                      type="number"
                      step="0.5"
                      inputMode="decimal"
                      value={form.weight}
                      onChange={(e) =>
                        setField(ex.exerciseId, ex.targetRepMin, { weight: e.target.value })
                      }
                      placeholder="Ex: 30"
                      className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-emerald-500"
                    />
                  </div>
                )}
                <div className={ex.equipment === 'bodyweight' ? 'col-span-2' : ''}>
                  <label className="mb-1 block text-[11px] text-zinc-400">Repetições feitas</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={form.reps}
                    onChange={(e) =>
                      setField(ex.exerciseId, ex.targetRepMin, { reps: e.target.value })
                    }
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm font-semibold text-white outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] text-zinc-400">Como foi o esforço?</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {RPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setField(ex.exerciseId, ex.targetRepMin, { rpe: opt.value })
                      }
                      className={`rounded-lg border py-1.5 text-[11px] font-semibold transition ${
                        form.rpe === opt.value
                          ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                          : 'border-zinc-800 bg-zinc-900 text-zinc-400'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-xs text-zinc-400">
                  <input
                    type="checkbox"
                    checked={form.hadPain}
                    onChange={(e) =>
                      setField(ex.exerciseId, ex.targetRepMin, { hadPain: e.target.checked })
                    }
                    className="h-4 w-4 accent-red-500"
                  />
                  Senti dor / desconforto
                </label>

                <button
                  type="button"
                  onClick={() => handleAddSet(exIdx)}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-zinc-950 active:scale-95"
                >
                  <Plus className="h-4 w-4" />
                  Registrar série
                </button>
              </div>
            </div>
          </div>
        );
      })}

      <button
        onClick={handleFinish}
        disabled={totalSetsDone === 0}
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-4 text-base font-bold text-zinc-950 shadow-lg shadow-emerald-500/20 active:scale-[0.98] disabled:opacity-40"
      >
        <Check className="h-5 w-5" />
        Finalizar Treino ({totalSetsDone} séries)
      </button>

      {timer && (
        <RestTimerBanner
          initialSeconds={timer.seconds}
          timerKey={timer.key}
          onFinish={() => setTimer(null)}
        />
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
